import { z } from "zod";
import { FRAMES, SHIP_NAME_MAX, TEXT_ARTS } from "@/data/textarts";
import {
  COLLATERAL_LIMIT, MODES, SHIPS, SYSTEMS, TIERS, VOLUME_LIMIT, cheaperQuote, isCollateral, isVolume,
  parseAmount, quote, splitProblem, type Load, type Mode, type Quote, type System,
} from "@/lib/eve/hauling";
import { describePayload } from "@/lib/eve/links";
import { MAIL_MAX, escapeText, gradientMarkup, linkMarkup, parseMarkup } from "@/lib/eve/markup";
import { resolveInput } from "@/lib/eve/resolve";

interface Definition<S extends z.ZodObject> {
  /** Used as the MCP tool name and the REST path. */
  name: string;
  title: string;
  description: string;
  /** Strings only, so the same schema reads a query string. */
  input: S;
  example: Record<string, string>;
  /** What comes back, for the docs page. */
  returns: string;
  /** Calls ESI or zKillboard. */
  isLookup?: boolean;
  run: (input: z.infer<S>) => object | Promise<object>;
}

export type Tool = Omit<Definition<z.ZodObject>, "run"> & {
  /** Throws a ZodError on bad input. */
  run: (input: unknown) => Promise<object>;
};

function tool<S extends z.ZodObject>(definition: Definition<S>): Tool {
  return { ...definition, run: async (input) => definition.run(definition.input.parse(input)) };
}

const GROUPS = TEXT_ARTS.map((group) => group.id);

