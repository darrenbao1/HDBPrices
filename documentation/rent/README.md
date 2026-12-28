# How rent works

**Rent** opens on four-room flats in the latest published quarter. Each amount is one month's rent for a whole flat. Zooming from a town to a block changes the source of that figure.

> [All guides](../../README.md) · **Rent** · [Block history](../blocks/README.md) · [Compare](../compare/README.md)

## Two sources for one quarter

```mermaid
flowchart TD
    A["4-room · Q1 2025"] --> B["Official town medians"]
    A --> C["Individual rental approvals"]
    B --> D["Bukit Merah · $3,500 per month"]
    C --> E["Group by block and take the median"]
    E --> F["46 Seng Poh Rd · $3,200 per month"]
```

These figures come from the [API test](../../server/api.test.ts). The town figure can differ even when the block has only one approval.

| Where you look | Where the figure comes from |
| --- | --- |
| Town map, list and Compare | HDB's [published town median](https://data.gov.sg/datasets/d_23000a00c52996c55106084ed0339566/view) for that type and quarter. The range above the town list spans the lowest to highest available town median. |
| Block map and nearby list | [Owner-declared approvals from 2021](https://data.gov.sg/datasets/d_c9f57187485a850908655db0e8cfe651/view). [The API](../../server/web.ts) takes the median of matching approvals in the three months of the quarter. These amounts are indicative. |
| Rental records | The selected town benchmark appears above the block's individual approvals across all dates and types. |

## Missing quarters

Select a town to see all flat types for the quarter. Choose a type to see its history. [RentPanel](../../src/Rent.tsx) looks back over up to eight calendar quarters including the selected one.

- **Unavailable** means the figure is missing, withheld or non-numeric. A dash contributes nothing to the range.
- **Conflicting values** means the source gives different values for the same town, type and quarter. Identical repeats count once.
- **A short trend line** shows only the uninterrupted run after the last gap. One point alone cannot draw a line.

**Verification.** Choose four-room flats in Q1 2020. The [rent checks](../../tests/rent.mjs) flag Bukit Merah for conflicting values. Zoom to street level. There are no block approvals for that quarter because the approvals feed starts in 2021.
