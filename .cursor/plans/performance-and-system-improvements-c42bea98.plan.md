<!-- c42bea98-3840-42eb-b19e-9d3dcd7e743d 32f4f4f6-b6e3-495e-bcb2-5dbf22530b5a -->
# Microservices Architecture Migration Plan

## Overview

Migrate from monolithic `aurora-core` to a microservices architecture. Each service will be independently deployable, scalable, and maintainable.

## Target Architecture

### Services to Create

1. **aurora-control-plane** (Core/Orchestration)

   - Project management
   - Provisioning orchestration
   - Service discovery
   - API Gateway coordination

2. **aurora-auth** (Authentication & Authorization)

   - Admin authentication (console login)
   - Project auth users management
   - OAuth providers
   - RLS policies
   - JWT token management

3. **aurora-database** (Database Operations)

   - SQL editor
   - Table editor
   - Schema browser
   - Query execution

4. **aurora-storage** (Object Storage)

   - MinIO management
   - Bucket operations
   - File upload/download
   - Storage analytics

5. **aurora-realtime** (Realtime Channels)

   - Channel management
   - Subscription tracking
   - WebSocket connections (future)

6. **aurora-functions** (Edge Functions)

   - Function code storage
   - Version management
   - Deployment orchestration
   - Function execution (future)

### Shared Infrastructure

- **PostgreSQL**: Shared database (control plane) + project databases
- **Redis**: Shared cache and session storage
- **NATS**: Service-to-service messaging
- **MinIO**: Object storage backend
- **Traefik**: API Gateway and load balancing

## Migration Strategy

### Phase 1: Preparation & Shared Libraries

1. **Create Shared Package**

   - Common types/interfaces
   - Database connection utilities
   - Authentication middleware
   - Logging utilities
   - Error handling

2. **Service Communication Setup**

   - NATS client library wrapper
   - Service discovery mechanism
   - Health check protocol
   - Request/response patterns

3. **Database Strategy**

   - Control plane database (shared)
   - Project databases (isolated per project)
   - Service-specific schemas in control plane DB

### Phase 2: Extract Auth Service

1. **Create `services/aurora-auth`**

   - Extract from `aurora-core/src/auth/`
   - Extract from `aurora-core/src/projects/auth-*.service.ts`
   - Extract from `aurora-core/src/projects/rls-policies.service.ts`
   - Own Dockerfile and docker-compose entry
   - Port: 4601

2. **API Endpoints**

   - `/auth/login` - Admin login
   - `/auth/2fa/*` - 2FA operations
   - `/auth/refresh` - Token refresh
   - `/projects/:projectId/auth/users` - Project users
   - `/projects/:projectId/auth/providers` - OAuth providers
   - `/projects/:projectId/auth/policies` - RLS policies

3. **Dependencies**

   - Control plane DB (for admin users, sessions)
   - Project databases (for project auth users)
   - Redis (for sessions, cache)

4. **Update Control Plane**

   - Remove auth modules
   - Add service client for auth service
   - Update routes to proxy to auth service

### Phase 3: Extract Database Service

1. **Create `services/aurora-database`**

   - Extract from `aurora-core/src/database/`
   - Extract from `aurora-core/src/projects/project-database.service.ts`
   - Port: 4602

2. **API Endpoints**

   - `/database/query` - Execute SQL
   - `/database/schema` - Get schema
   - `/database/tables` - List tables
   - `/database/tables/:tableName` - Table operations

3. **Dependencies**

   - Project databases (dynamic connections)
   - Control plane DB (for metadata)

### Phase 4: Extract Storage Service

1. **Create `services/aurora-storage`**

   - Extract from `aurora-core/src/storage/`
   - Port: 4603

2. **API Endpoints**

   - `/storage/buckets` - Bucket management
   - `/storage/buckets/:bucket/files` - File operations
   - `/storage/buckets/:bucket/upload` - Upload files

3. **Dependencies**

   - MinIO client
   - Control plane DB (for bucket metadata)

### Phase 5: Extract Realtime Service

1. **Create `services/aurora-realtime`**

   - Extract from `aurora-core/src/projects/realtime-channels.service.ts`
   - Port: 4604

2. **API Endpoints**

   - `/realtime/channels` - Channel management
   - `/realtime/channels/:channelId/subscriptions` - Subscription tracking

3. **Dependencies**

   - Project databases (for channels, subscriptions)
   - NATS (for pub/sub, future)

