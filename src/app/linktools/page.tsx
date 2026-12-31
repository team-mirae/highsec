import type { Metadata } from "next";
import { LinkTools } from "./LinkTools";

export const metadata: Metadata = {
  title: "LinkTools",
  description: "Make clickable EVE Online links and coloured text for mails, bios and MOTDs, with a live preview.",
};

export default function LinkToolsPage() {
  return (
    <main id="main" className="wrap tool">
      <h1>LinkTools</h1>
      <p className="lede">Build EVE text with in-game links and colours, or paste some to see what&apos;s in it.</p>
      <LinkTools />
    </main>
  );
}
