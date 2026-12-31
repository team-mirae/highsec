import { expect, test } from "vitest";
import { describePayload, parseReference, showinfo } from "./links";

test.each([
  ["https://zkillboard.com/kill/140855132/", { kind: "killmail", id: 140855132 }],
  ["zkillboard.com/system/30000142/", { kind: "id", category: "solar_system", id: 30000142 }],
  ["https://evewho.com/corporation/98707627", { kind: "id", category: "corporation", id: 98707627 }],
  ["https://evemaps.dotlan.net/system/New_Caldari", { kind: "name", category: "solar_system", name: "New Caldari" }],
  ["https://evemaps.dotlan.net/map/The_Forge/Jita", { kind: "name", category: "solar_system", name: "Jita" }],
  ["https://evemaps.dotlan.net/map/The_Forge", { kind: "name", category: "region", name: "The Forge" }],
  ["https://everef.net/types/648", { kind: "id", category: "inventory_type", id: 648 }],
  ["https://example.com/a?b=<c>", { kind: "web", url: "https://example.com/a?b=%3Cc%3E" }],
  ["Jita", { kind: "name", name: "Jita" }],
  ["showinfo:648", { kind: "payload", payload: "showinfo:648", label: "Item" }],
])("%s", (input, expected) => {
  expect(parseReference(input)).toEqual(expected);
});

test("ESI killmail addresses already carry the hash", () => {
  const hash = "535804f555d97e5ab1709a39ed89057bf1683373";
  expect(parseReference(`https://esi.evetech.net/latest/killmails/140855132/${hash}/`)).toMatchObject({
    payload: `killReport:140855132:${hash}`,
  });
});

test("does not treat other schemes as links", () => {
  expect(parseReference("javascript:alert(1)")).toEqual({ kind: "name", name: "javascript:alert(1)" });
});

test("showinfo payloads", () => {
  expect(showinfo("solar_system", 30000142)).toBe("showinfo:5//30000142");
  expect(showinfo("inventory_type", 648)).toBe("showinfo:648");
  expect(showinfo("station", 60003760, 52678)).toBe("showinfo:52678//60003760");
  expect(describePayload("showinfo:1377//2119734439")).toBe("Character");
});
