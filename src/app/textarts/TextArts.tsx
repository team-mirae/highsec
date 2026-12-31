"use client";

import { useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { FRAMES, SHIP_NAME_MAX, TEXT_ARTS, type TextArt } from "@/data/textarts";
import { isStringArray, useStored } from "@/lib/storage";

const NONE: string[] = [];
const FAVOURITES = "favourites";

export function TextArts() {
  const [favourites, setFavourites] = useStored("textarts.favourites", NONE, isStringArray);
  const [mine, setMine] = useStored("textarts.mine", NONE, isStringArray);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [frame, setFrame] = useState(1);

  const [before, after] = FRAMES[frame];
  const built = name.trim() ? before + name.trim() + after : "";
  const over = built.length - SHIP_NAME_MAX;
  const hasMarkup = /[<>]/.test(built);

  const needle = search.trim().toLowerCase();
  const groups = TEXT_ARTS.filter((g) => filter === "all" || filter === FAVOURITES || filter === g.id)
    .map((g) => ({
      ...g,
      items: g.items.filter(
        (item) =>
          (filter !== FAVOURITES || favourites.includes(item.text)) &&
          (!needle || `${item.text} ${item.gloss} ${g.label}`.toLowerCase().includes(needle)),
      ),
    }))
    .filter((g) => g.items.length > 0);

  function toggle(text: string) {
    setFavourites(favourites.includes(text) ? favourites.filter((t) => t !== text) : [text, ...favourites]);
  }

  return (
    <>
      <section className="panel" aria-labelledby="make-h">
        <h2 id="make-h">Make your own</h2>
        <div className="row">
          <label className="grow">
            <span className="sr">Ship name</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your ship name"
              autoComplete="off"
              dir="auto"
            />
          </label>
          <select aria-label="Frame" value={frame} onChange={(e) => setFrame(Number(e.target.value))}>
            {FRAMES.map(([left, right], index) => (
              <option key={index} value={index}>{left || right ? `${left}name${right}` : "No frame"}</option>
            ))}
          </select>
        </div>
        {built && (
          <>
            <p className="built"><bdi>{built}</bdi></p>
            <p className={over > 0 || hasMarkup ? "warn" : "hint"} role="status">
              {over > 0
                ? `${over} too many. A ship name holds ${SHIP_NAME_MAX}.`
                : hasMarkup
                  ? "EVE reads < and > as formatting, so part of this name may vanish."
                  : `${built.length} of ${SHIP_NAME_MAX} characters`}
            </p>
            <div className="row">
              <CopyButton className="btn btn-primary" text={built} disabled={over > 0} />
              <button
                type="button"
                className="btn"
                disabled={over > 0 || mine.includes(built)}
                onClick={() => setMine([built, ...mine])}
              >
                {mine.includes(built) ? "Saved" : "Save"}
              </button>
            </div>
          </>
        )}
        {mine.length > 0 && (
          <>
            <h3>Your names</h3>
            <ul className="results">
              {mine.map((text) => (
                <li key={text}>
                  <span className="grow result-name"><bdi>{text}</bdi></span>
                  <CopyButton className="btn btn-sm" text={text} />
                  <button type="button" className="btn btn-sm" onClick={() => setMine(mine.filter((t) => t !== text))}>
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <div className="filters">
        <label>
          <span className="sr">Search</span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by meaning, such as moon"
          />
        </label>
        <div className="toolbar" role="group" aria-label="Show">
          {[{ id: "all", label: "All" }, { id: FAVOURITES, label: "Favourites" }, ...TEXT_ARTS].map((g) => (
            <button
              key={g.id}
              type="button"
              className="btn btn-sm"
              aria-pressed={filter === g.id}
              onClick={() => setFilter(g.id)}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      {groups.length === 0 && (
        <p className="hint">
          {filter === FAVOURITES && !needle ? "No favourites yet. Select a star to keep a name here." : "Nothing matches."}
        </p>
      )}
      {groups.map((g) => (
        <section key={g.id} className="art-group" aria-labelledby={`g-${g.id}`}>
          <h2 id={`g-${g.id}`}>{g.label}</h2>
          <ul className="arts">
            {g.items.map((item) => (
              <Art key={item.text} item={item} lang={g.lang} starred={favourites.includes(item.text)} onToggle={toggle} />
            ))}
          </ul>
        </section>
      ))}
      <p className="hint">
        The game&apos;s font may not have every symbol, so check a name on your ship before you undock.
      </p>
    </>
  );
}

function Art({ item, lang, starred, onToggle }: {
  item: TextArt;
  lang?: string;
  starred: boolean;
  onToggle: (text: string) => void;
}) {
  return (
    <li className="art">
      <p className="art-text"><bdi lang={lang}>{item.text}</bdi></p>
      <p className="hint">{item.gloss}</p>
      <div className="art-foot">
        <span className="d">{item.text.length}/{SHIP_NAME_MAX}</span>
        <button
          type="button"
          className="btn btn-sm"
          aria-pressed={starred}
          aria-label={`Favourite: ${item.gloss}`}
          onClick={() => onToggle(item.text)}
        >
          {starred ? "★" : "☆"}
        </button>
        <CopyButton className="btn btn-sm" text={item.text} />
      </div>
    </li>
  );
}
