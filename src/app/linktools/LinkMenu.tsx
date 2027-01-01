"use client";

import { type KeyboardEvent, useEffect, useLayoutEffect, useRef } from "react";
import { CATEGORY_LABELS, type Category } from "@/lib/eve/links";

const LINK_TYPES: Category[] = [
  "character", "corporation", "alliance", "solar_system", "station", "inventory_type",
  "constellation", "region", "faction",
];

interface Props {
  /** Viewport position of the top left corner. Moved if the menu wouldn't fit. */
  x: number;
  y: number;
  onPick: (category: Category) => void;
  /** `refocus` is false when the person clicked or tabbed somewhere else. */
  onClose: (refocus: boolean) => void;
}

export function LinkMenu({ x, y, onPick, onClose }: Props) {
  const menu = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = menu.current;
    if (!element) return;
    const { width, height } = element.getBoundingClientRect();
    element.style.left = `${Math.max(8, Math.min(x, document.documentElement.clientWidth - width - 8))}px`;
    element.style.top = `${Math.max(8, Math.min(y, window.innerHeight - height - 8))}px`;
    element.querySelector("button")?.focus({ preventScroll: true });
  }, [x, y]);

  // The menu is fixed to the viewport, so it can't follow the text when the page moves.
  useEffect(() => {
    const close = () => onClose(false);
    const outside = (event: PointerEvent) => {
      if (!menu.current?.contains(event.target as Node)) close();
    };
    window.addEventListener("scroll", close);
    window.addEventListener("resize", close);
    document.addEventListener("pointerdown", outside);
    return () => {
      window.removeEventListener("scroll", close);
      window.removeEventListener("resize", close);
      document.removeEventListener("pointerdown", outside);
    };
  }, [onClose]);

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      onClose(true);
    } else if (event.key === "Tab") {
      onClose(false);
      return;
    } else {
      const items = [...(menu.current?.querySelectorAll("button") ?? [])];
      const at = items.indexOf(document.activeElement as HTMLButtonElement);
      const target = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: -1 }[event.key];
      if (target === undefined) return;
      items.at(target % items.length)?.focus();
    }
    event.preventDefault();
  }

  return (
    <div ref={menu} className="menu" role="menu" aria-label="Link selected text as" onKeyDown={onKeyDown}>
      <span className="lab" aria-hidden="true">Link as</span>
      {LINK_TYPES.map((type) => (
        <button key={type} type="button" role="menuitem" tabIndex={-1} onClick={() => onPick(type)}>
          {CATEGORY_LABELS[type]}
        </button>
      ))}
    </div>
  );
}
