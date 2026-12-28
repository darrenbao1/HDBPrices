# How block history works

A marker summarises the current selection. Opening it asks for the records at that postcode across **all dates and flat types**.

> [All guides](../../README.md) · [Search](../search/README.md) · **Blocks** · [Rent](../rent/README.md)

## From town to block

```mermaid
flowchart TD
    A["Town map"] -->|"Zoom to level 15 or use Block map"| B["Request block medians"]
    C["Choose a search radius"] --> B
    B --> D["Select a price label or dot"]
    E["Select postcode 161046 in search"] --> F["GET /api/block/161046"]
    D --> F
    F --> G["Resale history"]
    F --> H["Rental records"]
```

[Leaflet](../../src/Map.tsx) positions towns at [approximate centres](../../src/towns.ts). A line connects a displaced price label to its town. At street level [drawBlocks](../../src/Blocks.tsx) turns overlapping block labels into clickable dots. Zoom further in to separate them.

[The API](../../server/web.ts) matches each transaction to the [block directory](../search/sources.md) by block number **and** street name. A missing match can leave a sale in town totals without a corresponding marker.

## Open a block

| View | What it includes |
| --- | --- |
| Resale marker | The selected dates, type, PSF and lease. Budget changes the match count and fading. |
| Resale history | Every recorded sale at the postcode that passes the [PSF and lease checks](../../src/metrics.ts). Budget, dates and type drop away. |
| Rent marker | The median of approvals for the chosen flat type and quarter. |
| Rental records | All approvals for the postcode. The separate **Official town median** follows the Rent type and quarter. |

**Verification.** Search for **161046**, choose **46 Seng Poh Rd** and switch between **Resale history** and **Rental records**. In the [API test](../../server/api.test.ts), a $500k budget leaves one matching sale on the marker and all three sales in history.
