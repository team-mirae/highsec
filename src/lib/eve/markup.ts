/**
 * EVE text markup: tokenizer, style resolver and writers.
 *
 * Follows https://developers.eveonline.com/docs/guides/eve-html/. The client is
 * not an HTML parser: unknown tags vanish, tags may cross, and a stray `<`
 * swallows text up to the next `>`. The resolver copies that behaviour so the
 * preview shows what the game would.
 */

/** ESI's limit for a mail body. Tags count towards it. */
export const MAIL_MAX = 10_000;

export interface RunStyle {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  uppercase?: boolean;
  /** CSS colour, already validated. */
  color?: string;
  size?: number;
  /** Raw link payload, for example `showinfo:5//30000142`. */
  href?: string;
}

export type Run = { type: "text"; text: string; style: RunStyle } | { type: "break" };

export interface FoundLink {
  payload: string;
  label: string;
}

export interface ParsedMarkup {
  runs: Run[];
  links: FoundLink[];
  warnings: string[];
}

type Token =
  | { type: "text"; text: string }
  | { type: "open"; name: string; value?: string; attrs: Record<string, string> }
  | { type: "close"; name: string };

const KNOWN_TAGS = new Set([
  "a", "b", "br", "center", "color", "font", "fontsize", "hint", "i", "left",
  "letterspace", "loc", "localized", "lowercase", "right", "t", "u", "uppercase", "url",
]);

const TAG = /<(?:"[^"]*"|'[^']*'|[^>"'])*>/y;
const ATTRIBUTE = /([a-z][a-z0-9]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]*))/gi;
const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&nbsp;": " " };

export function unescapeText(text: string): string {
  return text.replace(/&(?:amp|lt|gt|nbsp);/gi, (m) => ENTITIES[m.toLowerCase()]);
}

export function escapeText(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function unquote(value: string): string {
  const match = /^\s*(?:"([^"]*)"|'([^']*)'|([^\s]*))/.exec(value);
  return match ? (match[1] ?? match[2] ?? match[3] ?? "") : "";
}