### Phase 6: Extract Functions Service

1. **Create `services/aurora-functions`**

   - Extract from `aurora-core/src/projects/edge-functions.service.ts`
   - Port: 4605

2. **API Endpoints**

   - `/functions` - List functions
   - `/functions/:name` - Function operations
   - `/functions/:name/deploy` - Deploy function

3. **Dependencies**

   - Control plane DB (for function code/metadata)
   - MinIO (for function storage, optional)

### Phase 7: Refactor Control Plane

1. **Update `services/aurora-control-plane`**

   - Keep only: Projects, Provisioning, Tenancy, Keys
   - Remove extracted modules
   - Add service clients for all microservices
   - Update API Gateway routing

2. **Service Clients**

   - Create HTTP clients for each service
   - Implement retry logic
   - Handle service failures gracefully
   - Circuit breaker pattern

### Phase 8: Update Infrastructure

1. **Docker Compose Updates**

   - Add all new services
   - Configure service networks
   - Set up health checks
   - Configure dependencies

2. **Traefik Routing**

   - Update `dynamic.yml` with service routes
   - Configure load balancing
   - Set up service discovery

3. **Environment Variables**

   - Service URLs
   - Database connections
   - Service-to-service auth tokens

## Implementation Details

### Service Template Structure

```
services/aurora-{service}/
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   ├── {service}.module.ts
│   ├── {service}.service.ts
│   ├── {service}.controller.ts
│   ├── common/          # Shared utilities
│   └── dto/
├── Dockerfile
├── package.json
└── tsconfig.json
```

### Shared Package Structure

```
packages/shared/
├── src/
│   ├── types/
│   ├── database/
│   ├── auth/
│   ├── messaging/
│   └── utils/
├── package.json
└── tsconfig.json
```

### Service Communication

**Option 1: HTTP REST (Recommended for start)**

- Simple to implement
- Easy debugging
- Standard protocol
- Traefik handles routing

**Option 2: NATS (For async operations)**

- Event-driven architecture
- Pub/sub patterns
- Better for notifications

**Option 3: gRPC (Future optimization)**

- Better performance
- Type safety
- Streaming support

### Database Schema Strategy

**Control Plane Database:**

- `projects` table
- `admin_users` table
- `sessions` table
- Service-specific metadata tables

**Project Databases:**

- `auth.users`
- `auth.providers`
- `realtime.channels`
- Application tables

### API Gateway Routing

```
/api/auth/*          -> aurora-auth:4601
/api/database/*      -> aurora-database:4602
/api/storage/*       -> aurora-storage:4603
/api/realtime/*      -> aurora-realtime:4604
/api/functions/*     -> aurora-functions:4605
/api/projects/*      -> aurora-control-plane:4600
```

## Migration Steps

### Step 1: Create Shared Package

- [x] Create `packages/shared` directory
- [x] Extract common types and interfaces
- [x] Create database connection utilities
- [x] Create authentication utilities
- [x] Publish as npm package or use monorepo

### Step 2: Setup Service Communication

- [x] Create NATS client wrapper
- [x] Create HTTP service client base class
- [x] Implement health check protocol
- [x] Create service discovery mechanism

### Step 3: Extract Auth Service

- [x] Create `services/aurora-auth` structure
- [x] Move auth-related code
- [x] Create Dockerfile
- [x] Update docker-compose.yml
- [x] Update Traefik routing
- [x] Test in isolation
- [ ] Update control plane to use service client

### Step 4: Extract Database Service

- [x] Create `services/aurora-database` structure
- [x] Move database-related code
- [x] Create Dockerfile
- [x] Update docker-compose.yml
- [x] Update Traefik routing
- [x] Test in isolation
- [ ] Update control plane

### Step 5: Extract Storage Service

- [x] Create `services/aurora-storage` structure
- [x] Move storage-related code
- [x] Create Dockerfile
- [x] Update docker-compose.yml
- [x] Update Traefik routing
- [x] Test in isolation
- [ ] Update control plane

### Step 6: Extract Realtime Service

- [x] Create `services/aurora-realtime` structure
- [x] Move realtime-related code
- [x] Create Dockerfile
- [x] Update docker-compose.yml
- [x] Update Traefik routing
- [x] Test in isolation
- [ ] Update control plane

### Step 7: Extract Functions Service

