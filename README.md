# Benefits Navigator (Germany) — MCP server

A remote [MCP](https://modelcontextprotocol.io) server that helps people in Germany find **federal social benefits they may be entitled to**: Kindergeld, Kinderzuschlag, Wohngeld, Grundsicherungsgeld (formerly Bürgergeld), Arbeitslosengeld, BAföG, Elterngeld, Unterhaltsvorschuss and more. Every answer points to the official page, the official calculator and the office where you apply.

Many eligible households never claim support simply because they don't know it exists. This server lets any AI assistant screen a situation in plain language.

## Use it

Add the server URL as a custom connector in Claude (Settings → Connectors), or in any MCP client that supports remote servers:

```
https://<your-worker>.workers.dev/mcp
```

Then ask something like: *"I'm a single mum, my son is 4, I work part-time and rent. What support could I get?"*

## Tools

| Tool | What it does |
|---|---|
| `find_benefits` | Screens a household profile (all fields optional) and returns `likely` / `possible` matches |
| `list_benefits` | Lists every covered benefit |
| `get_benefit` | Details, official link and calculator for one benefit |

## Design choices

- **No euro amounts.** Rates change every year, and sometimes whole benefits get replaced (Bürgergeld became Grundsicherungsgeld on 2026-07-01). The server links to official pages and calculators, which are always current.
- **No personal data.** The server is stateless: it stores and logs nothing and never asks for names or IDs.
- **Screening, not advice.** Results say "may be eligible". The final decision is always the office's.

## Run locally

Requires Node 22.18+.

```sh
npm install
npm run check   # eligibility self-check
npm run dev     # http://localhost:8787/mcp
npx @modelcontextprotocol/inspector   # optional: try the tools in a UI
```

## Deploy

```sh
npx wrangler login
npm run deploy
```

## Contributing

Rules live in [`src/benefits.ts`](src/benefits.ts), one entry per benefit. Corrections from social counsellors are especially welcome. Please cite the official source in your PR and update `LAST_VERIFIED`.

## Disclaimer

This is not legal advice. Always confirm with the responsible office. Free counselling is available from Sozialberatung services (Caritas, Diakonie, VdK, Verbraucherzentrale).

## License

MIT
