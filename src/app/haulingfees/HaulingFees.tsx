"use client";

import { useState, useSyncExternalStore } from "react";
import { CopyButton } from "@/components/CopyButton";
import {
  LANES, MODES, RATES, SECURITY, SHIPS, SYSTEMS, TIERS, autoTier, basePrice, cheaperQuote, isCollateral, isVolume,
  parseAmount, quote, routeBetween, splitProblem, type Load, type Mode, type Quote, type System, type Tier,
} from "@/lib/eve/hauling";

const MODE_NAMES: Record<Mode, string> = { internal: "Internal", public: "Public" };

const whole = (value: number) => Math.round(value).toLocaleString("en-US");
const millions = (value: number) => `${Number((value / 1e6).toFixed(2))}M`;

/** The rate mode lives in the address, so /haulingfees#public can be linked to. */
function subscribe(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}
function setMode(mode: Mode) {
  history.replaceState(history.state, "", `#${mode}`);
  window.dispatchEvent(new Event("hashchange"));
}

export function HaulingFees() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => "");
  const mode: Mode = hash === "#public" ? "public" : "internal";
  const [[from, to], setLane] = useState<[System, System]>(["Saikanen", "Jita"]);
  const [volumeText, setVolumeText] = useState("500,000");
  const [collateralText, setCollateralText] = useState("900m");
  const [ship, setShip] = useState<Tier | "auto">("auto");
  const [canSplit, setCanSplit] = useState(true);

  const volume = parseAmount(volumeText);
  const collateral = collateralText.trim() ? parseAmount(collateralText) : 0;
  const load: Load = { mode, from, to, volume, collateral, canSplit };
  const tier = ship === "auto" ? autoTier(volume) : ship;
  const isValid = isVolume(volume) && isCollateral(collateral);
  const problem = isValid ? splitProblem(load, tier) : "Check the load to see its reward.";

  // Choosing the system at the other end swaps the two.
  const setFrom = (next: System) => setLane([next, next === to ? from : to]);
  const setTo = (next: System) => setLane([next === from ? to : from, next]);

  return (
    <>
      <div className="split">
        <section className="panel fees-form" aria-labelledby="load-h">
          <h2 id="load-h">Your load</h2>
          <Choice label="Rates" value={mode} options={MODES.map((id) => [id, MODE_NAMES[id]])} onChange={setMode} />
          <Choice label="From" value={from} options={SYSTEMS.map((id) => [id, id])} onChange={setFrom} />
          <Choice label="To" value={to} options={SYSTEMS.map((id) => [id, id])} onChange={setTo} />
          <label>
            <span className="field">Volume, m³</span>
            <input
              type="text"
              value={volumeText}
              onChange={(e) => setVolumeText(e.target.value)}
              autoComplete="off"
              aria-invalid={!isVolume(volume)}
              aria-describedby="volume-hint"
            />
          </label>
          <p id="volume-hint" className={isVolume(volume) ? "hint" : "warn"}>
            {isVolume(volume) ? `${whole(volume)} m³` : "Enter a volume up to 20,000,000 m³"}
          </p>
          <label>
            <span className="field">Collateral, ISK</span>
            <input
              type="text"
              value={collateralText}
              onChange={(e) => setCollateralText(e.target.value)}
              autoComplete="off"
              aria-invalid={!isCollateral(collateral)}
              aria-describedby="collateral-hint"
            />
          </label>
          <p id="collateral-hint" className={isCollateral(collateral) ? "hint" : "warn"}>
            {isCollateral(collateral) ? `${whole(collateral)} ISK` : "Enter an amount up to 100b, such as 900m or 1.2b"}
          </p>
          <Choice
            label="Ship"
            value={ship}
            options={[["auto", "Auto"], ...TIERS.map((id) => [id, SHIPS[id].name] as const)]}
            onChange={setShip}
          />
          <Choice
            label="Splitting"
            value={canSplit ? "yes" : "no"}
            options={[["yes", "Can be split"], ["no", "Cannot be split"]]}
            onChange={(next) => setCanSplit(next === "yes")}
          />
        </section>

        <section className="panel" aria-labelledby="reward-h">
          <h2 id="reward-h">Reward</h2>
          {problem ? (
            <p className={isValid ? "warn" : "hint"} role="status">{problem}</p>
          ) : (
            <Result load={load} result={quote(load, tier)} />
          )}
        </section>
      </div>

      <section className="panel" aria-labelledby="route-h">
        <h2 id="route-h">Route</h2>
        <ol className="route">
          {routeBetween(from, to).map((system) => (
            <li key={system}>
              {system} <span className="d">{SECURITY[system].toFixed(1)}</span>
            </li>
          ))}
        </ol>
      </section>

      <RateCard mode={mode} />
    </>
  );
}

