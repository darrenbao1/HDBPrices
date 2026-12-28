# How place search works

Search for **AMK MRT** to centre the map on Ang Mo Kio MRT, or **161046** to open 46 Seng Poh Road. The suggestions come from two places.

> [All guides](../../README.md) · **Search** · [Map sources](sources.md) · [Block history](../blocks/README.md)

```mermaid
flowchart TD
    A["Type a name or postcode"] --> B["Search bundled places and amenities"]
    A -->|"2 or more characters"| C["Look up HDB addresses"]
    B --> D["Select a place"]
    C --> E["Select a block"]
    D --> F["Centre the map and offer radii"]
    E --> F
    E --> G["Open block history"]
```

1. **Match names locally.** [PlaceSearch](../../src/PlaceSearch.tsx) expands aliases like `AMK`, ignores spacing and punctuation, and ranks exact names ahead of prefixes and partial matches. Up to seven local suggestions appear first.
2. **Look up addresses.** After a 180 ms pause, [`/api/address`](../../server/web.ts) checks postcode prefixes and text within a block number and street name. It returns up to six matches, with an exact postcode first among addresses.
3. **Choose a result.** Use the arrow keys and Enter, or select a pin from [Map layers](../../src/Layers.tsx). Switch on **MRT & LRT**, **Schools**, **Hawkers** or **Parks** to see those places on the map.

## Nearby blocks

Choose **500 m**, **1 km**, **2 km** or **3 km** around the selected point. The [map](../../src/Map.tsx) asks for block results using the current Resale or Rent filters. The browser then applies the radius.

```mermaid
flowchart TD
    A["Measure from the pin to each block"] --> B{"Within radius?"}
    B -->|No| X["Skip block"]
    B -->|Yes| C{"Any matches?"}
    C -->|Yes| D["Nearest first"]
    C -->|No| E["Count sales in total only"]
```

[Distance](../../src/metrics.ts) is the straight-line distance to an approximate block centre. A walking route can be longer. The [nearby list](../../src/Nearby.tsx) includes the boundary and omits blocks with no matches. With a budget, the total still counts all otherwise qualifying sales inside the circle.

**Verification.** Search for Tiong Bahru MRT, choose **1 km** and open the nearest block. Use **Nearby blocks** to return to the same list. Select the active radius again to clear it.
