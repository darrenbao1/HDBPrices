# Run locally

Start Docker with Compose v2 and Linux containers. From the repository root, run the [local Compose file](../../compose.yaml). The defaults work without an API key or `.env` file.

> [All guides](../../README.md) · **Setup** · [Architecture](architecture.md) · [Host the published image](hosting.md)

```sh
docker compose up --build -d
docker compose ps
docker compose logs --tail=100 -f worker
```

Open [localhost:3000](http://localhost:3000). Allow several minutes for the [first imports](../imports/README.md). The page retries while the worker loads the data. Press Ctrl+C to stop following the logs. The containers keep running.

- **Change the port** by copying [.env.example](../../.env.example) to `.env` and setting `WEB_PORT`. The web port binds to `127.0.0.1`.
- **Use a data.gov.sg key** by setting `DATA_GOV_SG_API_KEY` in `.env`. Run `docker compose up -d` to apply changes.
- **Stop** with `docker compose down`. The `pgdata` volume survives. Adding `-v` deletes the database volume.

## Verification

Check [web health](http://localhost:3000/health), then search for **161046** and open both history tabs. A healthy web service can still be waiting for [data](../imports/README.md#check-a-sync).

| What to check | Where to run it | Command |
| --- | --- | --- |
| [Calculations](../../server/finance.test.ts), [distance](../../server/metrics.test.ts), [API](../../server/api.test.ts) and [sync](../../server/sync.test.ts) | Running local stack. Database tests create disposable schemas. | `docker compose exec worker npm test` |
| Types and production assets | Host with Node 24. Install dependencies first with `npm ci`. | `npm run build` |
| [Install, themes, offline use and upgrades](../../tests/pwa.mjs) | Host with Chrome after the build. Uses test responses. | `npm run test:pwa` |
| [Resale](../../tests/browser.mjs), [rent](../../tests/rent.mjs) and [map features](../../tests/features.mjs) | Host with dependencies, Chrome, populated stack and OneMap access. Includes historical reference figures. | `npm run test:browser` |

[GitHub Actions](../../.github/workflows/release.yml) runs the first three sets of checks and validates both Compose files. See [how releases are published](hosting.md#upgrades).
