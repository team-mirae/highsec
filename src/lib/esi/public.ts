/**
 * Unauthenticated ESI calls, safe to make from the browser (ESI sends CORS headers).
 * Anything that needs a character's token belongs on the server: see docs/esi.md.
 */
import { request } from "@/lib/request";
import type { Category } from "@/lib/eve/links";

const BASE = "https://esi.evetech.net";
/** ESI versions by date. Bump on purpose, after checking the changelog. */
const COMPATIBILITY_DATE = "2026-11-19";

export class EsiError extends Error {
  constructor(readonly status: number) {
    super(`ESI answered ${status}`);
  }
}

async function esi<T>(path: string, body?: unknown): Promise<T> {
  const response = await request(`${BASE}${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      "X-Compatibility-Date": COMPATIBILITY_DATE,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw new EsiError(response.status);
  return response.json();
}

export interface Entity {
  category: Category;
  id: number;
  name: string;
}

const GROUPS: Record<string, Category> = {
  systems: "solar_system",
  characters: "character",
  corporations: "corporation",
  alliances: "alliance",
  inventory_types: "inventory_type",
  stations: "station",
  constellations: "constellation",
  regions: "region",
  factions: "faction",
};

/** Exact names only, ignoring case. ESI has no public partial search. */
export async function findByName(name: string): Promise<Entity[]> {
  const found = await esi<Record<string, { id: number; name: string }[]>>("/universe/ids", [name]);
  return Object.entries(GROUPS).flatMap(([group, category]) =>
    (found[group] ?? []).map((entry) => ({ category, id: entry.id, name: entry.name })),
  );
}

/** ESI answers 404 for the whole batch if any one ID is unknown. */
export function namesOf(ids: number[]): Promise<{ category: string; id: number; name: string }[]> {
  return esi("/universe/names", [...new Set(ids)]);
}

export async function stationTypeOf(id: number): Promise<number> {
  // Sent with COMPATIBILITY_DATE, this route answered "Page not found" (checked 1 January 2027).
  const response = await request(`${BASE}/latest/universe/stations/${id}/`);
  if (!response.ok) throw new EsiError(response.status);
  return (await response.json()).type_id;
}
