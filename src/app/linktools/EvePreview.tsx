import type { CSSProperties } from "react";
import type { ParsedMarkup, RunStyle } from "@/lib/eve/markup";

/** The colour the game's own editor gives links. */
const LINK_COLOR = "#d98d00";
const clampSize = (size: number) => Math.min(Math.max(size, 8), 40);

function toCss(style: RunStyle): CSSProperties {
  return {
    color: style.color ?? (style.href ? LINK_COLOR : undefined),
    fontSize: style.size ? clampSize(style.size) : undefined,
    fontStyle: style.italic ? "italic" : undefined,
    fontWeight: style.bold ? 600 : undefined,
    textDecoration: style.underline ? "underline" : undefined,
    textTransform: style.uppercase ? "uppercase" : undefined,
  };
}

/** Pasted markup can come from anyone, so links here are inert and nothing reaches innerHTML. */
export function EvePreview({ parsed }: { parsed: ParsedMarkup }) {
  return (
    <div className="eve-preview">
      {parsed.runs.length === 0 && <span className="hint">Your text appears here.</span>}
      {parsed.runs.map((run, index) =>
        run.type === "break" ? (
          <br key={index} />
        ) : (
          <span key={index} style={toCss(run.style)} title={run.style.href}>
            {run.text}
          </span>
        ),
      )}
    </div>
  );
}
