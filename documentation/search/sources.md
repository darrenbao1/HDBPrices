# Where map locations come from

The [daily import](../imports/README.md) refreshes prices and rents. Search names, block coordinates and map tiles reach the browser by different routes.

> [All guides](../../README.md) · [Search and nearby blocks](README.md) · **Map sources**

```mermaid
flowchart TD
    A["Places and amenities JSON"] --> B["Search and layers"]
    C["Block CSV"] -->|"Seed an empty directory"| D[("PostgreSQL")]
    D --> E["Addresses and block markers"]
    F["OneMap"] --> G["Background tiles"]
    B --> H["Leaflet map"]
    E --> H
    G --> H
```

| Location | How it gets there |
| --- | --- |
| Town labels | [towns.ts](../../src/towns.ts) supplies approximate centres. |
| Neighbourhoods, stations and hawkers | [places.mjs](../../scripts/places.mjs) builds [places.json](../../src/places.json) using [URA subzones](https://data.gov.sg/datasets/d_8594ae9ff96d0c708bc2af633048edfb/view), [planning areas](https://data.gov.sg/datasets/d_2cc750190544007400b2cfd5d7f53209/view), [LTA exits](https://data.gov.sg/datasets/d_b39d3a0871985372d7e1637193335da5/view) and [NEA hawkers](https://data.gov.sg/datasets/d_4a086da0a5553be1d89383cd90d07ecd/view). |
| Schools and parks | [amenities.mjs](../../scripts/amenities.mjs) combines [MOE schools](https://data.gov.sg/datasets/d_688b934f82c1059ed0a6993d2a829089/view), [OneMap postal data](https://github.com/xkjyeah/singapore-postal-codes) and [NParks parks](https://data.gov.sg/datasets/d_0542d48f0991541706b58059381a6eca/view) in [amenities.json](../../src/amenities.json). Schools without a postal match are skipped. |
| HDB addresses | [blocks.mjs](../../scripts/blocks.mjs) matches [building footprints](https://data.gov.sg/datasets/d_16b157c52ed637edd6ba1232e026258d/view) with [residential addresses](https://github.com/ayaka14732/singapore-hdb-map/blob/main/data/hdb_geocoded.csv) and takes the midpoint of each footprint's bounding box. |
| Basemap | [Map](../../src/Map.tsx) requests Default or Night tiles directly from [OneMap](https://www.onemap.gov.sg/). |

**Missing block?** Check its postcode, block number and street in [blocks.csv](../../migrations/blocks.csv). [Migration](../../server/sync.ts) seeds 10,753 rows only when the block directory is empty. Replacing the CSV alone leaves a populated directory unchanged.
