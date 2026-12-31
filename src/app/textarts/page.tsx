import type { Metadata } from "next";
import { SHIP_NAME_MAX } from "@/data/textarts";
import { TextArts } from "./TextArts";

export const metadata: Metadata = {
  title: "TextArts",
  description: "Symbols for EVE Online ship names: frames, patterns and faces, all within 32 characters.",
};

export default function TextArtsPage() {
  return (
    <main id="main" className="wrap tool">
      <h1>TextArts</h1>
      <p className="lede">Frames, patterns and faces for ship names, all within {SHIP_NAME_MAX} characters.</p>
      <TextArts />
    </main>
  );
}
