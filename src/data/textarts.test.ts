import { expect, test } from "vitest";
import { FRAMES, SHIP_NAME_MAX, TEXT_ARTS } from "./textarts";

const items = TEXT_ARTS.flatMap((g) => g.items);

test.each(items.map((i) => [i.text]))("%s is a usable ship name", (text) => {
  expect(text.length).toBeGreaterThan(0);
  expect(text.length).toBeLessThanOrEqual(SHIP_NAME_MAX);
  expect(text).toBe(text.trim());
  expect(text).not.toMatch(/[<>\n\t]/);
  // Surrogates mean a character outside the basic plane, such as most emoji.
  expect(text).not.toMatch(/[\ud800-\udfff]/);
});

test("no duplicates", () => {
  expect(new Set(items.map((i) => i.text)).size).toBe(items.length);
});

test("frames leave room for a name", () => {
  for (const [before, after] of FRAMES) expect((before + after).length).toBeLessThanOrEqual(12);
});
