# How Compare works

Choose **Compare** to put three towns on one scale. It starts with Queenstown, Bukit Merah and Toa Payoh, four-room flats and three years of quarterly results.

> [All guides](../../README.md) · [Rent](../rent/README.md) · **Compare** · [Yield / Buy](../calculator/README.md)

## Where the chart ends

The [comparison query](../../server/comparison.ts) starts in Q1 2017. It includes a quarter when the sales feed has reached its final month and the official rent feed has reached that quarter.

```mermaid
flowchart TD
    A["Latest sale month · August"] --> B["Last quarter with all three months · Q2"]
    C["Latest official rent · Q3"] --> D["Take the earlier cut-off"]
    B --> D
    D --> E["Compare through Q2"]
```

In this example September sales would bring Q3 into scope. A month can still be partially reported. The cut-off applies across towns, so an individual town can still have a gap.

## Read the chart

1. **Choose a flat type.** [Compare](../../src/Compare.tsx) requests `/api/compare?type=4-RM` for four-room flats. It has its own type and period. Explore's budget, dates, PSF and lease filters stay on the map.
2. **Choose three distinct towns.** Switch between **Resale**, **PSF** and **Rent**. The first two use medians of individual sales in each quarter. Rent uses the [official town series](../rent/README.md). Missing values break the line.
3. **Move the quarter slider.** The table follows the vertical line. It shows sale counts, flags samples of 1–9 sales and calculates yield only when both price and rent are available.

**Verification.** The [sample quarter](../../server/api.test.ts) pairs a $700,000 sale median with $3,500 monthly rent. Annualising the rent gives $42,000, or **6.00%** of the sale price. [Yield / Buy](../calculator/README.md) starts from the latest comparison quarter even if the slider points to an older one.
