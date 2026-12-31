import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About ICX",
  description:
    "Inner Circle Excavations (ICX) is an EVE Online alliance of miners, moon drillers and builders in high-security space.",
};

// Ported from highsec.dev. Figures are dated in the note at the end of the page.
export default function AboutPage() {
  return (
    <main id="main">
      <section className="hero wrap">
        <p className="lab">EVE Online alliance · High-security space</p>
        <h1>Mining, moon drilling and industry, done together</h1>
        <p className="lede">Inner Circle Excavations <span className="tk">&lt;ICX&gt;</span> is an alliance of miners, moon drillers and builders working out of high-security space. Almost all of its 103 members fly with one of two corporations, and both are taking new pilots.</p>
        <div className="actions">
          <a className="btn btn-primary" href="#join">Find a corporation to join</a>
          <a className="btn" href="#about">About the alliance</a>
        </div>
    
        <dl className="stats">
          <div><dt className="lab">Members</dt><dd className="stat">103</dd></div>
          <div><dt className="lab">Corporations</dt><dd className="stat">5</dd></div>
          <div><dt className="lab">Founded</dt><dd className="stat">Jan 2026</dd></div>
          <div><dt className="lab">War-eligible corps</dt><dd className="stat">0</dd></div>
        </dl>
      </section>
    
      <section className="sec wrap" id="about" aria-labelledby="about-h">
        <div className="sec-hd">
          <p className="lab">About</p>
          <h2 id="about-h">An alliance built around industry</h2>
        </div>
        <div className="two">
          <div>
            <p>ICX exists for mining, moon drilling, reprocessing and manufacturing. Its corporations are based in high-security space, and none of them is currently war-eligible, so the alliance is not a target for high-sec war declarations.</p>
            <p>Vivian Martin, CEO of Martin Galactic, founded the alliance on 4 January 2026. Saikanen House <span className="tk">[SKNH]</span> holds the executor role.</p>
          </div>
          <table>
            <caption className="sr">Alliance facts</caption><tbody>
            <tr><th scope="row" className="lab">Name</th><td>Inner Circle Excavations</td></tr>
            <tr><th scope="row" className="lab">Ticker</th><td><span className="tk">&lt;ICX&gt;</span></td></tr>
            <tr><th scope="row" className="lab">Alliance ID</th><td><span className="d">99014689</span></td></tr>
            <tr><th scope="row" className="lab">Founded</th><td>4 January 2026</td></tr>
            <tr><th scope="row" className="lab">Executor</th><td>Saikanen House <span className="tk">[SKNH]</span></td></tr>
            <tr><th scope="row" className="lab">Links</th><td><span className="ext"><a href="https://evemaps.dotlan.net/alliance/Inner_Circle_Excavations" target="_blank" rel="noopener">DOTLAN</a><a href="https://evewho.com/alliance/99014689" target="_blank" rel="noopener">EveWho</a></span></td></tr>
          </tbody></table>
        </div>
    
        <h3 className="sub">Where members fly</h3>
        <div className="bar" role="img" aria-label="Of 103 members: Martin Galactic 58, Far Signal Industries 42, three single-member corporations 3">
          <div style={{ width: "56.31%", background: "var(--blue)" }}></div><div style={{ width: "40.78%", background: "var(--blue2)" }}></div><div style={{ width: "2.91%", background: "var(--rest)" }}></div>
        </div>
        <ul className="key">
          <li><i style={{ background: "var(--blue)" }}></i>Martin Galactic <span className="tk">[MTGL]</span> <span className="d">58 · 56.3%</span></li>
          <li><i style={{ background: "var(--blue2)" }}></i>Far Signal Industries <span className="tk">[FRSGN]</span> <span className="d">42 · 40.8%</span></li>
          <li><i style={{ background: "var(--rest)" }}></i>Single-member corporations <span className="d">3 · 2.9%</span></li>
        </ul>
      </section>
    
      <section className="sec wrap" id="corporations" aria-labelledby="corps-h">
        <div className="sec-hd">
          <p className="lab">Member corporations</p>
          <h2 id="corps-h">Two corporations are recruiting</h2>
          <p className="intro">Both run mining fleets and moon drills with discounted T2 reprocessing. Pick the one whose home, tax and style suit you.</p>
        </div>
    
        <div className="cards">
          <article className="card" aria-labelledby="mtgl-h">
            <div className="card-hd">
              <h3 id="mtgl-h">Martin Galactic</h3><span className="tk">[MTGL]</span>
            </div>
            <p className="tag">Founding corporation · Largest in ICX</p>
            <p>A peaceful, multirole outfit that does not take part in formal warfare, covering mining, industry, hauling and security. Members get a private Raitaru headquarters in 0.9 security space with no structure tax, corp-run moon drills and discounted T2 reprocessing. Outside investors can buy secondary shares through its holding company, Martin Galactic Holdings <span className="tk">[MTGX]</span>.</p>
            <table>
              <caption className="sr">Martin Galactic facts</caption><tbody>
              <tr><th scope="row" className="lab">Members</th><td><span className="d">58</span></td></tr>
              <tr><th scope="row" className="lab">CEO</th><td>Vivian Martin</td></tr>
              <tr><th scope="row" className="lab">Home system</th><td>Saikanen</td></tr>
              <tr><th scope="row" className="lab">Tax</th><td><span className="d">1% ISK · 0% LP</span></td></tr>
              <tr><th scope="row" className="lab">Founded</th><td>28 February 2022</td></tr>
              <tr><th scope="row" className="lab">In ICX since</th><td>4 January 2026</td></tr>
              <tr><th scope="row" className="lab">Corp ID</th><td><span className="d">98707627</span></td></tr>
              <tr><th scope="row" className="lab">Links</th><td><span className="ext"><a href="https://evemaps.dotlan.net/corp/Martin_Galactic" target="_blank" rel="noopener">DOTLAN</a><a href="https://evewho.com/corporation/98707627" target="_blank" rel="noopener">EveWho</a></span></td></tr>
            </tbody></table>
          </article>
    
          <article className="card" aria-labelledby="frsgn-h">
            <div className="card-hd">
              <h3 id="frsgn-h">Far Signal Industries</h3><span className="tk">[FRSGN]</span>
            </div>
            <p className="tag">“From Matter to Meaning.” · Newest member</p>
            <p>A full industrial chain from extraction to finished goods. No corporation tax, moon mining with discounted T2 reprocessing, an ore buyback at 90% of Jita sell, organised fleets with Orca boosts and compression, free starter mining ships, and replacement for ships lost to high-sec ganks. Members who contribute to selected industrial projects share in the profits.</p>
            <table>
              <caption className="sr">Far Signal Industries facts</caption><tbody>
              <tr><th scope="row" className="lab">Members</th><td><span className="d">42</span></td></tr>
              <tr><th scope="row" className="lab">CEO</th><td>Gael Oldoak</td></tr>
              <tr><th scope="row" className="lab">Home system</th><td>Usi</td></tr>
              <tr><th scope="row" className="lab">Tax</th><td><span className="d">0% ISK · 0% LP</span></td></tr>
              <tr><th scope="row" className="lab">Founded</th><td>1 November 2026</td></tr>
              <tr><th scope="row" className="lab">In ICX since</th><td>29 November 2026</td></tr>
              <tr><th scope="row" className="lab">Corp ID</th><td><span className="d">98847947</span></td></tr>
              <tr><th scope="row" className="lab">Links</th><td><span className="ext"><a href="https://evemaps.dotlan.net/corp/Far_Signal_Industries" target="_blank" rel="noopener">DOTLAN</a><a href="https://evewho.com/corporation/98847947" target="_blank" rel="noopener">EveWho</a></span></td></tr>
            </tbody></table>
          </article>
        </div>
    
        <div className="also">
          <p className="lab">Also in the alliance</p>
          <ul>
            <li>Saikanen House <span className="tk">[SKNH]</span> <span className="m">Executor corporation</span> <span className="ext"><a href="https://evemaps.dotlan.net/corp/Saikanen_House" target="_blank" rel="noopener">DOTLAN</a><a href="https://evewho.com/corporation/98834375" target="_blank" rel="noopener">EveWho</a></span></li>
            <li>Martin Galactic Holdings <span className="tk">[MTGX]</span> <span className="m">Holding company of Martin Galactic</span> <span className="ext"><a href="https://evemaps.dotlan.net/corp/Martin_Galactic_Holdings" target="_blank" rel="noopener">DOTLAN</a><a href="https://evewho.com/corporation/98829176" target="_blank" rel="noopener">EveWho</a></span></li>
            <li>Ibuprofen Junkies <span className="tk">[TYNOL]</span> <span className="ext"><a href="https://evemaps.dotlan.net/corp/Ibuprofen_Junkies" target="_blank" rel="noopener">DOTLAN</a><a href="https://evewho.com/corporation/98832444" target="_blank" rel="noopener">EveWho</a></span></li>
          </ul>
        </div>
      </section>
    
      <section className="sec wrap" id="join" aria-labelledby="join-h">
        <div className="sec-hd">
          <p className="lab">Join</p>
          <h2 id="join-h">How to join</h2>
          <p className="intro">You join ICX by joining one of its corporations. Reach out to the one you want to fly with.</p>
        </div>
    
        <div className="cards">
          <div className="join">
            <div className="card-hd"><h3>Martin Galactic</h3><span className="tk">[MTGL]</span></div>
            <ol className="steps">
              <li>Apply to the corporation in game.</li>
              <li>Send an EVE mail to one of the contacts below. Directors aren&apos;t notified of applications while they are offline.</li>
              <li>Have a working Discord account ready. A microphone is optional.</li>
            </ol>
            <ul className="ppl">
              <li><b>Vivian Martin</b><span>Director-General · diplomacy and sovereign policy</span></li>
              <li><b>Captaiin Vaughn</b><span>Director · mining fleet commander</span></li>
              <li><b>AdmiralSpock</b><span>Director · moon drilling operations</span></li>
            </ul>
            <dl className="ch">
              <div><dt className="lab">In-game channel</dt><dd>MTGL Espresso Bar</dd></div>
              <div><dt className="lab">Discord</dt><dd><a href="https://discord.gg/8ZdWV7FxRh" rel="noopener">discord.gg/8ZdWV7FxRh</a></dd></div>
            </dl>
          </div>
    
          <div className="join">
            <div className="card-hd"><h3>Far Signal Industries</h3><span className="tk">[FRSGN]</span></div>
            <ol className="steps">
              <li>Apply to the corporation in game.</li>
              <li>Reach out to us on Discord or by EVE mail to the CEO or Pyrrhos Argyros. Directors aren&apos;t notified of applications while they&apos;re offline, so contacting us is what gets your application seen.</li>
              <li>Once we&apos;ve talked, we&apos;ll accept your application and welcome you in.</li>
            </ol>
            <p className="join-note">We prioritize Discord: that&apos;s where fleet operations are planned and called, so joining it is the best way to stay in the loop.</p>
            <ul className="ppl">
              <li><b>Gael Oldoak</b><span>CEO · industry and production</span></li>
              <li><b>Pyrrhos Argyros</b><span>Director · recruitment and new members</span></li>
              <li><b>ACNeto</b><span>Director · moon mining operations</span></li>
              <li><b>Aveid</b><span>Director · mining fleet commander</span></li>
            </ul>
            <dl className="ch">
              <div><dt className="lab">In-game channel</dt><dd>Far Signal Union Lobby</dd></div>
              <div><dt className="lab">Discord</dt><dd><a href="https://discord.gg/rgpVHNJxG" rel="noopener">discord.gg/rgpVHNJxG</a></dd></div>
            </dl>
          </div>
        </div>
    
        <p className="note">Details as of 1 January 2027, from EVE Online&apos;s public data (ESI) and each corporation&apos;s in-game bio. Membership and contacts change, so check the corporation&apos;s info window in game before you reach out.</p>
      </section>
    </main>
  );
}
