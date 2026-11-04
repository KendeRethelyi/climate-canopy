# Climate Canopy

A warm, green personal climate journal. Estimate your footprint, run practical experiments, track contributions and explore civic action with a critical eye.

[Public beta](https://climate-canopy-lab.thelivingpixel.chatgpt.site/) · [Methodology](https://climate-canopy-lab.thelivingpixel.chatgpt.site/methodology) · [Report an issue](https://github.com/LivingPixel-pixel/climate-canopy/issues)

## Why I built it

I wanted a practical place to work out what I can change, try it and keep track of what I actually did. A footprint estimate is a starting point; the useful part is turning it into an experiment I can come back to.

I set the product direction and developed the app with AI assistance: a local journal, inspectable calculations, recorded contributions and a garden that reflects completed experiments. This is an educational beta. The estimates are prototype assumptions, and a donation is never subtracted from personal emissions.

## Beta 0.2 features

- Quick lifestyle bands and a detailed activity estimate with inspectable formulas and versioned history.
- 1× and 2× contribution budgets at Atmosfair's published €30/tonne rate, separate from personal emissions.
- Measurable experiments, targets, review dates, check-ins and evidence notes. A symbolic garden grows at one and five completed experiments.
- Device-local contribution records, PDF/PNG/JPEG receipts, references, duplicate-reference protection and annual summaries.
- JSON backup, validated restore with confirmation, scoped deletion and legacy migration.
- Source-dated climate context, policy resources for four countries, multi-organiser campaigns with critical reviews and deadline warnings.
- Responsive navigation, subdued moss buttons, methodology, privacy, contact and operator pages.
- WebMCP tools for explicitly requested footprint, contribution and civic-action entries.

## Important boundaries

This is an educational early beta, not a validated inventory or certification service. Most footprint factors remain documented prototype assumptions. No numeric confidence interval has been established. The electricity factor is CO₂-only generation data, not lifecycle CO₂e. See the public methodology.

Donations are not subtracted from emissions. A funding estimate is not proof of neutralisation, atmospheric removal, retirement or additionality. Receipts and registry references are user-supplied, never automatically verified. Petition signatures and garden plants receive no carbon savings. Policy sliders express priorities, not temperature forecasts. There is no Ecosia partnership, account connection, payment processing or provider API.

## Privacy and storage

Journal records and receipts stay in IndexedDB in the current browser and origin. There are no accounts, cloud journal sync, app analytics or advertising. Hosting providers may process technical connection data; see the privacy page. Clearing browser data can erase the journal. Another device or domain has a separate journal. Backups include private receipts and notes and are not encrypted.

Limits: 200 contributions, 300 experiments, 200 snapshots, 2 MB per receipt, 20 MB encoded receipt data per journal, 32 MB backup import. Keep original documents separately. Avoid editing the same journal in multiple tabs at once.

## Run and check

Node.js 22.13+ and pnpm 11.19 required.

```sh
pnpm install
pnpm dev
```

Open http://localhost:5173.

```sh
pnpm test
pnpm lint
pnpm exec tsc --noEmit
pnpm build
```

The Next-compatible React app uses Sites/vinext and a Cloudflare Worker. The checked-in `.openai/hosting.json` identifies this deployment, not a reusable credential. Create your own Sites project and replace its identifier before deploying a fork.

## Structure and contributing

- `lib/canopy.ts`: versioned factors, calculations and schemas.
- `lib/local-store.ts`: persistence, migration and receipt handling.
- `lib/editorial.ts`: campaign review dates and policy resources.
- `components/garden.tsx`: measured experiments and symbolic garden.
- `app/methodology`: formulas, boundaries and primary sources.
- `tests`: repeatable calculation and validation checks.

See [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md) and [data review guidance](docs/data-review.md). The most valuable next contribution is an independently reviewed, consistent factor set and uncertainty model. Accounts, provider verification and live feeds are future work.

## License and art

Code is licensed under [Apache-2.0](LICENSE). Copyright 2026 Kende Daniel Rethelyi and contributors. Dependencies and linked sources retain their own terms. Brand names do not imply endorsement. The garden art was AI-generated for this project; see [asset provenance](docs/assets.md).