const hex = z.string().regex(/^#[0-9a-f]{6}$/i, "Use a colour such as #ffc800");

const amount = (isValid: (value: number) => boolean, error: string) =>
  z.string().trim().max(40).refine((text) => isValid(parseAmount(text)), error);

interface HaulingInput {
  from: System;
  to: System;
  volume: string;
  collateral?: string;
  rates?: Mode;
  split?: "yes" | "no";
}

const toLoad = ({ from, to, volume, collateral = "0", rates = "internal", split }: HaulingInput): Load => ({
  mode: rates, from, to, volume: parseAmount(volume), collateral: parseAmount(collateral), canSplit: split !== "no",
});

const describeQuote = ({ tier, contracts, volume, collateral, fee, total }: Quote) => ({
  ship: SHIPS[tier].name,
  contracts,
  volumePerContract: Math.ceil(volume),
  collateralPerContract: Math.ceil(collateral),
  rewardPerContract: Math.round(fee),
  totalReward: Math.round(total),
});

export const TOOLS: Tool[] = [
  tool({
    name: "find_link",
    title: "Find an EVE link",
    description:
      "Turns a name or web address into a clickable in-game EVE link. Takes the full name of a system, station, character, corporation, alliance or item, or an address from zKillboard, EveWho, DOTLAN or EVE Ref. Names must match in full. One name can match several things.",
    input: z.object({
      q: z.string().trim().min(1).max(500).describe("Full name or web address"),
      label: z.string().trim().min(1).max(200).optional().describe("Link text. Defaults to the name found"),
    }),
    example: { q: "Jita" },
    returns: "results: a list of type, label, payload and markup. Paste the markup into EVE. The list is empty if nothing matches.",
    isLookup: true,
    run: async ({ q, label }) => ({
      results: (await resolveInput(q)).map((found) => ({
        ...found,
        label: label ?? found.label,
        markup: linkMarkup(found.payload, label ?? found.label),
      })),
    }),
  }),
  tool({
    name: "check_markup",
    title: "Check EVE text",
    description:
      "Reads EVE text markup, such as a mail, bio or MOTD copied from the game. Returns its plain text, its links, and warnings about anything the game would drop.",
    input: z.object({
      text: z.string().min(1).max(20_000).describe("EVE markup"),
    }),
    example: { text: "Meet in <url=showinfo:5//30000142>Jita</url>" },
    returns: `text, links (type, label and payload), warnings, length with tags included, and fitsMail, which is true up to ${MAIL_MAX.toLocaleString("en")} characters.`,
    run: ({ text }) => {
      const { runs, links, warnings } = parseMarkup(text);
      return {
        text: runs.map((run) => (run.type === "break" ? "\n" : run.text)).join(""),
        links: links.map(({ payload, label }) => ({ type: describePayload(payload), label, payload })),
        warnings,
        length: text.length,
        fitsMail: text.length <= MAIL_MAX,
      };
    },
  }),
  tool({
    name: "gradient_text",
    title: "Colour text with a gradient",
    description:
      "Fades plain text from one colour to another, as EVE markup. Give both colours the same value for a single colour. Each letter gets its own tag, so the result is much longer than the text.",
    input: z.object({
      text: z.string().min(1).max(500).describe("Plain text, without tags"),
      from: hex.describe("First colour, such as #ffc800"),
      to: hex.describe("Last colour, such as #ff4d4d"),
    }),
    example: { text: "Fly safe", from: "#ffc800", to: "#ff4d4d" },
    returns: "markup and its length.",
    run: ({ text, from, to }) => {
      const markup = gradientMarkup(escapeText(text), from, to);
      return { markup, length: markup.length };
    },
  }),
  tool({
    name: "search_textarts",
    title: "Search ship name symbols",
    description: `Searches the TextArts library of symbols for ship names (frames, patterns and faces), all within ${SHIP_NAME_MAX} characters. Leave both fields out to get the whole library.`,
    input: z.object({
      q: z.string().trim().max(100).optional().describe("Text or description, such as stars"),
      group: z.enum(GROUPS).optional().describe(`One of ${GROUPS.join(", ")}`),
    }),
    example: { q: "stars" },
    returns: "results: a list of text, meaning, group and length.",
    run: ({ q = "", group }) => ({
      results: TEXT_ARTS.filter(({ id }) => !group || id === group).flatMap(({ id, label, items }) =>
        items
          .filter((item) => `${item.text} ${item.gloss} ${label}`.toLowerCase().includes(q.toLowerCase()))
          .map((item) => ({ text: item.text, meaning: item.gloss, group: id, length: item.text.length })),
      ),
    }),
  }),
  tool({
    name: "frame_ship_name",
    title: "Frame a ship name",
    description: `Puts a ship name inside each TextArts frame and returns the ones within ${SHIP_NAME_MAX} characters.`,
    input: z.object({
      name: z
        .string()
        .trim()
        .min(1)
        .max(SHIP_NAME_MAX)
        .regex(/^[^<>]*$/, "EVE reads < and > as formatting, so leave them out")
        .describe("Ship name, without < or >"),
    }),
    example: { name: "Rorqual One" },
    returns: "results: a list of text and length.",
    run: ({ name }) => ({
      results: FRAMES.map(([before, after]) => before + name + after)
        .filter((text) => text.length <= SHIP_NAME_MAX)
        .map((text) => ({ text, length: text.length })),
    }),
  }),
  tool({
    name: "hauling_fee",
    title: "Work out a hauling fee",
    description:
      "Works out the reward for an Inner Circle Excavations (ICX) courier contract between Jita, Saikanen and Usi. Loads too big or too valuable for one contract are split into equal ones, unless split is no.",
    input: z
      .object({
        from: z.enum(SYSTEMS).describe(`Where it starts: ${SYSTEMS.join(", ")}`),
        to: z.enum(SYSTEMS).describe("Where it goes. Same choices, but not the same system"),
        volume: amount(isVolume, `Use a volume above 0 and up to ${VOLUME_LIMIT.toLocaleString("en")}`).describe(
          "Volume in m³, such as 500000",
        ),
        collateral: amount(isCollateral, `Use an amount up to ${COLLATERAL_LIMIT / 1e9}b, such as 900m`)
          .optional()
          .describe("Collateral in ISK, such as 900m or 1.2b. Defaults to 0"),
        rates: z.enum(MODES).optional().describe("internal or public. Defaults to internal"),
        ship: z.enum(TIERS).optional().describe("dst or freighter. Defaults to the one that suits the volume"),
        split: z
          .enum(["yes", "no"])
          .optional()
          .describe("Whether the load can be split into several contracts: yes or no. Defaults to yes"),
      })
      .refine(({ from, to }) => from !== to, { path: ["to"], message: "Choose a different system from the start" })
      .superRefine((input, ctx) => {
        const problem = splitProblem(toLoad(input), input.ship);
        if (problem) ctx.addIssue({ code: "custom", path: ["split"], message: problem });
      }),
    example: { from: "Jita", to: "Usi", volume: "750000", collateral: "1.2b" },
    returns:
      "ship, contracts, volumePerContract, collateralPerContract, rewardPerContract and totalReward, the sums behind them (jumps, basePrice, collateralMultiplier and extraVolumeFee), and cheaper, which is another ship or split that costs less, or null.",
    run: (input) => {
      const load = toLoad(input);
      const result = quote(load, input.ship);
      const cheaper = cheaperQuote(load, result);
      return {
        ...describeQuote(result),
        jumps: result.jumps,
        basePrice: result.base,
        collateralMultiplier: result.multiplier,
        extraVolumeFee: result.overage,
        cheaper: cheaper ? describeQuote(cheaper) : null,
      };
    },
  }),
];
