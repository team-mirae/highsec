/** ICX courier fees. Amounts are ISK and volumes are m³. */

export const MODES = ["internal", "public"] as const;
export const TIERS = ["dst", "freighter"] as const;
export const SYSTEMS = ["Jita", "Saikanen", "Usi"] as const;
export type Mode = (typeof MODES)[number];
export type Tier = (typeof TIERS)[number];
export type System = (typeof SYSTEMS)[number];

/** The base price is fixed + perJump × jumps, and at least min. */
export const RATES: Record<Mode, Record<Tier, { fixed: number; perJump: number; min: number; over: number }>> = {
  internal: {
    dst: { fixed: 0, perJump: 500_000, min: 3_500_000, over: 500_000 },
    freighter: { fixed: 0, perJump: 2_000_000, min: 3_500_000, over: 100_000 },
  },
  public: {
    dst: { fixed: 2_000_000, perJump: 1_000_000, min: 4_500_000, over: 500_000 },
    freighter: { fixed: 3_000_000, perJump: 2_000_000, min: 4_500_000, over: 100_000 },
  },
};

export const SHIPS: Record<Tier, { name: string; included: number; max: number }> = {
  dst: { name: "DST", included: 50_000, max: 62_500 },
  freighter: { name: "Freighter", included: 500_000, max: 1_000_000 },
};

/** Volume over the included amount is charged per step, or part of one. */
export const VOLUME_STEP = 10_000;
/** The most collateral one contract can carry. */
export const CONTRACT_COLLATERAL_MAX = 5_000_000_000;
/** What the calculator accepts for a whole load. */
export const VOLUME_LIMIT = 20_000_000;
export const COLLATERAL_LIMIT = 100_000_000_000;
/** How many contracts past the minimum the cheaper tip tries. */
const EXTRA_CONTRACTS = 11;

export const SECURITY: Record<string, number> = {
  Jita: 0.9, "New Caldari": 0.9, Alikara: 0.7, Kaimon: 0.7, Kausaaja: 0.7,
  Auviken: 0.8, Oijamon: 0.8, Saikanen: 0.9, Jeras: 0.6, Usi: 0.5,
};

const TRUNK = ["Jita", "New Caldari", "Alikara", "Kaimon", "Kausaaja", "Auviken", "Oijamon"];
/** Every system on each lane, in one direction. */
export const LANES: { from: System; to: System; route: string[] }[] = [
  { from: "Jita", to: "Saikanen", route: [...TRUNK, "Saikanen"] },
  { from: "Jita", to: "Usi", route: [...TRUNK, "Jeras", "Usi"] },
  { from: "Saikanen", to: "Usi", route: ["Saikanen", "Oijamon", "Jeras", "Usi"] },
];

export function routeBetween(from: System, to: System): string[] {
  for (const lane of LANES) {
    if (lane.from === from && lane.to === to) return lane.route;
    if (lane.from === to && lane.to === from) return lane.route.toReversed();
  }
  throw new Error(`No lane from ${from} to ${to}`);
}

export interface Load {
  mode: Mode;
  from: System;
  to: System;
  volume: number;
  collateral: number;
  /** False if it has to go in one contract. */
  canSplit: boolean;
}

export interface Quote {
  tier: Tier;
  jumps: number;
  contracts: number;
  /** Per contract, before rounding. */
  volume: number;
  collateral: number;
  base: number;
  multiplier: number;
  steps: number;
  overage: number;
  /** The reward for one contract. */
  fee: number;
  total: number;
}

export const basePrice = (mode: Mode, tier: Tier, jumps: number) => {
  const { fixed, perJump, min } = RATES[mode][tier];
  return Math.max(min, fixed + perJump * jumps);
};

export const autoTier = (volume: number): Tier => (volume <= SHIPS.dst.max ? "dst" : "freighter");

function collateralMultiplier(collateral: number, { from, to }: Load): number {
  const included = from === "Usi" || to === "Usi" ? 1_000_000_000 : 1_500_000_000;
  return collateral <= included ? 1 : collateral <= 3_000_000_000 ? 2 : 4;
}

/** Why a load that can't be split won't go in one contract, if it won't. */
export function splitProblem(load: Load, tier: Tier = autoTier(load.volume)): string | undefined {
  if (load.canSplit) return undefined;
  const { name, max } = SHIPS[tier];
  if (load.volume > max) {
    return `One ${name} contract holds up to ${max.toLocaleString("en-US")} m³, so this load has to be split${
      load.volume <= SHIPS.freighter.max ? " or go by freighter" : ""
    }.`;
  }
  if (load.collateral > CONTRACT_COLLATERAL_MAX) {
    return `One contract carries up to ${CONTRACT_COLLATERAL_MAX / 1e9}b collateral, so this load has to be split.`;
  }
  return undefined;
}

/**
 * Splits a load into equal contracts: as few as fit, plus `extra`.
 * Check splitProblem first if the load can't be split.
 */
export function quote(load: Load, tier: Tier = autoTier(load.volume), extra = 0): Quote {
  const ship = SHIPS[tier];
  const contracts =
    Math.max(1, Math.ceil(load.volume / ship.max), Math.ceil(load.collateral / CONTRACT_COLLATERAL_MAX)) + extra;
  const volume = load.volume / contracts;
  const collateral = load.collateral / contracts;
  const jumps = routeBetween(load.from, load.to).length - 1;
  const base = basePrice(load.mode, tier, jumps);
  const multiplier = collateralMultiplier(collateral, load);
  const steps = Math.ceil(Math.max(0, volume - ship.included) / VOLUME_STEP);
  const overage = steps * RATES[load.mode][tier].over;
  const fee = base * multiplier + overage;
  return { tier, jumps, contracts, volume, collateral, base, multiplier, steps, overage, fee, total: fee * contracts };
}

/** A cheaper ship, or split if the load can be split, if there is one. */
export function cheaperQuote(load: Load, than: Quote): Quote | undefined {
  let best = than;
  for (const tier of TIERS) {
    for (let extra = 0; extra <= EXTRA_CONTRACTS; extra++) {
      const option = quote(load, tier, extra);
      if (!load.canSplit && option.contracts > 1) break;
      if (option.total < best.total - 1) best = option;
    }
  }
  return best === than ? undefined : best;
}

const UNITS: Record<string, number> = { k: 1e3, m: 1e6, b: 1e9 };

/** Reads amounts such as 500,000, 900m or 1.2b. NaN if it isn't one. */
export function parseAmount(text: string): number {
  const match = /^(\d+\.?\d*|\.\d+)([kmb]?)$/.exec(text.trim().toLowerCase().replace(/[,\s_]|isk|m³|m3$/g, ""));
  return match ? Number(match[1]) * (UNITS[match[2]] ?? 1) : NaN;
}

export const isVolume = (value: number) => value > 0 && value <= VOLUME_LIMIT;
export const isCollateral = (value: number) => value >= 0 && value <= COLLATERAL_LIMIT;
