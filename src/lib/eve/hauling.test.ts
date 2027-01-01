import { expect, test } from "vitest";
import {
  LANES, MODES, TIERS, basePrice, cheaperQuote, parseAmount, quote, routeBetween, splitProblem, type Load,
} from "./hauling";

const M = 1e6;
const B = 1e9;
const load = (over: Partial<Load> = {}): Load => ({
  mode: "internal", from: "Jita", to: "Saikanen", volume: 50_000, collateral: 0, canSplit: true, ...over,
});

test("the worked example: 750,000 m³ and 1.2b from Jita to Usi", () => {
  expect(quote(load({ to: "Usi", volume: 750_000, collateral: 1.2 * B }))).toMatchObject({
    tier: "freighter", jumps: 8, contracts: 1, base: 16 * M, multiplier: 2, steps: 25, overage: 2.5 * M,
    fee: 34.5 * M, total: 34.5 * M,
  });
});

test("lanes have the right jumps, the same both ways", () => {
  expect(LANES.map(({ from, to }) => routeBetween(from, to).length - 1)).toEqual([7, 8, 3]);
  for (const { from, to } of LANES) {
    expect(routeBetween(to, from)).toEqual([...routeBetween(from, to)].reverse());
    expect(routeBetween(to, from)[0]).toBe(to);
  }
});

test("base prices for every mode, ship and lane", () => {
  const prices = MODES.map((mode) => TIERS.map((tier) => [7, 8, 3].map((jumps) => basePrice(mode, tier, jumps) / M)));
  expect(prices).toEqual([
    [[3.5, 4, 3.5], [14, 16, 6]],
    [[9, 10, 5], [17, 19, 9]],
  ]);
});

test.each([
  [62_500, "dst", 1],
  [62_501, "freighter", 1],
  [1_000_000, "freighter", 1],
  [1_000_001, "freighter", 2],
] as const)("%d m³ goes by %s in %d", (volume, tier, contracts) => {
  expect(quote(load({ volume }))).toMatchObject({ tier, contracts });
});

test("a chosen ship splits by its own limit", () => {
  expect(quote(load({ volume: 125_001 }), "dst").contracts).toBe(3);
});

test.each([
  ["Saikanen", 1.5 * B, 1], ["Saikanen", 1.5 * B + 1, 2],
  ["Usi", B, 1], ["Usi", B + 1, 2],
  ["Usi", 3 * B, 2], ["Usi", 3 * B + 1, 4], ["Usi", 5 * B, 4],
] as const)("Jita to %s with %d ISK multiplies the base by %d", (to, collateral, multiplier) => {
  expect(quote(load({ to, collateral }))).toMatchObject({ multiplier, contracts: 1 });
  expect(quote(load({ from: to, to: "Jita", collateral })).multiplier).toBe(multiplier);
});

test("collateral over 5b splits the load, and each contract is priced on its share", () => {
  expect(quote(load({ collateral: 6 * B }))).toMatchObject({ contracts: 2, collateral: 3 * B, multiplier: 2, total: 14 * M });
});

test("extra volume counts part steps and isn't multiplied", () => {
  expect(quote(load({ volume: 50_000 })).steps).toBe(0);
  expect(quote(load({ volume: 50_001 })).steps).toBe(1);
  expect(quote(load({ volume: 60_001, collateral: 2 * B }))).toMatchObject({ steps: 2, overage: M, fee: 8 * M });
});

test("a small load costs the same as the included volume", () => {
  expect(quote(load({ volume: 1 })).fee).toBe(quote(load({ volume: 50_000 })).fee);
});

test("the cheaper tip finds a better split or ship, and is quiet otherwise", () => {
  // One freighter at 4× costs 56M, three at 1× cost 42M, and ten DSTs at 1× cost 35M.
  const risky = load({ volume: 500_000, collateral: 3 * B + 2 });
  expect(quote(risky).total).toBe(56 * M);
  expect(cheaperQuote(risky, quote(risky))).toMatchObject({ tier: "dst", contracts: 10, total: 35 * M });
  const small = load({ volume: 70_000 });
  expect(cheaperQuote(small, quote(small))).toMatchObject({ tier: "dst", contracts: 2, total: 7 * M });
  expect(cheaperQuote(load(), quote(load()))).toBeUndefined();
});

test("a load that can't be split has to fit one contract", () => {
  const whole = (over: Partial<Load>) => load({ canSplit: false, ...over });
  expect(splitProblem(whole({ volume: 1_000_000, collateral: 5 * B }))).toBeUndefined();
  expect(splitProblem(whole({ volume: 1_000_001 }))).toMatch(/1,000,000 m³, so this load has to be split\.$/);
  expect(splitProblem(whole({ volume: 62_501 }), "dst")).toContain("62,500 m³, so this load has to be split or go by freighter");
  expect(splitProblem(whole({ collateral: 5 * B + 1 }))).toContain("5b collateral");
  expect(splitProblem(load({ volume: 2_000_000, collateral: 9 * B }))).toBeUndefined();
});

test("the cheaper tip never splits a load that can't be split", () => {
  const risky = load({ volume: 500_000, collateral: 3 * B + 2, canSplit: false });
  expect(cheaperQuote(risky, quote(risky))).toBeUndefined();
  const small = load({ canSplit: false });
  expect(cheaperQuote(small, quote(small, "freighter"))).toMatchObject({ tier: "dst", contracts: 1 });
});

test.each([
  ["500,000", 500_000], ["900m", 900 * M], ["1.2b", 1.2 * B], [" 62 500 m³", 62_500], ["350000 m3", 350_000],
  ["2.5B ISK", 2.5 * B], [".5b", 0.5 * B], ["0", 0],
])("reads %s", (text, value) => expect(parseAmount(text)).toBeCloseTo(value, 3));

test.each(["", "abc", "-5", "1.2.3", "5t", "1e9"])("rejects %j", (text) => expect(parseAmount(text)).toBeNaN());
