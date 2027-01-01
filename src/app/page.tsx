import Link from "next/link";

export default function Home() {
  return (
    <>
      <div className="plate">
        {/* eslint-disable-next-line @next/next/no-img-element -- brand SVGs are served unmodified */}
        <img src="/brand/icx-logo-on-dark.svg" width="405" height="293" alt="Inner Circle Excavations" />
      </div>
      <div className="rule" aria-hidden="true" />
      <main id="main">
        <section className="hero wrap">
          <h1>Tools for EVE Online</h1>
          <p className="lede">
            Made by Inner Circle Excavations <span className="tk">&lt;ICX&gt;</span> and free for any capsuleer.
            There&apos;s no account, and your work is saved in this browser.
          </p>
        </section>
        <section className="sec wrap" aria-label="Tools">
          <div className="cards">
            <article className="card">
              <div className="card-hd"><h2>LinkTools</h2></div>
              <p>
                Write mails, bios and MOTDs with clickable in-game links, colours and sizes. Paste a zKillboard,
                EveWho or DOTLAN address and it becomes an EVE link.
              </p>
              <div className="actions"><Link className="btn btn-primary" href="/linktools">Open LinkTools</Link></div>
            </article>
            <article className="card">
              <div className="card-hd"><h2>TextArts</h2></div>
              <p>
                Symbols for ship names: frames, patterns and faces. Every one
                fits in 32 characters.
              </p>
              <div className="actions"><Link className="btn btn-primary" href="/textarts">Open TextArts</Link></div>
            </article>
            <article className="card">
              <div className="card-hd"><h2>HaulingFees</h2></div>
              <p>
                The reward for an ICX courier contract between Jita, Saikanen and Usi, by DST or freighter.
              </p>
              <div className="actions"><Link className="btn btn-primary" href="/haulingfees">Open HaulingFees</Link></div>
            </article>
          </div>
          <div className="also">
            <p className="lab">The alliance</p>
            <p className="also-text">
              ICX mines, drills moons and builds in high-security space. <Link href="/about">About ICX and how to join</Link>
            </p>
          </div>
        </section>
      </main>
    </>
  );
}
