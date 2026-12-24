# HDB Resale Explorer

Explore registered [HDB resale transactions](https://data.gov.sg/datasets/d_8b84c4ee58e3cfc0ece0d773c8ca6abc/view) from January 2017. Prices are SGD. This is a historical sales explorer, not a valuation or listings service. [OneMap](https://www.onemap.gov.sg/) provides the basemap. Markers use approximate town centres in `src/towns.ts`.

## Host at home with two files

Install Docker with Compose v2. Save [deploy/compose.yaml](deploy/compose.yaml) as `compose.yaml` and [.env.example](.env.example) as `.env` in the same new directory. **Set POSTGRES_PASSWORD** to a long random value before first start. The API key is optional. Keep the password and the folder name stable so Compose reuses the same database.

For a private package, run `docker login ghcr.io -u darrenbao1` and paste a [classic GitHub token with read:packages](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry#authenticating-to-the-container-registry) at the password prompt. Keep that token out of the env file. Then run these commands from the directory containing both files.

```sh
docker compose pull
docker compose up -d
docker compose logs -f worker
```

Open [localhost:3000](http://localhost:3000) on the host. Allow a few minutes for the first imports. To upgrade, back up first and repeat the pull and up commands. To pin a release, set `IMAGE_TAG=sha-<full commit SHA>`. The hosting stack needs only those two files, outbound network access and Docker running Linux containers.

## Install and choose a theme

Open the app online once over HTTPS or on localhost. In **About** use **Install app** when offered, or use your browser's install menu. On iPhone or iPad, open the HTTPS site in Safari, choose **Share → Add to Home Screen**, enable **Open as Web App** if offered, then tap **Add**. An ordinary HTTP LAN address won’t enable the service worker. A phone needs a reachable HTTPS host.

Use **Light**, **Dark** or **System** in the desktop header or in **About** on mobile. System follows the device setting. Dark mode uses [OneMap Night](https://www.onemap.gov.sg/docs/maps/night.html). The choice persists in this browser.

The service worker saves the app and its assets. After a visit, up to 24 recent successful results, including filters and block details, can be reopened on this device when a request cannot connect. Offline results may be stale. New queries, address lookup and map tiles need a connection. The app retries on reconnect. Clear site data to remove saved results and preferences. Choose **Refresh** when an app update is ready.

## Explore

- Search for Tiong Bahru, an MRT station, an HDB block or a six-digit HDB postcode such as 161046. Toggle rail, schools, hawkers and parks. A 500 m, 1 km, 2 km or 3 km radius returns nearby blocks by straight-line distance from the selected point.
- Zoom to street level or use the building icon. Each block median respects the map filters. Select a block for its history across dates and flat types. Resale history retains any price per square foot and lease filters. Remaining lease is measured at the sale date.
- **Rent** shows monthly whole-flat [official town medians](https://data.gov.sg/datasets/d_23000a00c52996c55106084ed0339566/view) by quarter and flat type. Missing, withheld or conflicting values appear as gaps. Block markers instead aggregate [owner-declared rental approvals from 2021](https://data.gov.sg/datasets/d_c9f57187485a850908655db0e8cfe651/view) for the selected quarter. These indicative amounts can differ from official town medians.
- **Compare** charts three towns through the latest full quarter shared by sales and official rent data. **Yield / Buy** starts with quarterly medians where available. Gross yield is annualised rent divided by price. The five-year estimate separates principal from costs. Defaults of 25% down, 3% interest, 25 years and zero added costs are illustrative. Set your own costs and fees. The calculation excludes CPF effects, grants, appreciation and investment returns.

## Run locally

Install Docker with Compose v2 and start Docker. No keys or env file are needed locally.

```sh
docker compose up --build
```

Open [localhost:3000](http://localhost:3000). Add `-d` to run in the background. For a different port or a server-side data.gov.sg key, copy `.env.example` to `.env` and edit `WEB_PORT` or `DATA_GOV_SG_API_KEY`. Only the web port binds to loopback. PostgreSQL 17 stores its data in the named `pgdata` volume. Use `docker compose down` to stop and retain data. The `-v` flag deletes it.

The worker runs the idempotent migration and imports an empty database on startup. The page retries while waiting for data. Later checks run at 04:00 Singapore time with catch-up after downtime. The control below runs the same sync manually.

```sh
docker compose exec worker npm run sync
docker compose logs --tail=100 -f worker
docker compose ps
```

Each feed has its own [metadata timestamp](https://guide.data.gov.sg/developer-guide/dataset-apis/get-dataset-metadata) and [CSV download](https://guide.data.gov.sg/developer-guide/dataset-apis/download-dataset). An unchanged check advances its last successful sync. A session advisory lock prevents overlap. PostgreSQL checks headers, fields and types during COPY. The importer compares counts with data.gov.sg datastore_search, requires at least 200,000 sales, 150,000 rental approvals or 12,000 official rent rows depending on feed, and rechecks the source version before committing. Errors retain the previous snapshot. The worker backs off on failure and becomes unhealthy after 26 hours without success for any feed.

Express serves the built React/Leaflet client and reads PostgreSQL. The default is four-room flats over 12 months ending with the latest registered month, which may be incomplete. The inclusive budget affects counts and recent sales only. Fewer than 10 sales triggers a warning. Detail shows up to 30 sales, ordered by registration month and then address, since no registration day is published.

## Tests

Run `docker compose exec worker npm test` against the running database. Unit and PostgreSQL tests cover mortgage calculations, distance, filters, API queries, load, repeat, lock contention and rollback in disposable schemas. Run `npm run build` then `npm run test:pwa` with Chrome for the same installability, offline, theme and upgrade checks as CI. For live desktop and phone checks, install Node 24 and Chrome on the host, run `npm ci` and then `npm run test:browser` with the current stack running. These browser checks need OneMap access and include historical reference figures.

[GitHub Actions](.github/workflows/release.yml) runs automated unit and PostgreSQL tests, type checks, a production build and Compose validation. Successful main releases publish linux/amd64 and linux/arm64 images to GHCR. The workflow pulls the versioned image on amd64 and runs its tests and web health check before promoting it to `latest`.

## Map data

The location files are bundled separately from daily HDB updates. Locations and distances are approximate. Some buildings and schools lack a matching address. Unmatched records remain in PostgreSQL but have no marker.

- `scripts/places.mjs` uses [URA subzones](https://data.gov.sg/datasets/d_8594ae9ff96d0c708bc2af633048edfb/view), [planning areas](https://data.gov.sg/datasets/d_2cc750190544007400b2cfd5d7f53209/view), [LTA exits](https://data.gov.sg/datasets/d_b39d3a0871985372d7e1637193335da5/view) and [NEA hawkers](https://data.gov.sg/datasets/d_4a086da0a5553be1d89383cd90d07ecd/view).
- `scripts/blocks.mjs` uses [HDB building footprints](https://data.gov.sg/datasets/d_16b157c52ed637edd6ba1232e026258d/view) and residential address matches from [singapore-hdb-map](https://github.com/ayaka14732/singapore-hdb-map/blob/main/data/hdb_geocoded.csv). The migration seeds 10,753 blocks into an empty directory.
- `scripts/amenities.mjs` uses [MOE schools](https://data.gov.sg/datasets/d_688b934f82c1059ed0a6993d2a829089/view), [OneMap postal data](https://github.com/xkjyeah/singapore-postal-codes) and [NParks parks](https://data.gov.sg/datasets/d_0542d48f0991541706b58059381a6eca/view).

## Backups and hosting

Create a custom-format backup without routing binary data through a shell pipeline.

```sh
docker compose exec -T db pg_dump -U hdb -d hdb -Fc -f /tmp/hdb.dump
docker compose cp db:/tmp/hdb.dump ./hdb.dump
```

Rotate dated copies off-host. To test a restore, create an empty database with `docker compose exec db createdb -U hdb restore_test` and run `docker compose exec db pg_restore -U hdb -d restore_test --exit-on-error /tmp/hdb.dump`. Copy an archived dump back into the container first if needed.

On a single server with Docker, set a strong unique `POSTGRES_PASSWORD` in a private `.env` **before first startup**. Changing it later also requires changing the existing database role password. Start the hosting stack as above. Point DNS at the server, allow inbound HTTP/HTTPS and restricted administrative access, and run Caddy on the host with this Caddyfile, replacing the domain.

```caddyfile
explorer.example.com {
    reverse_proxy 127.0.0.1:3000
}
```

Verify HTTPS and the map, schedule backups, monitor disk usage, container health and sync logs, and set appropriate request limits at the proxy. The worker needs outbound HTTPS to data.gov.sg and its signed download host. Browsers request tiles directly from OneMap. Keep the attribution and review [OneMap usage terms](https://www.onemap.gov.sg/docs/maps/index.html) and the [Singapore Open Data Licence](https://data.gov.sg/open-data-licence) before publishing.

