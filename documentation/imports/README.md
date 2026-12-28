# How data updates work

**Data through** is the latest period in a feed. **Last sync** is the last successful check. If the source has no new records, only the second date advances.

> [All guides](../../README.md) · [Architecture](../getting-started/architecture.md) · **Imports** · [Map sources](../search/sources.md)

## Three independent feeds

The [worker](../../server/worker.ts) runs migrations at startup and checks which feeds are due. An empty database loads immediately. The daily cut-off is **04:00 Singapore time**. Restarting after a missed check catches up outstanding feeds.

| Feed | Used for | Minimum expected rows |
| --- | --- | ---: |
| [Registered sales](https://data.gov.sg/datasets/d_8b84c4ee58e3cfc0ece0d773c8ca6abc/view) | Resale prices since January 2017 | 200,000 |
| [Official quarterly rents](https://data.gov.sg/datasets/d_23000a00c52996c55106084ed0339566/view) | Town rents, Compare and Yield / Buy | 12,000 |
| [Rental approvals](https://data.gov.sg/datasets/d_c9f57187485a850908655db0e8cfe651/view) | Block rents and rental records since 2021 | 150,000 |

```mermaid
flowchart TD
    A["Acquire sync lock"] --> B{"Source timestamp"}
    B -->|Unchanged| C["Update last sync only"]
    B -->|"New or first load"| D["Download CSV into a temporary table"]
    D --> E{"Checks pass?"}
    E -->|Yes| F["Commit rows and metadata together"]
    E -->|No| G["Keep previous data"]
    B -->|Older| G
```

1. **Check the source.** [The importer](../../server/sync.ts) uses a PostgreSQL session lock to prevent overlapping imports. [The source client](../../server/source.ts) reads [dataset metadata](https://guide.data.gov.sg/developer-guide/dataset-apis/get-dataset-metadata) and checks the reported row count before requesting a [CSV](https://guide.data.gov.sg/developer-guide/dataset-apis/download-dataset).
2. **Validate the download.** PostgreSQL checks headers, column order, types and constraints. The staged count must equal the reported count. The latest period cannot move backwards and the source version must stay unchanged during download.
3. **Publish one feed.** A failed import leaves that feed's previous snapshot intact. Other feeds can still update. The worker backs off between failed runs and retries.

## Check a sync

```sh
docker compose ps
docker compose logs --tail=100 worker
docker compose exec worker npm run sync
```

The last command checks **all three feeds** immediately. `Unchanged` skips the download. `Already syncing` means another import holds the lock.

| Symptom | What to check |
| --- | --- |
| Web healthy, results loading | [`/health`](../../server/web.ts) checks database connectivity. The app retries HTTP 202 while waiting for data. Look for `Published` in the worker logs. |
| Worker unhealthy | [Worker health](../../server/check.ts) requires all three snapshots with successful checks less than 26 hours old. Find the failed feed and check its source or connection. |
| New prices but a missing marker | The [location directory](../search/sources.md) updates separately. |

[Sync tests](../../server/sync.test.ts) cover repeated loads, contention and rollback.
