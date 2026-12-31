import { request } from "@/lib/request";
import { type Entity, EsiError, findByName, namesOf, stationTypeOf } from "@/lib/esi/public";
import { CATEGORY_LABELS, parseReference, showinfo } from "./links";

export interface Candidate {
  /** What kind of thing it is, for display. */
  type: string;
  label: string;
  payload: string;
}

async function toCandidate(entity: Entity): Promise<Candidate> {
  const stationType = entity.category === "station" ? await stationTypeOf(entity.id) : undefined;
  return {
    type: CATEGORY_LABELS[entity.category],
    label: entity.name,
    payload: showinfo(entity.category, entity.id, stationType),
  };
}

interface ZkillEntry {
  killmail_id: number;
  victim?: { character_id?: number; corporation_id?: number; ship_type_id?: number };
  zkb: { hash: string };
}

async function resolveKillmail(id: number): Promise<Candidate[]> {
  const response = await request(`https://zkillboard.com/api/killID/${id}/`);
  if (!response.ok) throw new Error("zKillboard didn't answer. Try again in a minute.");
  const [kill] = (await response.json()) as ZkillEntry[];
  if (!kill) return [];

  const victim = kill.victim?.character_id ?? kill.victim?.corporation_id;
  const ship = kill.victim?.ship_type_id;
  let label = `Kill ${id}`;
  try {
    const names = await namesOf([victim, ship].filter((n) => n !== undefined));
    const nameOf = (key?: number) => names.find((n) => n.id === key)?.name;
    if (nameOf(victim) && nameOf(ship)) label = `Kill: ${nameOf(victim)} (${nameOf(ship)})`;
  } catch {
    // The link works without names, so keep the plain label.
  }
  return [{ type: "Kill report", label, payload: `killReport:${id}:${kill.zkb.hash}` }];
}

/** Empty when nothing matches. Throws an Error with a readable message on failure. */
export async function resolveInput(input: string): Promise<Candidate[]> {
  const reference = parseReference(input);
  if (!reference) return [];
  try {
    switch (reference.kind) {
      case "payload":
        return [{ type: reference.label, label: reference.label, payload: reference.payload }];
      case "web":
        return [{ type: "Web link", label: new URL(reference.url).hostname, payload: reference.url }];
      case "killmail":
        return await resolveKillmail(reference.id);
      case "id": {
        const [entity] = await namesOf([reference.id]);
        return [await toCandidate({ category: reference.category, id: reference.id, name: entity.name })];
      }
      case "name": {
        const matches = await findByName(reference.name);
        return await Promise.all(
          matches
            .filter((m) => !reference.category || m.category === reference.category)
            .map(toCandidate),
        );
      }
    }
  } catch (error) {
    if (error instanceof EsiError) {
      if (error.status === 404) return [];
      throw new Error(`EVE's API returned an error (${error.status}). Try again in a minute.`);
    }
    if (error instanceof TypeError || (error instanceof DOMException && error.name === "TimeoutError")) {
      throw new Error("Couldn't reach the lookup service. Try again in a minute.");
    }
    throw error;
  }
}
