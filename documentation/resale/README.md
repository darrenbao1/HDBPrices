# How resale filters work

**Max budget** answers “How many of these sales could I afford?” The median still describes the whole group of flats you chose.

> [All guides](../../README.md) · **Resale** · [Block history](../blocks/README.md) · [Compare](../compare/README.md)

## Follow three sales

The [API test](../../server/api.test.ts) gives 46 Seng Poh Road three fictional four-room sales in March 2025. Set the budget to $500,000.

```mermaid
flowchart TD
    A["Three sales · $500k, $700k, $900k"] --> B["Sort all three prices"]
    A --> C["Keep prices up to $500k"]
    B --> D["Median · $700k"]
    C --> E["Within budget · 1 of 3"]
    C --> F["Recent sales · $500k"]
```

Raise the budget to $700,000 and **2 of 3** qualify. The middle price is still $700,000. A faded town marker means zero sales fit the budget.

## Which sales count

[Explore](../../src/main.tsx) opens on four-room flats over the latest 12 months. [The results query](../../server/web.ts) applies these filters **before** calculating medians.

| Filter | Rule |
| --- | --- |
| Flat type | Pick one type or **All types**. |
| Date range | Choose 3, 6, 12 or 24 months, all dates or two inclusive months. Presets end at the latest imported month, which may be incomplete. |
| Maximum PSF | Price per square foot must be strictly below the cap. The calculation uses `price × 0.09290304 ÷ area in m²` before rounding. |
| Remaining lease | Count whole years at registration. A sale with 70 years and 2 months left passes **70+ years**. |

The islandwide median uses individual sales. Each town has its own median. The PSF figure is the median of the individual PSF values.

## Open a town

Sort towns by price, sales count or name. The [small charts](../../src/Spark.tsx) show monthly medians for months with sales. Each town has its own scale. Use [Compare](../compare/README.md) for a shared scale.

Select a town to see up to 30 recent qualifying sales. Registration dates give the month only, so the app orders ties by street, block, storey range and price. Fewer than 10 sales in the group triggers **Small sample**.

**Verification.** In the three-sale example, clear the budget and set **70+ years**. The leases are 74, 70 and 60 years. Only $500k and $700k remain, moving the median to $600k.
