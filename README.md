# highsec

Tools for EVE Online players, by Inner Circle Excavations `<ICX>`.

- **LinkTools** (`/linktools`): write mails, bios and MOTDs with in-game links, colours and sizes. It also reads text copied from EVE and turns zKillboard, EveWho, DOTLAN and EVE Ref addresses into EVE links.
- **TextArts** (`/textarts`): frames, patterns and faces for ship names, all within 32 characters.
- **HaulingFees** (`/haulingfees`): the reward for an ICX courier contract between Jita, Saikanen and Usi. `/haulingfees#public` opens on the public rates.
- **API** (`/api`): the same tools over REST (`/api/v1/<tool>`) and MCP (`/api/mcp`). No key needed.
- **About** (`/about`): the alliance and how to join.

There are no accounts. Drafts and favourites stay in the browser's localStorage.

## Development

```sh
pnpm install
pnpm dev
pnpm test
pnpm lint
pnpm build
```

| Path | What it holds |
| --- | --- |
| `src/lib/eve` | EVE markup parser and writer, link parsing, lookups |
| `src/lib/eve/hauling.ts` | Hauling rates, lanes and the fee calculation |
| `src/lib/esi` | Public ESI calls |
| `src/lib/api/tools.ts` | API tools. REST, MCP and the docs page are all built from this list |
| `src/lib/storage.ts` | The only place that touches localStorage |
| `src/data/textarts.ts` | The TextArts library |
| `docs/esi.md` | Plan for signing in with EVE. Not built yet |

To add a TextArt, add a line to `src/data/textarts.ts`. The tests check its length and characters.

The About page has figures from EVE's API and each corporation's bio. They are dated on the page. Update them by hand.

## License

Copyright (c) 2027 Mirae Research. The code is under the [MIT License](LICENSE).

The MIT License does not cover the Inner Circle Excavations name, logo or identity, including the files in `public/brand`. Those belong to Mirae Research and follow the [ICX brand usage policy](https://github.com/team-mirae/icx#usage-policy).

EVE Online and all related names and marks are the property of Fenris Creations (formerly CCP Games). Inner Circle Excavations is a player organisation and is not affiliated with or endorsed by Fenris Creations.
