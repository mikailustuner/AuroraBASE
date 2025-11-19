# AuroraStack Architecture

## High-Level

- **Control Plane:** `aurora-core` manages tenants, provisioning, secrets, automation.
- **Project Mesh:** Each project is placed in its own Kubernetes namespace with nova-api, ion-graphql, sentinel-auth, atlas-storage, flux-realtime, pulse-events.
- **Shared Subsystems:** PostgreSQL operator for dedicated DBs, MinIO operator for buckets, Redis/Kafka/NATS for messaging, Traefik for ingress, Vault for secrets, Linkerd optional for mesh security.

## Provisioning Flow

1. `POST /projects` → control plane records project (Prisma) with status `provisioning`.
2. Tenancy service claims namespace (`aurora-<slug>`), Traefik labels, RBAC.
3. Database provider creates `aurora_<slug>` DB + role, stores creds in Vault + cluster secret.
4. Storage provider creates MinIO bucket `aurora-<slug>` and attaches least privilege policy.
5. Helm provider deploys `aurora-mesh` chart with project-specific values (endpoints, DB creds, bucket name) using `helm upgrade --install`.
6. Keys service seeds anon/service keys + JWT secret; config generator exposes `aurora.config.json`.
7. Project status transitions to `ready` or `error` if provisioning fails.

## Networking

- Traefik handles TLS termination with cert-manager issuers.
- Project traffic: `https://{slug}.apps.domain` routed to Linkerd/namespace.
- Control plane / console: `core.domain`, `console.domain`.

## Observability

- OpenTelemetry instrumentation (todo) sends traces/metrics/logs to Prometheus, Tempo, Loki.
- Health endpoints exposed at `/health` on aurora-core.

## Security

- Vault secrets engine stores service-role keys and DB passwords.
- Short-lived JWT issuance via `AuthService`.
- RBAC per namespace via Kubernetes service accounts.
- API keys hashed before persistence (future work).