# AuroraStack Platform

AuroraStack is a fully self-hosted backend control plane for provisioning isolated backend stacks (database, APIs, auth, storage, realtime, events) per project. It replaces multi-tenant BaaS products with a private system you can operate under your own domain.

## Features

- **Control Plane (aurora-core)** – NestJS service for project lifecycle, provisioning, key management, tenancy, config generation.
- **Per-project microservice mesh** – Fastify REST (nova-api), Apollo GraphQL (ion-graphql), Sentinel auth service, Atlas S3 proxy, Flux realtime (Rust), Pulse events (Kafka bridge).
- **Provisioning** – Automatic Kubernetes namespace, Postgres database, MinIO bucket, Traefik routes, TLS certs, JWT secrets, API keys.
- **Admin Console** – React dashboard (aurora-console) for managing projects, keys, schemas, storage, users.
- **Infrastructure scripts** – K3s bootstrap, operator install, Helm charts, CLI helpers for provisioning/deletion/backups.

## Getting Started

1. **Bootstrap cluster**
   ```bash
   scripts/bootstrap-k3s.sh
   scripts/install-operators.sh
   ```
2. **Deploy core services**
   ```bash
   docker compose up -d
   ```
3. **Provision a project**
   ```bash
   scripts/provision-project.sh "My App" my-app
   scripts/generate-client-config.sh <project_id>
   ```
4. **Access console** – `https://core.<your-domain>` for the API and `http://localhost:5173` (or Traefik route) for aurora-console.

## Directory Overview

- `services/aurora-core` – Control plane backend
- `services/flux-realtime` – Rust realtime service template
- `apps/aurora-console` – React admin UI
- `infra/k8s` – Base manifests (namespaces, issuers, RBAC)
- `infra/helm/aurora-mesh` – Helm chart for project microservices
- `infra/traefik` – Static + dynamic routing configuration
- `scripts/` – Operational helpers
- `docs/` – Architecture, control plane/API, operations guides

## Docs

See `docs/ARCHITECTURE.md`, `docs/CONTROL_PLANE.md`, `docs/MICROSERVICES.md`, and `docs/OPERATIONS.md` for detailed explanations.


