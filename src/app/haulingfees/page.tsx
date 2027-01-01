import type { Metadata } from "next";
import { HaulingFees } from "./HaulingFees";

export const metadata: Metadata = {
  title: "HaulingFees",
  description: "Work out the reward for an ICX courier contract between Jita, Saikanen and Usi, by DST or freighter.",
};

export default function HaulingFeesPage() {
  return (
    <main id="main" className="wrap tool">
      <h1>HaulingFees</h1>
      <p className="lede">Work out the reward for an ICX courier contract between Jita, Saikanen and Usi.</p>
      <HaulingFees />
    </main>
  );
}
