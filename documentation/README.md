# HDB Resale Explorer guides

[Project overview](../README.md) · **[Set up locally](getting-started/setup.md)** · **[Host with Docker](getting-started/hosting.md)** · **[How it works](getting-started/architecture.md)** · **[Follow one block offline](#offline-walkthrough)**

## Feature guides

- **Resale** — Why does the median stay the same when I lower my budget?\
  [Follow three sales](resale/README.md) · [Dates, PSF and lease](resale/README.md#which-sales-count) · [Read a town result](resale/README.md#open-a-town)

- **Search and nearby blocks** — Which blocks are within 1 km of an MRT station?\
  [Find a place](search/README.md) · [Use layers and distance](search/README.md#nearby-blocks) · [Map sources](search/sources.md)

- **Block history** — Why do I see more sales when I open a marker?\
  [From town to block](blocks/README.md) · [Which filters carry over](blocks/README.md#open-a-block)

- **Rent** — Why can the block and town show different monthly rents?\
  [Trace the two sources](rent/README.md) · [Read gaps in the history](rent/README.md#missing-quarters)

- **Compare** — How do three towns compare over the same quarters?\
  [Read the chart](compare/README.md) · [Find the last shared quarter](compare/README.md#where-the-chart-ends)

- **Yield / Buy** — What goes into the monthly payment and five-year costs?\
  [Starting values](calculator/README.md) · [Worked example](calculator/README.md#five-year-example)

- **Install and use offline** — What can I reopen without a connection?\
  [Install and choose a theme](app/README.md) · [Saved results and updates](app/README.md#saved-results)

## Data updates

1. [How the daily import works](imports/README.md)
2. [Check freshness or retry a feed](imports/README.md#check-a-sync)
3. [Back up and test a restore](getting-started/hosting.md#backups)

## Developer resources

[Trace a request](getting-started/architecture.md#follow-a-request) · [Build and test](getting-started/setup.md#verification) · [Release workflow](../.github/workflows/release.yml) · [Design](../DESIGN.md)

### Offline walkthrough

Open [index.html](index.html) in a browser from your checkout. Follow the sample records for **46 Seng Poh Road** from a budget search to a rental yield, without running the app or connecting to a database.
