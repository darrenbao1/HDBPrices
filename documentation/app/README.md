# Install, appearance and offline results

Open the app online once over HTTPS or on localhost. A phone needs a reachable HTTPS address. An ordinary HTTP address on the local network leaves the service worker disabled.

> [All guides](../../README.md) · **Install and offline use** · [Host over HTTPS](../getting-started/hosting.md#https) · [Browser checks](../../tests/pwa.mjs)

## Install and choose a theme

- **Chrome or Edge** — Open **About → Install app** when offered, or use the browser's install menu.
- **iPhone or iPad** — In Safari choose **Share → Add to Home Screen**, enable **Open as Web App** if offered and tap **Add**.
- **Appearance** — Choose **Light**, **Dark** or **System** in the desktop header or under **About** on mobile. [Theme](../../src/Theme.tsx) remembers the choice in this browser. System follows device changes. Dark mode switches the [map](../../src/Map.tsx) to [OneMap Night](https://www.onemap.gov.sg/docs/maps/night.html).

## Saved results

The [service worker](../../scripts/service-worker.js) saves the interface and assets. [The results cache](../../src/snapshots.ts) separately keeps up to **24** successful JSON responses across resale, rent, comparisons and block history.

```mermaid
flowchart TD
    A["Request results"] --> B{"Server responds?"}
    B -->|Yes| C["Use response · save successful JSON"]
    B -->|"Connection fails"| D{"Exact request saved?"}
    D -->|Yes| E["Show saved results · may be stale"]
    D -->|No| F["Show a message or retry option"]
```

A town, its block map and a block's history are separate requests. Opening one does not save the others. A loading response or a server error does not trigger a fallback. Address lookups and new map tiles need a connection. Calculator edits stay out of the cache.

## Reconnect and update

[Connection](../../src/Pwa.tsx) retries when the browser comes online and checks `/health` every five seconds while offline. **Retry** starts a refresh manually. Clear site data to remove saved results and preferences.

When **New app update ready** appears, select **Refresh** to activate the new [build](../../scripts/build-worker.mjs) and reload the page. The [daily data import](../imports/README.md) runs independently.

**Verification.** Load the default Resale view online. Go offline and reload it. Try a filter combination you have never used, then reconnect. The saved view should reopen and the new query should recover once online.
