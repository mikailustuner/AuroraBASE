# Operations Guide

## Prereqs

- Ubuntu 22.04 server with `helm`, `kubectl`, `docker`, `docker compose`, `jq` installed.
- DNS records for `core.<domain>`, `*.apps.<domain>`, `console.<domain>`, `monitor.<domain>`.

## Bootstrap

1. `scripts/bootstrap-k3s.sh`
2. `scripts/install-operators.sh`
3. `kubectl apply -f infra/k8s/base`
4. `helm upgrade --install traefik traefik/traefik -n traefik -f infra/k8s/base/traefik-values.yaml`
5. `helm upgrade --install aurora-core ./infra/helm/aurora-core` (chart TODO) or use `docker compose` for dev.

## Project Lifecycle

- Create: `scripts/provision-project.sh <name> <slug>`
- Config: `scripts/generate-client-config.sh <project-id>`
- Backup: `scripts/backup-project.sh <postgres-url>`
- Delete: `scripts/delete-project.sh <project-id>`

## Secrets Rotation

- Rotate JWT secret: `curl -X POST /projects/:id/rotate-jwt` (future) or call `KeysService.rotateJwtSecret` via Nest command.
- Rotate API key: `KeysService.rotate(...)` or CLI once added.

## Monitoring

- Plug Grafana/Tempo/Loki stack into Linkerd telemetry + Traefik metrics (metrics entrypoint already enabled).
- Use `kubectl logs -n aurora-<slug>` for service-specific logs.

## Disaster Recovery

- Databases: Nightly `pg_dump` via `scripts/backup-project.sh` + object storage snapshots.
- Buckets: Use MinIO replication or `mc mirror` to remote target.
- Config: `aurora.config.json` can be regenerated anytime from control plane.

## Updates

- Build new control plane/container images, update Helm chart values, run `helm upgrade` per project namespace.
- Console rebuild via `npm run build` + Docker image redeploy.