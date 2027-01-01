"use client";

import { type FormEvent, type MouseEvent, useCallback, useMemo, useRef, useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { CATEGORY_LABELS, type Category, describePayload } from "@/lib/eve/links";
import { MAIL_MAX, colorTag, gradientMarkup, linkMarkup, parseMarkup, unescapeText } from "@/lib/eve/markup";
import { type Candidate, resolveInput } from "@/lib/eve/resolve";
import { isString, useStored } from "@/lib/storage";
import { EvePreview } from "./EvePreview";
import { LinkMenu } from "./LinkMenu";

const SIZES = [10, 12, 14, 18, 24, 30];
/** Matches when the text ends inside a link, or inside a link's opening tag. */
const IN_LINK = /<(?:url|a)\b(?:(?!<\/(?:url|a)>)[\s\S])*$/i;
const SWATCHES: [name: string, hex: string][] = [
  ["White", "#ffffff"],
  ["Grey", "#b2b2b2"],
  ["Red", "#ff4d4d"],
  ["Orange", "#ff9a3c"],
  ["Yellow", "#ffc800"],
  ["Green", "#71e554"],
  ["Teal", "#4cffcc"],
  ["Sky", "#4acff3"],
  ["Blue", "#3d8cf5"],
  ["Violet", "#b18cff"],
  ["Pink", "#ff8ad1"],
];

interface Draft {
  id: string;
  name: string;
  text: string;
}
const NO_DRAFTS: Draft[] = [];
const isDrafts = (value: unknown): value is Draft[] =>
  Array.isArray(value) &&
  value.every((d) => d && isString(d.id) && isString(d.name) && isString(d.text));

type Lookup =
  | { state: "idle" }
  | { state: "loading" }
  | { state: "error"; message: string }
  | { state: "done"; query: string; results: Candidate[] };

export function LinkTools() {
  const [text, setText] = useStored("linktools.text", "", isString);
  const [drafts, setDrafts] = useStored("linktools.drafts", NO_DRAFTS, isDrafts);
  const [query, setQuery] = useState("");
  const [lookup, setLookup] = useState<Lookup>({ state: "idle" });
  const [custom, setCustom] = useState("#3d8cf5");
  const [from, setFrom] = useState("#ffc800");
  const [to, setTo] = useState("#ff4d4d");
  const [notice, setNotice] = useState("");
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const request = useRef(0);

  const parsed = useMemo(() => parseMarkup(text), [text]);

  /** Replaces the selection through the browser, so undo keeps working. */
  function replaceSelection(next: string, selectFrom: number, selectTo: number) {
    const area = editor.current;
    if (!area) return;
    const start = area.selectionStart;
    area.focus();
    if (!document.execCommand("insertText", false, next)) {
      area.setRangeText(next);
      setText(area.value);
    }
    area.setSelectionRange(start + selectFrom, start + selectTo);
    setNotice("");
  }

  function selection(): string {
    const area = editor.current;
    return area ? area.value.slice(area.selectionStart, area.selectionEnd) : "";
  }

  function wrap(open: string, close: string) {
    const inner = selection();
    replaceSelection(open + inner + close, open.length, open.length + inner.length);
  }

  function applyGradient() {
    const inner = selection();
    if (!inner || /[<>]/.test(inner)) {
      setNotice(inner ? "A gradient needs plain text. Select text without tags." : "Select the text to fade first.");
      return;
    }
    const next = gradientMarkup(inner, from, to);
    replaceSelection(next, 0, next.length);
  }

  function insertLink(candidate: Candidate) {
    const inner = selection();
    // Selected plain text becomes the label, so "our CEO" can link to a character.
    const label = inner && !/[<>]/.test(inner) ? unescapeText(inner) : candidate.label;
    const next = linkMarkup(candidate.payload, label);
    replaceSelection(next, next.length, next.length);
  }

  const closeMenu = useCallback((refocus: boolean) => {
    setMenu(null);
    if (refocus) editor.current?.focus();
  }, []);

  function openFromButton(event: MouseEvent<HTMLButtonElement>) {
    if (!selection().trim()) {
      setNotice("Select the name to link first.");
      return;
    }
    const box = event.currentTarget.getBoundingClientRect();
    setMenu({ x: box.left, y: box.bottom + 4 });
  }

  /** With nothing selected, or with Shift held, the browser's own menu opens as usual. */
  function openFromRightClick(event: MouseEvent) {
    if (event.shiftKey || !selection().trim()) return;
    event.preventDefault();
    setMenu({ x: event.clientX, y: event.clientY });
  }

  /** Looks up the selected name and turns it into a link, keeping the text as written. */
  async function linkSelection(category: Category) {
    const area = editor.current;
    if (!area) return;
    const before = area.value;
    const raw = selection();
    const inner = raw.trim();
    if (!inner || /[<>]/.test(inner)) {
      setNotice(inner ? "A link needs plain text. Select text without tags." : "Select the name to link first.");
      return;
    }
    const start = area.selectionStart + raw.indexOf(inner);
    if (IN_LINK.test(before.slice(0, start))) {
      setNotice("That text is already in a link.");
      return;
    }
    const name = unescapeText(inner);
    const type = CATEGORY_LABELS[category];
    setNotice(`Looking up “${name}”…`);
    try {
      const results = await resolveInput(name);
      const match = results.find((r) => r.type === type);
      if (area.value !== before) {
        setNotice("The text changed during the lookup. Select the name and try again.");
      } else if (match) {
        area.setSelectionRange(start, start + inner.length);
        const next = linkMarkup(match.payload, name);
        replaceSelection(next, next.length, next.length);
      } else if (results.length > 0) {
        setNotice(`No ${type.toLowerCase()} is called “${name}”. Found instead: ${results.map((r) => r.type).join(", ")}.`);
      } else {
        setNotice(`Nothing is called “${name}”. EVE only matches full names.`);
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The lookup failed.");
    }
  }

  async function find(event: FormEvent) {
    event.preventDefault();
    const input = query.trim();
    if (!input) return;
    const id = ++request.current;
    setLookup({ state: "loading" });
    try {
      const results = await resolveInput(input);
      if (id === request.current) setLookup({ state: "done", query: input, results });
    } catch (error) {
      if (id === request.current) {
        setLookup({ state: "error", message: error instanceof Error ? error.message : "The lookup failed." });
      }
    }
  }

  function saveDraft() {
    const name = window.prompt("Name this draft", parsed.runs.find((r) => r.type === "text")?.text.slice(0, 40) ?? "");
    if (!name?.trim()) return;
    setDrafts([{ id: crypto.randomUUID(), name: name.trim(), text }, ...drafts]);
  }

  function replaceText(next: string) {
    const isSaved = !text || drafts.some((d) => d.text === text);
    if (isSaved || window.confirm("Replace the text in the editor? It isn't saved as a draft.")) setText(next);
  }

  return (
    <>
      <section className="panel" aria-labelledby="find-h">
        <h2 id="find-h">Add a link</h2>
        <form className="row" onSubmit={find}>
          <label className="grow">
            <span className="sr">Name or address</span>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Jita, or a zKillboard address"
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          <button className="btn btn-primary" type="submit">Find</button>
        </form>
        <p className="hint">
          Type the full name of a system, station, character, corporation, alliance or item. You can also paste a web
          address, or an EVE code such as <code>fitting:</code> or <code>joinChannel:</code>.
        </p>
        <div aria-live="polite">
          {lookup.state === "loading" && <p className="hint">Looking it up…</p>}
          {lookup.state === "error" && <p className="warn">{lookup.message}</p>}
          {lookup.state === "done" && lookup.results.length === 0 && (
            <p className="warn">Nothing is called &ldquo;{lookup.query}&rdquo;. EVE only matches full names.</p>
          )}
          {lookup.state === "done" && lookup.results.length > 0 && (
            <ul className="results">
              {lookup.results.map((result) => (
                <li key={result.payload}>
                  <span className="lab">{result.type}</span>
                  <span className="grow result-name">{result.label}</span>
                  <button type="button" className="btn btn-sm" onClick={() => insertLink(result)}>Insert</button>
                  <CopyButton className="btn btn-sm" text={linkMarkup(result.payload, result.label)} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <div className="split">
        <section className="panel" aria-labelledby="edit-h">
          <h2 id="edit-h">Text</h2>
          <div className="toolbar" role="group" aria-label="Formatting">
            <button type="button" className="btn btn-sm" onClick={() => wrap("<b>", "</b>")}><b>Bold</b></button>
            <button type="button" className="btn btn-sm" onClick={() => wrap("<i>", "</i>")}><i>Italic</i></button>
            <button type="button" className="btn btn-sm" onClick={() => wrap("<u>", "</u>")}><u>Underline</u></button>
            <select
              aria-label="Font size"
              value=""
              onChange={(e) => wrap(`<fontsize=${e.target.value}>`, "</fontsize>")}
            >
              <option value="" disabled>Size</option>
              {SIZES.map((size) => <option key={size}>{size}</option>)}
            </select>
            <button type="button" className="btn btn-sm" aria-haspopup="menu" aria-expanded={menu !== null} onClick={openFromButton}>
              Link
            </button>
          </div>
          <div className="toolbar" role="group" aria-label="Colour">
            {SWATCHES.map(([name, hex]) => (
              <button
                key={hex}
                type="button"
                className="swatch"
                style={{ background: hex }}
                title={name}
                aria-label={name}
                onClick={() => wrap(colorTag(hex), "</color>")}
              />
            ))}
            <span className="pair">
              <input type="color" aria-label="Custom colour" value={custom} onChange={(e) => setCustom(e.target.value)} />
              <button type="button" className="btn btn-sm" onClick={() => wrap(colorTag(custom), "</color>")}>Colour</button>
            </span>
            <span className="pair">
              <input type="color" aria-label="Gradient start" value={from} onChange={(e) => setFrom(e.target.value)} />
              <input type="color" aria-label="Gradient end" value={to} onChange={(e) => setTo(e.target.value)} />
              <button type="button" className="btn btn-sm" onClick={applyGradient}>Gradient</button>
            </span>
          </div>
          <textarea
            ref={editor}
            aria-label="EVE text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onContextMenu={openFromRightClick}
            placeholder="Write here, or paste text copied from EVE. Select words, then choose a colour, or right-click to link them."
            rows={12}
            spellCheck={false}
          />
          {menu && (
            <LinkMenu
              x={menu.x}
              y={menu.y}
              onClose={closeMenu}
              onPick={(category) => {
                closeMenu(true);
                void linkSelection(category);
              }}
            />
          )}
          <p className={text.length > MAIL_MAX ? "warn" : "hint"} role="status">
            {notice ||
              (text.length > MAIL_MAX
                ? `${text.length.toLocaleString("en")} characters. An EVE mail holds ${MAIL_MAX.toLocaleString("en")}, tags included.`
                : `${text.length.toLocaleString("en")} characters, tags included`)}
          </p>
          <div className="row">
            <CopyButton className="btn btn-primary" text={text} label="Copy for EVE" disabled={!text} />
            <button type="button" className="btn" onClick={saveDraft} disabled={!text}>Save draft</button>
            <button type="button" className="btn" onClick={() => replaceText("")} disabled={!text}>Clear</button>
          </div>
        </section>

        <section className="panel" aria-labelledby="preview-h">
          <h2 id="preview-h">Preview</h2>
          <EvePreview parsed={parsed} />
          {parsed.warnings.map((warning) => <p key={warning} className="warn">{warning}</p>)}
          <p className="hint">Sizes and fonts are approximate. The game scales text with your UI settings.</p>
          {parsed.links.length > 0 && (
            <>
              <h3>Links in this text</h3>
              <ul className="results">
                {parsed.links.map((link, index) => (
                  <li key={index}>
                    <span className="lab">{describePayload(link.payload)}</span>
                    <span className="grow result-name">
                      {link.label || "(no label)"}
                      <code>{link.payload}</code>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      {drafts.length > 0 && (
        <section className="panel" aria-labelledby="drafts-h">
          <h2 id="drafts-h">Drafts</h2>
          <ul className="results">
            {drafts.map((draft) => (
              <li key={draft.id}>
                <span className="grow result-name">{draft.name}</span>
                <button type="button" className="btn btn-sm" onClick={() => replaceText(draft.text)}>Open</button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    if (window.confirm(`Delete the draft "${draft.name}"?`)) {
                      setDrafts(drafts.filter((d) => d.id !== draft.id));
                    }
                  }}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
          <p className="hint">Drafts are saved in this browser only.</p>
        </section>
      )}
    </>
  );
}
