# HDB Resale Explorer

Explore registered [HDB resale transactions](https://data.gov.sg/datasets/d_8b84c4ee58e3cfc0ece0d773c8ca6abc/view) from January 2017. Prices are SGD. This is a historical sales explorer, not a valuation or listings service. [OneMap](https://www.onemap.gov.sg/) provides the basemap. Markers use approximate town centres in `src/towns.ts`.

## Compare rents

Select **Rent** for HDB’s [Median Rent by Town and Flat Type](https://data.gov.sg/datasets/d_23000a00c52996c55106084ed0339566/view). The default is the latest published quarter and four-room flats. Prices are monthly whole-flat rents in SGD. The range shows the lowest and highest published town medians. Select a town for the flat-type breakdown and previous quarters. The CSV has no individual tenancies or transaction counts. Missing values, `na`, `-` and conflicting duplicates are excluded from the range. The source has conflicting rows in Q1 2020 and no Q4 2019. The app preserves those gaps.

## Find a place

Type a name in the map search field, then pick a suggestion or press Enter. Use the arrow keys to choose between the neighbourhood, MRT station and market for Tiong Bahru. Clear the search or use **Fit all towns** to return to the island overview. Searching keeps the resale filters and returns the sidebar to all towns. It does not calculate prices for a radius around the pin.

The bundled place directory works without an API key or external search requests. It covers named areas, stations, hawker centres and selected landmarks. It isn't a full address or postcode lookup. Approximate targets come from the town list, [URA subzones](https://data.gov.sg/datasets/d_8594ae9ff96d0c708bc2af633048edfb/view), [planning areas](https://data.gov.sg/datasets/d_2cc750190544007400b2cfd5d7f53209/view), [LTA station exits](https://data.gov.sg/datasets/d_b39d3a0871985372d7e1637193335da5/view) and [NEA hawker centres](https://data.gov.sg/datasets/d_4a086da0a5553be1d89383cd90d07ecd/view). To refresh this separate directory, run `node scripts/places.mjs` with Node 24, review `src/places.json` and rebuild.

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

Each feed has its own [metadata timestamp](https://guide.data.gov.sg/developer-guide/dataset-apis/get-dataset-metadata) and [CSV download](https://guide.data.gov.sg/developer-guide/dataset-apis/download-dataset). An unchanged check advances its last successful sync. A session advisory lock prevents overlap. PostgreSQL checks headers, fields and types during COPY. The importer compares counts with data.gov.sg datastore_search, requires at least 200,000 resale or 12,000 rent rows, and rechecks the source version before committing. Errors retain the previous snapshot. The worker backs off on failure and becomes unhealthy after 26 hours without success for either feed.

Express serves the built React/Leaflet client and reads PostgreSQL. The default is four-room flats over 12 months ending with the latest registered month, which may be incomplete. The inclusive budget affects counts and recent sales only. Fewer than 10 sales triggers a warning. Detail shows up to 30 sales, ordered by registration month and then address, since no registration day is published.

## Tests

Run `docker compose exec worker npm test` against the running database. The test uses a disposable schema and exercises initial load, unchanged and changed feeds, concurrent access, rejected CSVs and rollback. For desktop and phone tests, install Node 24 and Chrome, then run `npm ci`, `node tests/browser.mjs` and `node tests/rent.mjs` on the host.

## Backups and hosting

Create a custom-format backup without routing binary data through a shell pipeline.

```sh
docker compose exec -T db pg_dump -U hdb -d hdb -Fc -f /tmp/hdb.dump
docker compose cp db:/tmp/hdb.dump ./hdb.dump
```

Rotate dated copies off-host. To test a restore, create an empty database with `docker compose exec db createdb -U hdb restore_test` and run `docker compose exec db pg_restore -U hdb -d restore_test --exit-on-error /tmp/hdb.dump`. Copy an archived dump back into the container first if needed.

On a single server with Docker, set a strong unique `POSTGRES_PASSWORD` in a private `.env` **before first startup**. Changing it later also requires changing the existing database role password. Run `docker compose up --build -d`. Point DNS at the server, allow inbound HTTP/HTTPS and restricted administrative access, and run Caddy on the host with this Caddyfile, replacing the domain.

```caddyfile
explorer.example.com {
    reverse_proxy 127.0.0.1:3000
}
```

Verify HTTPS and the map, schedule backups, monitor disk usage, container health and sync logs, and set appropriate request limits at the proxy. The worker needs outbound HTTPS to data.gov.sg and its signed download host. Browsers request tiles directly from OneMap. Keep the attribution and review [OneMap usage terms](https://www.onemap.gov.sg/docs/maps/index.html) and the [Singapore Open Data Licence](https://data.gov.sg/open-data-licence) before publishing.