- [x] Create `services/aurora-functions` structure
- [x] Move functions-related code
- [x] Create Dockerfile
- [x] Update docker-compose.yml
- [x] Update Traefik routing
- [x] Test in isolation
- [ ] Update control plane

### Step 8: Refactor Control Plane ✅ COMPLETED

- [x] Remove extracted modules
- [x] Add service clients (all 5 services)
- [x] Update API routes (Traefik handles routing)
- [x] Implement circuit breakers (BaseServiceClient pattern)
- [x] Add service health monitoring (ServiceHealthService with cron job)
- [x] All service clients extend BaseServiceClient
- [x] All methods wrapped with circuit breaker

### Step 9: Update Frontend

- [x] Update API client URLs (Already using environment variables, Traefik handles routing)
- [ ] Handle service-specific errors (Optional enhancement)
- [x] Update authentication flow (Already working with Traefik routing)
- [ ] Test all features

### Step 10: Testing & Optimization

- [ ] Integration tests for each service
- [ ] End-to-end tests
- [ ] Load testing
- [ ] Performance optimization
- [ ] Monitoring setup

## Rollback Strategy

1. Keep monolithic version in separate branch
2. Feature flags for service routing
3. Gradual rollout per service
4. Monitor error rates and performance
5. Quick rollback via docker-compose service disable

## Benefits

- **Scalability**: Scale services independently
- **Maintainability**: Smaller, focused codebases
- **Technology Diversity**: Use best tool for each service
- **Team Autonomy**: Teams can work independently
- **Fault Isolation**: Service failures don't cascade
- **Deployment Flexibility**: Deploy services independently

## Challenges & Solutions

- **Service Communication**: Use Traefik + HTTP for simplicity
- **Data Consistency**: Eventual consistency where possible, transactions where needed
- **Distributed Tracing**: Implement correlation IDs
- **Service Discovery**: Use Traefik service labels
- **Configuration Management**: Environment variables + shared config service

## Timeline Estimate

- Phase 1 (Preparation): 2-3 days
- Phase 2 (Auth Service): 3-4 days
- Phase 3 (Database Service): 2-3 days
- Phase 4 (Storage Service): 2 days
- Phase 5 (Realtime Service): 2 days
- Phase 6 (Functions Service): 2 days
- Phase 7 (Control Plane Refactor): 3-4 days
- Phase 8 (Infrastructure): 2 days
- Phase 9 (Frontend Updates): 2 days
- Phase 10 (Testing): 3-4 days

**Total: ~25-30 days**

## Success Criteria

- All services run independently
- All existing features work
- No performance degradation
- Services can be scaled independently
- Monitoring and logging in place
- Documentation updated

### To-dos

- [x] Prisma ve PostgresProvider için connection pooling yapılandırması ekle
- [x] Prisma schema'ya performans için database indexleri ekle (status, createdAt, projectId)
- [x] PostgresProvider'daki SQL injection riskini parameterized queries ile düzelt
- [x] Redis tabanlı cache service ve module oluştur
- [x] Project config ve project list için cache mekanizması ekle
- [x] BullMQ queue module ve service kurulumu yap
- [x] Provisioning işlemlerini async queue'ya taşı ve background worker ekle
- [x] Response compression middleware ekle
- [x] Service client'ları oluştur (Auth, Database, Storage, Realtime, Functions)
- [x] Configuration'a service URL'lerini ekle
- [x] app.module.ts'den Database, Storage, Realtime, Functions modüllerini kaldır
- [x] ServicesModule'ü ekle ve service client'ları export et
- [x] Circuit breaker pattern ekle (BaseServiceClient ve CircuitBreaker utility)
- [x] Service health monitoring ekle (ServiceHealthService ve health endpoint)
- [x] Tüm service client metodlarını circuit breaker ile sarmala
- [x] Storage, Realtime, Functions service client'larını BaseServiceClient'a geçir
- [x] Prometheus metrics collection service oluştur (MetricsService)
- [x] Performance metrics toplama (HTTP, Service, Database, Cache, Queue, Circuit Breaker)
- [x] Prometheus metrics endpoint ekle (/metrics)
- [x] Metrics interceptor ekle (HTTP request metrics)
- [x] Service client metrics entegrasyonu (BaseServiceClient)
- [x] Grafana performance dashboard oluştur
- [x] Service client method name parametrelerini güncelle
- [x] Cache service'e metrics entegrasyonu
- [x] Queue service'e metrics entegrasyonu
- [x] Provisioning processor'a metrics entegrasyonu