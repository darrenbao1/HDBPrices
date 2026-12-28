# How the explorer fits together

The browser reads a local copy of HDB data through Express. A separate worker updates that copy. Moving the map or changing a filter does not start a data.gov.sg download.

> [All guides](../../README.md) · [Setup](setup.md) · **Architecture** · [Hosting](hosting.md)

```mermaid
flowchart TD
    A["data.gov.sg · three HDB feeds"] --> B["Worker · check and import"]
    C["Block directory · first load"] --> B
    B --> D[("PostgreSQL 17")]
    D -->|"Read queries"| E["Express · /api"]
    E -->|"JSON"| F["React and Leaflet"]
    G["Bundled places and amenities"] --> F
    H["OneMap · map tiles"] --> F
```

[Compose](../../compose.yaml) runs three services. **worker** maintains the data, **db** persists it in `pgdata` and **web** serves both the production build and the read-only API. Only the web port is exposed to the host.

## Follow a request

1. Search for **161046**. [PlaceSearch](../../src/PlaceSearch.tsx) asks `/api/address?q=161046` for the matching block and its coordinates.
2. Select **46 Seng Poh Rd**. [App](../../src/main.tsx) opens Explore with that address. [Map](../../src/Map.tsx) zooms to the block.
3. Two requests serve different purposes. The map requests filtered medians with `scope=blocks`. [BlockPanel](../../src/Blocks.tsx) asks `/api/block/161046` for all sales and approvals at the postcode.

| Question | Browser | Server |
| --- | --- | --- |
| How much did flats sell for? | [Resale](../resale/README.md) | [`/api/results`](../../server/web.ts) |
| What did tenants pay? | [Rent](../rent/README.md) | [`/api/rents`](../../server/web.ts) |
| Which blocks are nearby? | [Search and distance](../search/README.md) | [Address lookup and block medians](../../server/web.ts) |
| How do towns compare? | [Compare](../compare/README.md) | [`/api/compare`](../../server/comparison.ts) |
| What would I pay? | [Yield / Buy](../calculator/README.md) | Comparison and optional block history. [Editable calculations](../../src/finance.ts) run in the browser. |

If the map background is missing but prices load, check the browser's OneMap requests. If results are still importing, check the [worker](../imports/README.md#check-a-sync).
