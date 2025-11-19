# Project Microservices

| Service | Language | Responsibilities |
| --- | --- | --- |
| nova-api | TypeScript + Fastify | REST CRUD + RPC gateway to Postgres. |
| ion-graphql | Node + Apollo | GraphQL API federated with nova-api. |
| sentinel-auth | Go Fiber | OAuth2-style auth, JWT validation, user management. |
| atlas-storage | Go REST | Signed URL + proxy to MinIO bucket. |
| flux-realtime | Rust (Axum) | WebSocket fan-out on Redis Streams. |
| pulse-events | Node worker | Publishes/consumes Kafka topics per project. |

### Helm Chart Values

`infra/helm/aurora-mesh/values.yaml` expects:

```yaml
project:
  id: uuid
  slug: slug
  bucket: aurora-slug
  database: aurora_slug
  databaseHost: postgres
  databasePort: 5432
  databaseUser: aurora_slug_srv
```

These map to Kubernetes configmaps + secrets consumed by deployments.

### Realtime

`flux-realtime` currently broadcasts WebSocket messages across connected clients per namespace via broadcast channels; integrate Redis Streams or NATS JetStream by extending the handler.

### Storage

`atlas-storage` exposes signed URL endpoints to access the project's MinIO bucket using scoped credentials inserted into the namespace secret.

### Auth

`sentinel-auth` issues JWTs using project-specific secret injected by aurora-core; integrates with aurora-core's AuthService for rotation.

### Events

`pulse-events` attaches to Kafka topic prefix `aurora.<project_slug>.*` to enable server → client event distribution.