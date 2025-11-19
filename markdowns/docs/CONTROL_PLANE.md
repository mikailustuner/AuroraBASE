# Control Plane (aurora-core)

## Modules

- **ProjectsModule** – CRUD, orchestration, config generation.
- **ProvisioningModule** – Interfaces with Kubernetes, Helm, Vault, MinIO, Postgres providers.
- **TenancyModule** – Namespace lifecycle.
- **KeysModule** – API key and JWT secret management.
- **StorageModule** – Bucket automation helpers.
- **UsersModule** – Admin + collaborator invites.
- **AuthModule** – JWT issuance for service-to-service use.

## Providers

| Provider | Responsibilities |
| --- | --- |
| KubernetesProvider | Ensure namespaces, configmaps, secrets. |
| HelmProvider | Deploy `aurora-mesh` chart with values. |
| VaultProvider | Write per-project secrets. |
| MinioProvider | Create buckets + policies. |
| PostgresProvider | Create per-project DB + role, return connection info. |

## API Surface

| Endpoint | Description |
| --- | --- |
| `POST /projects` | Provision new project. |
| `GET /projects` | List projects. |
| `GET /projects/:id` | Retrieve metadata. |
| `PATCH /projects/:id` | Update name/description. |
| `DELETE /projects/:id` | Tear down namespace. |
| `GET /projects/:id/config` | Supakit-style JSON config bundle. |
| `GET /users` / `POST /users/invite` | Dashboard user management. |
| `GET /health` | Liveness/readiness check. |

## Background Jobs

Currently synchronous operations handle provisioning. Future iterations can move to BullMQ/Temporal workers; scaffolding exists via dependencies.

## Database Schema

See `prisma/schema.prisma` for `Project`, `ApiKey`, `DatabaseInstance`, `StorageBucket`, `ServiceInstance`, `User`, `UserInvite` definitions.

## CLI Integration

`scripts/` call REST endpoints for provisioning, config export, teardown, backups.