function parseTag(body: string): Token | null {
  const close = /^\s*\/\s*([a-z]+)/i.exec(body);
  if (close) return { type: "close", name: close[1].toLowerCase() };

  const open = /^\s*([a-z]+)([\s\S]*)$/i.exec(body);
  if (!open) return null;
  const name = open[1].toLowerCase();
  const rest = open[2];

  // `<url:showinfo:...>` is a legacy spelling of `<url=showinfo:...>`.
  const tagValue = /^\s*=/.test(rest) || (name === "url" && rest.startsWith(":"));
  const attrs: Record<string, string> = {};
  if (!tagValue) {
    for (const m of rest.matchAll(ATTRIBUTE)) {
      attrs[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? "";
    }
  }
  return {
    type: "open",
    name,
    value: tagValue ? unquote(rest.replace(/^\s*[=:]/, "")) : undefined,
    attrs,
  };
}

function tokenize(input: string, warnings: Set<string>): Token[] {
  const tokens: Token[] = [];
  let position = 0;
  while (position < input.length) {
    const start = input.indexOf("<", position);
    const end = start === -1 ? input.length : start;
    if (end > position) tokens.push({ type: "text", text: unescapeText(input.slice(position, end)) });
    if (start === -1) break;

    TAG.lastIndex = start;
    const match = TAG.exec(input);
    const stop = match ? TAG.lastIndex : input.indexOf(">", start) + 1;
    if (stop === 0) {
      warnings.add("A < with no closing > hides everything after it. Write &lt; for a literal <.");
      break;
    }
    const token = parseTag(input.slice(start + 1, stop - 1));
    if (token && token.type !== "text" && KNOWN_TAGS.has(token.name)) {
      tokens.push(token);
    } else {
      const shown = input.slice(start, Math.min(stop, start + 24));
      warnings.add(`EVE drops ${shown}${stop > start + 24 ? "…" : ""} because it isn't a tag it knows.`);
    }
    position = stop;
  }
  return tokens;
}

/** Accepts `#AARRGGBB`, `0xAARRGGBB[L]` and six-digit forms. EVE puts alpha first. */
export function parseColor(value: string): string | undefined {
  const text = value.trim().toLowerCase();
  // The only two names that appear in the game's own data.
  if (text === "yellow" || text === "white") return text;
  const match = /^(?:#|0x)([0-9a-f]{6}|[0-9a-f]{8})l?$/.exec(text);
  if (!match) return undefined;
  const hex = match[1].padStart(8, "f");
  const [a, r, g, b] = [0, 2, 4, 6].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgb(${r} ${g} ${b} / ${Math.round((a / 255) * 100) / 100})`;
}

function parseSize(value: string | undefined): number | undefined {
  const size = Number(value);
  return value && Number.isFinite(size) && size > 0 ? size : undefined;
}

function styleOf(token: Extract<Token, { type: "open" }>): RunStyle {
  const { name, value, attrs } = token;
  switch (name) {
    case "b":
      return { bold: true };
    case "i":
      return { italic: true };
    case "u":
      return { underline: true };
    case "uppercase":
      return { uppercase: true };
    case "color":
      return { color: parseColor(value ?? "") };
    case "fontsize":
      return { size: parseSize(value) };
    case "font":
      return { color: parseColor(attrs.color ?? ""), size: parseSize(attrs.size) };
    case "a":
      return { href: attrs.href };
    case "url":
      return { href: value ?? attrs.href };
    default:
      return {};
  }
}

function merge(styles: RunStyle[]): RunStyle {
  const merged: RunStyle = {};
  for (const style of styles) {
    for (const [key, value] of Object.entries(style)) {
      if (value !== undefined) Object.assign(merged, { [key]: value });
    }
  }
  return merged;
}

export function parseMarkup(input: string): ParsedMarkup {
  const warnings = new Set<string>();
  const runs: Run[] = [];
  const links: FoundLink[] = [];
  const stack: { name: string; style: RunStyle; link?: FoundLink }[] = [];

  for (const token of tokenize(input, warnings)) {
    if (token.type === "text") {
      token.text.split(/\r\n|\r|\n/).forEach((line, index) => {
        if (index > 0) runs.push({ type: "break" });
        if (!line) return;
        runs.push({ type: "text", text: line, style: merge(stack.map((s) => s.style)) });
        const link = stack.findLast((s) => s.link)?.link;
        if (link) link.label += line;
      });
    } else if (token.type === "open") {
      if (token.name === "br") {
        runs.push({ type: "break" });
      } else if (token.name === "t") {
        runs.push({ type: "text", text: "\t", style: {} });
      } else {
        const style = styleOf(token);
        const link = style.href ? { payload: style.href, label: "" } : undefined;
        if (link) links.push(link);
        stack.push({ name: token.name, style, link });
      }
    } else {
      const index = stack.findLastIndex((s) => s.name === token.name);
      if (index !== -1) stack.splice(index, 1);
    }
  }

  if (stack.some((s) => s.link)) {
    warnings.add("A link is never closed, so the rest of the text becomes part of it. Add </url>.");
  }
  return { runs, links, warnings: [...warnings] };
}

export function linkMarkup(payload: string, label: string): string {
  return `<url=${payload}>${escapeText(label)}</url>`;
}

/** `#rrggbb` to the opaque form the game reads. */
export function eveColor(hex: string): string {
  return `0xff${hex.replace("#", "").toLowerCase()}`;
}

export function colorTag(hex: string): string {
  return `<color=${eveColor(hex)}>`;
}

/** Colours each character on a straight line between two `#rrggbb` values. */
export function gradientMarkup(text: string, from: string, to: string): string {
  const units = text.match(/&(?:amp|lt|gt|nbsp);|[\s\S]/giu) ?? [];
  const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [start, end] = [channels(from), channels(to)];
  const last = Math.max(units.length - 1, 1);
  return units
    .map((unit, i) => {
      if (/^\s$/.test(unit)) return unit;
      const hex = start
        .map((c, k) => Math.round(c + ((end[k] - c) * i) / last).toString(16).padStart(2, "0"))
        .join("");
      return `${colorTag(`#${hex}`)}${unit}</color>`;
    })
    .join("");
}