function Choice<T extends string>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (value: T) => void;
}) {
  return (
    <div>
      <span className="field" aria-hidden="true">{label}</span>
      <div className="choice" role="group" aria-label={label}>
        {options.map(([id, name]) => (
          <button key={id} type="button" className="btn btn-sm" aria-pressed={id === value} onClick={() => onChange(id)}>
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

function Result({ load, result }: { load: Load; result: Quote }) {
  const { tier, contracts, fee, total } = result;
  const { name, included } = SHIPS[tier];
  const isSplit = contracts > 1;
  const cheaper = cheaperQuote(load, result);
  const details = [
    `Courier contract${isSplit ? ` (make ${contracts})` : ""}`,
    `From: ${load.from}`,
    `To: ${load.to}`,
    `Ship: ${name}`,
    `Volume: ${whole(Math.ceil(result.volume))} m³`,
    `Collateral: ${whole(Math.ceil(result.collateral))} ISK`,
    `Reward: ${whole(fee)} ISK`,
  ].join("\n");

  return (
    <>
      <p>{name}, {load.from} to {load.to}</p>
      <p className="fee" role="status">{millions(total)} ISK</p>
      {isSplit && <p>Split into {contracts} equal contracts of {millions(fee)} each.</p>}
      {result.volume < included && (
        <p className="hint">
          {isSplit ? "Each contract costs the same" : "Same price"} as {whole(included)} m³, the volume included with a{" "}
          {tier === "dst" ? name : name.toLowerCase()}.
        </p>
      )}
      <table>
        <caption className="sr">How the reward is worked out</caption>
        <tbody>
          <tr><th scope="row">Base price, {result.jumps} jumps</th><td>{millions(result.base)}</td></tr>
          <tr><th scope="row">Collateral multiplier</th><td>×{result.multiplier}</td></tr>
          <tr><th scope="row">Extra volume, {result.steps} × 10,000 m³</th><td>{millions(result.overage)}</td></tr>
          {isSplit && <tr><th scope="row">Contracts</th><td>×{contracts}</td></tr>}
        </tbody>
      </table>
      {cheaper && (
        <p className="cheaper">
          <b>Cheaper:</b> {cheaper.contracts} {SHIPS[cheaper.tier].name} contract{cheaper.contracts > 1 && "s"} of{" "}
          {whole(Math.ceil(cheaper.volume))} m³ at {millions(cheaper.fee)}
          {cheaper.contracts > 1 && ` each, ${millions(cheaper.total)} in total`}.
        </p>
      )}
      <div className="row fee-copy">
        <CopyButton className="btn btn-primary" label="Copy reward" text={String(Math.round(fee))} />
        <CopyButton className="btn" label="Copy details" text={details} />
      </div>
      {isSplit && <p className="hint">Both copy the figures for one contract.</p>}
    </>
  );
}

function RateCard({ mode }: { mode: Mode }) {
  const rates = RATES[mode];
  return (
    <section className="panel" aria-labelledby="rates-h">
      <h2 id="rates-h">{MODE_NAMES[mode]} rates</h2>
      <table className="rates">
        <thead>
          <tr>
            <th scope="col">Lane, either way</th>
            {TIERS.map((tier) => (
              <th key={tier} scope="col">{SHIPS[tier].name} <span className="hint">{whole(SHIPS[tier].included)} m³</span></th>
            ))}
          </tr>
        </thead>
        <tbody>
          {LANES.map(({ from, to, route }) => (
            <tr key={from + to}>
              <th scope="row">{from} – {to}</th>
              {TIERS.map((tier) => <td key={tier}>{millions(basePrice(mode, tier, route.length - 1))}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="rules">
        <li>
          Extra volume, per 10,000 m³ or part of it: {millions(rates.dst.over)} by DST, {millions(rates.freighter.over)} by
          freighter. Collateral doesn&apos;t multiply it.
        </li>
        <li>One contract holds up to 62,500 m³ by DST or 1,000,000 m³ by freighter.</li>
        <li>Collateral up to 1.5b is included. Up to 3b doubles the base price, and up to 5b makes it four times.</li>
        <li>On Usi lanes the base price doubles above 1b, because Usi is 0.5 space.</li>
      </ul>
    </section>
  );
}
