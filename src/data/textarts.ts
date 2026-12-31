/** The longest ship name EVE accepts. */
export const SHIP_NAME_MAX = 32;

export interface TextArt {
  text: string;
  /** A short description. */
  gloss: string;
}

export interface TextArtGroup {
  id: string;
  label: string;
  items: TextArt[];
}

const group = (id: string, label: string, items: [string, string][]): TextArtGroup => ({
  id,
  label,
  items: items.map(([text, gloss]) => ({ text, gloss })),
});

// Rules, enforced by textarts.test.ts: at most 32 UTF-16 units, no emoji or other
// astral characters, and no < or >, which EVE reads as markup.
export const TEXT_ARTS: TextArtGroup[] = [
  group("frames", "Frames", [
    ["▓▒░ CARGO ░▒▓", "Shaded blocks"],
    ["◢◤◢◤ HAZARD ◢◤◢◤", "Hazard stripes"],
    ["╠══ DOCKED ══╣", "Double rails"],
    ["━━━━ HAULER ━━━━", "Heavy lines"],
    ["◆◇◆ ORE ◆◇◆", "Diamonds"],
    ["☾ MOON DRILL ☽", "Crescents"],
    ["«« ORCA »»", "Chevrons"],
    ["►►► EXPRESS ►►►", "Arrows"],
    ["【 ICX MINING 】", "Lenticular brackets"],
    ["·•●• ROCKS •●•·", "Growing dots"],
    ["☆彡 LUCKY ミ☆", "Shooting stars"],
    ["▌│█║ 0.5 ║█│▌", "Barcode"],
  ]),
  group("patterns", "Patterns", [
    ["▁▂▃▅▆▇█▇▆▅▃▂▁", "Wave"],
    ["▁▂▁▃▇▂▁▂▁▃▇▂▁", "Heartbeat"],
    ["[■■■■■■■□□□] 70%", "Progress bar"],
    ["░░▒▒▓▓██▓▓▒▒░░", "Fade"],
    ["◯──◯──◯──◯", "Chain"],
    ["═══■■■■►", "Drill bit"],
    ["◢◤◢◤◢◤◢◤◢◤", "Stripes"],
    ["★☆★☆★☆★☆", "Stars"],
    ["♪ ♫ ♪ ♫ ♪", "Music"],
    ["♠ ♥ ♦ ♣", "Card suits"],
    ["┣▇▇▇═─", "Syringe"],
    ["▬▬ι═══════─", "Sword"],
  ]),
  group("faces", "Faces", [
    ["¯\\_(ツ)_/¯", "Shrug"],
    ["(・ω・)", "Neutral"],
    ["(´・ω・｀)", "Dejected"],
    ["ヽ(´ー｀)ノ", "Carefree"],
    ["( ˘ω˘ ) zzz", "Asleep at the belt"],
    ["(⌐■_■)", "Sunglasses"],
    ["ಠ_ಠ", "Disapproval"],
    ["ʕ•ᴥ•ʔ", "Bear"],
    ["(=^･ω･^=)", "Cat"],
    ["(づ｡◕‿‿◕｡)づ", "Hug"],
    ["(╯°□°)╯︵ ┻━┻", "Table flip"],
    ["┬─┬ノ( º _ ºノ)", "Table put back"],
    ["(\\/)(°,,,°)(\\/)", "Crab"],
    ["ε=ε=ε=┌(;￣▽￣)┘", "Running away"],
  ]),
];

/** Wrapped around the visitor's own text by the name builder. */
export const FRAMES: [before: string, after: string][] = [
  ["", ""],
  ["★ ", " ★"],
  ["【 ", " 】"],
  ["《 ", " 》"],
  ["『 ", " 』"],
  ["◆◇ ", " ◇◆"],
  ["▓▒░ ", " ░▒▓"],
  ["━━ ", " ━━"],
  ["╠══ ", " ══╣"],
  ["◢◤ ", " ◢◤"],
  ["«« ", " »»"],
  ["►► ", " ►►"],
  ["☾ ", " ☽"],
  ["☆彡 ", " ミ☆"],
  ["·•● ", " ●•·"],
];
