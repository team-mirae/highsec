import { expect, test } from "vitest";
import { colorTag, gradientMarkup, linkMarkup, parseColor, parseMarkup } from "./markup";

const text = (input: string) =>
  parseMarkup(input).runs.map((r) => (r.type === "break" ? "\n" : r.text)).join("");

test("reads every link spelling the game uses", () => {
  for (const input of [
    "<url=showinfo:5//30000142>Jita</url>",
    "<url:showinfo:5//30000142>Jita</url>",
    '<a href="showinfo:5//30000142">Jita</a>',
    "<a href=showinfo:5//30000142>Jita</a>",
    "<url=showinfo:5//30000142 alt='Current Solar System'>Jita</url>",
  ]) {
    expect(parseMarkup(input).links).toEqual([{ payload: "showinfo:5//30000142", label: "Jita" }]);
  }
});

test("written links survive a round trip", () => {
  const { links, warnings } = parseMarkup(linkMarkup("showinfo:2//1", "A <B> & C"));
  expect(links).toEqual([{ payload: "showinfo:2//1", label: "A <B> & C" }]);
  expect(warnings).toEqual([]);
});

test("alpha comes first in EVE colours", () => {
  expect(parseColor("#80ff0000")).toBe("rgb(255 0 0 / 0.5)");
  expect(parseColor("0xff4cffccL")).toBe("rgb(76 255 204 / 1)");
  expect(parseColor("#ff0000")).toBe("rgb(255 0 0 / 1)");
  expect(parseColor("red;position:fixed")).toBeUndefined();
});

test("crossed tags keep their own scope", () => {
  const { runs } = parseMarkup("<b>a<i>b</b>c</i>d");
  expect(runs.map((r) => r.type === "text" && r.style)).toEqual([
    { bold: true },
    { bold: true, italic: true },
    { italic: true },
    {},
  ]);
});

test("line breaks, entities and unknown tags", () => {
  expect(text("a<br>b\r\nc")).toBe("a\nb\nc");
  expect(text("&lt;ICX&gt; &amp;amp; &quot;")).toBe("<ICX> &amp; &quot;");
  expect(text("a<blink>b</blink>")).toBe("ab");
  expect(parseMarkup("a<blink>b").warnings).toHaveLength(1);
});

test("a stray < swallows text, as it does in game", () => {
  expect(text("o7 <3 fly safe")).toBe("o7 ");
  expect(parseMarkup("o7 <3 fly safe").warnings).toHaveLength(1);
});

test("gradient hits both ends and keeps entities whole", () => {
  const out = gradientMarkup("a &amp;", "#000000", "#ffffff");
  expect(out).toBe(`${colorTag("#000000")}a</color> ${colorTag("#ffffff")}&amp;</color>`);
});
