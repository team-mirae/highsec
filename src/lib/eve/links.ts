/** Turns whatever someone pastes into something an EVE link can point at. No network. */

export type Category =
  | "alliance"
  | "character"
  | "constellation"
  | "corporation"
  | "faction"
  | "inventory_type"
  | "region"
  | "solar_system"
  | "station";

export const CATEGORY_LABELS: Record<Category, string> = {
  alliance: "Alliance",
  character: "Character",
  constellation: "Constellation",
  corporation: "Corporation",
  faction: "Faction",
  inventory_type: "Item",
  region: "Region",
  solar_system: "System",
  station: "Station",
};

/** The type ID half of `showinfo:typeID//itemID`. Stations vary, so they need a lookup. */
const SHOWINFO_TYPE: Partial<Record<Category, number>> = {
  alliance: 16159,
  character: 1377,
  constellation: 4,
  corporation: 2,
  faction: 30,
  region: 3,
  solar_system: 5,
};

export function showinfo(category: Category, id: number, stationType?: number): string {
  if (category === "inventory_type") return `showinfo:${id}`;
  const type = category === "station" ? stationType : SHOWINFO_TYPE[category];
  if (!type) throw new Error(`No showinfo type for ${category}`);
  return `showinfo:${type}//${id}`;
}

export type Reference =
  | { kind: "payload"; payload: string; label: string }
  | { kind: "id"; category: Category; id: number }
  | { kind: "name"; name: string; category?: Category }
  | { kind: "killmail"; id: number }
  | { kind: "web"; url: string };

const SCHEMES: Record<string, string> = {
  bookmarkfolder: "Bookmark folder",
  contract: "Contract",
  fitting: "Fitting",
  fleet: "Fleet",
  joinchannel: "Chat channel",
  killreport: "Kill report",
  recruitmentad: "Recruitment ad",
  shipskinlisting: "SKIN listing",
  showinfo: "Show info",
  warreport: "War report",
};

const SHOWINFO_NAMES: Record<string, string> = {
  "2": "Corporation",
  "3": "Region",
  "4": "Constellation",
  "5": "System",
  "30": "Faction",
  "16159": "Alliance",
};

export function describePayload(payload: string): string {
  if (/^https?:/i.test(payload)) return "Web link";
  const colon = payload.indexOf(":");
  const scheme = payload.slice(0, Math.max(colon, 0));
  const rest = payload.slice(colon + 1);
  if (scheme.toLowerCase() === "showinfo") {
    const [type, item] = rest.split("//");
    if (!item) return "Item";
    const id = Number(type);
    if (id >= 1373 && id <= 1386) return "Character";
    return SHOWINFO_NAMES[type] ?? "Specific object";
  }
  return SCHEMES[scheme.toLowerCase()] ?? "Unknown link";
}

const ZKILL: Record<string, Category> = {
  alliance: "alliance",
  character: "character",
  constellation: "constellation",
  corporation: "corporation",
  faction: "faction",
  region: "region",
  ship: "inventory_type",
  system: "solar_system",
};

const DOTLAN: Record<string, Category> = {
  alliance: "alliance",
  corp: "corporation",
  system: "solar_system",
};

function parseUrl(url: URL): Reference {
  const host = url.hostname.replace(/^www\./, "");
  let path: string[];
  try {
    path = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);
  } catch {
    return { kind: "web", url: url.href };
  }
  const [section = "", value = "", extra] = path;
  const id = /^\d+$/.test(value) ? Number(value) : undefined;

  const killmail = /\/killmails\/(\d+)\/([0-9a-f]{40})/i.exec(url.pathname);
  if (host === "esi.evetech.net" && killmail) {
    return { kind: "payload", payload: `killReport:${killmail[1]}:${killmail[2]}`, label: "Kill report" };
  }
  if (host === "zkillboard.com" && id) {
    if (section === "kill") return { kind: "killmail", id };
    if (Object.hasOwn(ZKILL, section)) return { kind: "id", category: ZKILL[section], id };
  }
  if (host === "evewho.com" && id && ["alliance", "character", "corporation"].includes(section)) {
    return { kind: "id", category: section as Category, id };
  }
  if (host === "everef.net" && id && /^types?$/.test(section)) {
    return { kind: "id", category: "inventory_type", id };
  }
  if (host === "evemaps.dotlan.net" && value) {
    const name = (text: string) => text.replaceAll("_", " ");
    if (section === "map") {
      return extra
        ? { kind: "name", category: "solar_system", name: name(extra) }
        : { kind: "name", category: "region", name: name(value) };
    }
    if (Object.hasOwn(DOTLAN, section)) {
      return { kind: "name", category: DOTLAN[section], name: name(value) };
    }
  }
  return { kind: "web", url: url.href };
}

export function parseReference(input: string): Reference | null {
  const text = input.trim();
  if (!text) return null;

  const scheme = /^([a-z]+):([^\s<>"']+)$/i.exec(text);
  if (scheme && Object.hasOwn(SCHEMES, scheme[1].toLowerCase())) {
    return { kind: "payload", payload: text, label: describePayload(text) };
  }
  if (/^(?:https?:\/\/|www\.|(?:zkillboard\.com|evewho\.com|evemaps\.dotlan\.net|everef\.net)\/)/i.test(text)) {
    try {
      return parseUrl(new URL(/^https?:/i.test(text) ? text : `https://${text}`));
    } catch {
      return null;
    }
  }
  return { kind: "name", name: text };
}
