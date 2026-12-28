# HDB Resale Explorer

Explore Singapore's registered HDB resale prices since January 2017, check monthly rents and compare towns. All amounts are in Singapore dollars. The figures describe past transactions and published rents. The explorer does not list available flats or value a property.

**[Set up locally](documentation/getting-started/setup.md)** · **[Host with Docker](documentation/getting-started/hosting.md)** · **[How it works](documentation/getting-started/architecture.md)** · **[Follow one block offline](#offline-walkthrough)**

## Feature guides

- **Resale** — Why does the median stay the same when I lower my budget?\
  [Follow three sales](documentation/resale/README.md) · [Dates, PSF and lease](documentation/resale/README.md#which-sales-count) · [Read a town result](documentation/resale/README.md#open-a-town)

- **Search and nearby blocks** — Which blocks are within 1 km of an MRT station?\
  [Find a place](documentation/search/README.md) · [Use layers and distance](documentation/search/README.md#nearby-blocks) · [Map sources](documentation/search/sources.md)

- **Block history** — Why do I see more sales when I open a marker?\
  [From town to block](documentation/blocks/README.md) · [Which filters carry over](documentation/blocks/README.md#open-a-block)

- **Rent** — Why can the block and town show different monthly rents?\
  [Trace the two sources](documentation/rent/README.md) · [Read gaps in the history](documentation/rent/README.md#missing-quarters)

- **Compare** — How do three towns compare over the same quarters?\
  [Read the chart](documentation/compare/README.md) · [Find the last shared quarter](documentation/compare/README.md#where-the-chart-ends)

- **Yield / Buy** — What goes into the monthly payment and five-year costs?\
  [Starting values](documentation/calculator/README.md) · [Worked example](documentation/calculator/README.md#five-year-example)

- **Install and use offline** — What can I reopen without a connection?\
  [Install and choose a theme](documentation/app/README.md) · [Saved results and updates](documentation/app/README.md#saved-results)

## Data updates

1. [How the daily import works](documentation/imports/README.md)
2. [Check freshness or retry a feed](documentation/imports/README.md#check-a-sync)
3. [Back up and test a restore](documentation/getting-started/hosting.md#backups)

## Developer resources

[Trace a request](documentation/getting-started/architecture.md#follow-a-request) · [Build and test](documentation/getting-started/setup.md#verification) · [Release workflow](.github/workflows/release.yml) · [Design](DESIGN.md)

### Offline walkthrough

Open [documentation/index.html](documentation/index.html) in a browser from your checkout. Follow the sample records for **46 Seng Poh Road** from a budget search to a rental yield, without running the app or connecting to a database.
