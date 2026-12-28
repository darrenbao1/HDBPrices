# HDB Resale Explorer

I built HDB Resale Explorer to see what flats sold for near Singapore’s MRT stations, down to the individual block. It’s a self-hosted web app for exploring resale prices, comparing rents and estimating the cost of buying a flat. You can install it on your phone.

[Run it locally](documentation/getting-started/setup.md) · [Feature guides](documentation/README.md) · [GitHub Actions workflow](.github/workflows/release.yml)

| Explore resale prices across Singapore | Compare five years of quarterly prices |
| --- | --- |
| <img src="assets/readme/resale-map-mobile.png" width="280" alt="Mobile map of four-room resale medians across 26 HDB towns, with the islandwide median and transaction count"> | <img src="assets/readme/compare-towns-mobile.png" width="280" alt="Quarterly resale prices for Queenstown, Bukit Merah and Toa Payoh, with a slider to inspect sale prices, rents and yields"> |

*Screenshots from the local app using [HDB data](documentation/imports/README.md) and [OneMap](https://www.onemap.gov.sg/). Prices are in Singapore dollars.*

## What you can do

- Explore registered sales since January 2017 by flat type, date, price per square foot and remaining lease.
- Search for a block or postcode to see its resale history and rental approvals alongside the town’s published rent.
- Compare three towns over time, then adjust the purchase price, rent and loan terms to see gross yield, monthly payments and five-year costs.

### What sold near Tampines MRT for $700,000 or less?

![Dark mode desktop map showing four-room flats within 500 metres of Tampines MRT and a list of nearby blocks sorted by distance](assets/readme/tampines-mrt.png)

I searched for four-room flats within **500 m of Tampines MRT**. Over the 24 months shown, **62 of 83 sales** fell within budget across **23 blocks**. The map measures straight-line distance from the station to each block.

Block 508 is the closest match. Just one of its four sales qualified, yet the marker shows **$750,000**. I kept all four sales in the median so you can see how your budget compares with typical prices in the same block.

## How I ship it

I built the map with React, TypeScript and Leaflet. Express serves the app and queries PostgreSQL. A [background worker](documentation/imports/README.md) checks data.gov.sg daily and validates each download before replacing the previous data. If an import fails, the map keeps working with the last successful snapshot.

```text
GitHub Actions → Tests and build → GitHub Container Registry → Docker Compose
```

The [release workflow](.github/workflows/release.yml) runs PostgreSQL and browser tests, publishes a versioned image for amd64 and arm64, then pulls it back on amd64 for a final test before promoting it to `latest`.

## Run it locally

With Docker and Compose v2 running, start the app from the repository root.

```sh
docker compose up --build -d
```

Open [localhost:3000](http://localhost:3000) and allow a few minutes for the first import. No API key is required. Run `docker compose exec worker npm test` for the unit and database tests.

[Browser tests](documentation/getting-started/setup.md#verification) · [Host with Docker](documentation/getting-started/hosting.md) · [Architecture](documentation/getting-started/architecture.md)
