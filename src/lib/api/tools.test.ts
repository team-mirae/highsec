import { afterEach, expect, test, vi } from "vitest";
import { GET, POST } from "@/app/api/v1/[tool]/route";
import { TOOLS } from "./tools";

const at = (tool: string) => ({ params: Promise.resolve({ tool }) });
const get = (tool: string, query: Record<string, string> = {}) =>
  GET(new Request(`https://x.test/?${new URLSearchParams(query)}`), at(tool));
const post = (tool: string, body: string) => POST(new Request("https://x.test/", { method: "POST", body }), at(tool));

afterEach(() => vi.unstubAllGlobals());

test.each(TOOLS.filter((tool) => !tool.isLookup))("$name runs its example", async ({ name, example }) => {
  const response = await get(name, example);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual(await (await post(name, JSON.stringify(example))).json());
});

test("find_link returns markup, with a custom label escaped", async () => {
  vi.stubGlobal("fetch", async () => Response.json({ systems: [{ id: 30000142, name: "Jita" }] }));
  const { results } = await (await get("find_link", { q: "jita", label: "A & B" })).json();
  expect(results).toEqual([
    { type: "System", label: "A & B", payload: "showinfo:5//30000142", markup: "<url=showinfo:5//30000142>A &amp; B</url>" },
  ]);
});

test("a failed lookup is a 502 and isn't cached", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", async () => new Response("", { status: 503 }));
  const response = await get("find_link", { q: "Jita" });
  expect(response.status).toBe(502);
  expect(response.headers.get("Cache-Control")).toBeNull();
});

test("check_markup reads text, links and warnings", async () => {
  const text = "<b>Hi</b><br><url=showinfo:5//30000142>Jita</url><blink>";
  const body = await (await post("check_markup", JSON.stringify({ text }))).json();
  expect(body).toMatchObject({
    text: "Hi\nJita",
    links: [{ type: "System", label: "Jita", payload: "showinfo:5//30000142" }],
    length: text.length,
    fitsMail: true,
  });
  expect(body.warnings).toHaveLength(1);
});

test("search_textarts filters by group, and frames stay within the limit", async () => {
  const { results } = await (await get("search_textarts", { group: "faces" })).json();
  expect(results.length).toBeGreaterThan(0);
  expect(results.every((item: { group: string }) => item.group === "faces")).toBe(true);
  const framed = await (await get("frame_ship_name", { name: "x".repeat(28) })).json();
  expect(framed.results.every((item: { length: number }) => item.length <= 32)).toBe(true);
});

test("hauling_fee prices a load and offers a cheaper split", async () => {
  const body = await (await get("hauling_fee", { from: "Jita", to: "Usi", volume: "750,000", collateral: "1.2b" })).json();
  expect(body).toMatchObject({ ship: "Freighter", contracts: 1, totalReward: 34_500_000, jumps: 8, collateralMultiplier: 2 });
  expect(body.cheaper).toMatchObject({ contracts: 2, totalReward: 32_000_000 });
  const whole = { from: "Jita", to: "Usi", volume: "750,000", collateral: "1.2b", split: "no" };
  expect(await (await get("hauling_fee", whole)).json()).toMatchObject({ contracts: 1, cheaper: null });
  const tooBig = await get("hauling_fee", { ...whole, volume: "1,000,001" });
  expect(tooBig.status).toBe(400);
  expect((await tooBig.json()).error).toContain("split: One Freighter contract holds");
  const same = await get("hauling_fee", { from: "Usi", to: "Usi", volume: "1" });
  expect(same.status).toBe(400);
  expect((await same.json()).error).toContain("to: Choose a different system");
  expect((await get("hauling_fee", { from: "Jita", to: "Usi", volume: "lots" })).status).toBe(400);
});

test("bad requests explain themselves", async () => {
  expect((await get("nope")).status).toBe(404);
  expect((await post("check_markup", "{")).status).toBe(400);
  expect((await post("check_markup", "null")).status).toBe(400);
  const response = await get("gradient_text", { text: "x", from: "red", to: "#ffffff" });
  expect(response.status).toBe(400);
  expect((await response.json()).error).toContain("from: Use a colour");
});
