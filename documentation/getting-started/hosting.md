# Host with two files

Use Docker with Compose v2 and Linux containers. This setup pulls the published image. To build from a checkout, use [local setup](setup.md).

> [All guides](../../README.md) · [Setup](setup.md) · **Hosting** · [Monitor imports](../imports/README.md#check-a-sync)

## First start

1. Save [deploy/compose.yaml](../../deploy/compose.yaml) as `compose.yaml` and [.env.example](../../.env.example) as `.env` in the same new directory.
2. **Set POSTGRES_PASSWORD before the first start.** Use a long random password and keep `.env` private. Changing the password later also requires updating the existing database role. Keep the directory name stable so Compose reuses the same volume.
3. For a private image, run `docker login ghcr.io -u darrenbao1` as the package owner, or substitute your GitHub username with package access. Enter a [classic token with read:packages](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry#authenticating-to-the-container-registry) at the prompt. Keep it out of `.env`.

Run from that directory.

```sh
docker compose pull
docker compose up -d
docker compose logs -f worker
```

Open [localhost:3000](http://localhost:3000) on the host. Allow a few minutes for the first imports. The worker needs outbound HTTPS to data.gov.sg and its signed download host. Browsers load tiles directly from OneMap.

## HTTPS

Point DNS at the host, allow inbound HTTP and HTTPS, and restrict administrative access. With Caddy on the host and the default web port, replace the example domain in this Caddyfile.

```caddyfile
explorer.example.com {
    reverse_proxy 127.0.0.1:3000
}
```

Check HTTPS, map tiles and [installation on a phone](../app/README.md). Set appropriate proxy request limits. Monitor disk space, container health and [sync logs](../imports/README.md#check-a-sync). Keep attribution visible and review the [OneMap terms](https://www.onemap.gov.sg/docs/maps/index.html) and [Singapore Open Data Licence](https://data.gov.sg/open-data-licence) before publishing.

## Backups

Create a custom-format dump and copy it off the container. Use dated copies and rotate them off-host.

```sh
docker compose exec -T db pg_dump -U hdb -d hdb -Fc -f /tmp/hdb.dump
docker compose cp db:/tmp/hdb.dump ./hdb.dump
```

To test an archived dump, copy it back and restore into a **new empty database**. Choose another unused test name if `restore_test` already exists.

```sh
docker compose cp ./hdb.dump db:/tmp/hdb.dump
docker compose exec db createdb -U hdb restore_test
docker compose exec db pg_restore -U hdb -d restore_test --exit-on-error /tmp/hdb.dump
docker compose exec db psql -U hdb -d restore_test -c "SELECT latest, total FROM snapshot"
```

## Upgrades

Back up first. Use `IMAGE_TAG=latest` or pin `IMAGE_TAG=sha-<full commit SHA>` in `.env`. Repeat the pull and up commands, then check `docker compose ps` and the worker logs.

The [release workflow](../../.github/workflows/release.yml) publishes a versioned image for Linux amd64 and arm64 after checks on `main`. It pulls that image on amd64, runs the tests and checks `/health` before promoting it to `latest`.
