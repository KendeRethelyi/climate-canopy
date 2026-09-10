# Climate Canopy

Climate Canopy is a personal climate ledger that turns a rough carbon baseline into practical reduction, contribution, policy, and civic-action paths.

The current release is an educational prototype. It deliberately keeps three ideas separate:

- estimated personal emissions
- funded climate contributions
- civic and political action

Contributions are never subtracted from the footprint. Petition signatures are never assigned invented carbon savings.

## What is included

- a two-minute lifestyle estimate
- a more detailed activity-based footprint test
- category breakdowns and personalized next actions
- a device-local contribution ledger with certificate-name evidence
- a quantified Atmosfair estimate using its published EUR 30 per tonne rate
- UNEP-aligned climate trajectory context
- an interactive educational policy scenario
- country-specific policy cards for Germany, the United States, India, and Brazil
- current Greenpeace petitions and an Ecosia action path
- responsive layouts for phone and laptop screens
- WebMCP tools for footprint calculation, contributions, and civic actions

## Claim boundaries

- Footprint results are estimates, not verified inventories.
- The policy sliders are educational, not forecasts.
- Only an organisation with a published money-to-impact rate is quantified.
- A recorded certificate filename is evidence metadata, not certificate verification.
- Data stays in the current browser's local storage.

## Sources

- [German Environment Agency carbon calculator](https://uba.co2-rechner.de/en_GB/)
- [German electricity emission factor for 2025](https://www.umweltbundesamt.de/themen/co2-emissionen-pro-kilowattstunde-strom-2025-nur)
- [UK Government greenhouse gas conversion factors](https://www.gov.uk/government/collections/government-conversion-factors-for-company-reporting)
- [UNEP Emissions Gap Report 2025](https://www.unep.org/resources/emissions-gap-report-2025)
- [Atmosfair calculation notes](https://www.atmosfair.de/en/faqs/on_co2_calculation/)
- [En-ROADS climate simulator](https://en-roads.climateinteractive.org/)

## Run locally

Requirements: Node.js 22.13 or newer and pnpm 11.19.

```powershell
pnpm install
pnpm dev
```

Then open `http://localhost:5173`.

Quality checks:

```powershell
pnpm run lint
pnpm exec tsc --noEmit
pnpm run build
```

## Open-source status

The codebase is prepared for a public repository, but a license has not been selected yet. Choose and add the intended license before describing the repository as open source.
