# How Yield / Buy works

**Yield / Buy** answers two different questions. How much leaves my account each month? How much of that money goes towards owning the flat?

> [All guides](../../README.md) · [Compare](../compare/README.md) · **Yield / Buy** · [Calculation tests](../../server/finance.test.ts)

## Starting values

The [calculator](../../src/Calculator.tsx) uses the latest [shared quarter](../compare/README.md#where-the-chart-ends) for the chosen type. Opening it from a block gives that block's sales first priority.

```mermaid
flowchart TD
    A{"Matching block sales?"}
    A -->|Yes| B["Block resale median"]
    A -->|No| C["Town resale median"]
    B --> D["Purchase price"]
    C --> D
    E["Official town rent"] --> F["Monthly rent"]
    D --> G["Gross yield · 12 × rent ÷ price"]
    F --> G
```

The block's individual rental approvals never supply the starting rent. Enter missing values manually. Changing the benchmark or flat type clears your edits. **Reset inputs** restores the medians, 25% down, 3% annual interest, 25 years and zero added costs.

## Five-year example

Try the figures from the [mortgage test](../../server/finance.test.ts). Enter **$800,000** to buy, **$3,500** monthly rent, **25%** down, **3.5%** interest over **20 years**, **$200** monthly owner costs and **$20,000** one-off costs.

| Result | How to read it | Rounded amount |
| --- | --- | ---: |
| Gross rental yield | $42,000 annual rent ÷ $800,000 | 5.25% |
| Monthly cash outflow | $3,480 mortgage + $200 costs | $3,680 |
| Extra to buy each month | $3,680 less $3,500 rent | $180 |
| Equity paid in | $200,000 down + $113,241 principal | $313,241 |
| Buying costs excluding equity | $95,545 interest + $12,000 owner costs + $20,000 one-off | $127,545 |
| Rent paid | 60 × $3,500 | $210,000 |

The buyer pays more each month in this example. Part of the mortgage reduces the loan balance, so the five-year cost excludes that principal and the down payment.

[The calculation](../../src/finance.ts) charges interest on the outstanding balance each month until payoff or month 60. It assumes fixed payments and constant rent. Include upkeep, taxes and fees in the cost fields. Gross yield ignores expenses and vacancies. The comparison excludes CPF effects, grants, changes in value and investment returns.
