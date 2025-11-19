-- ============================================
-- AURORA CLOUD DATABASE HOTFIX SCRIPT
-- ============================================
-- Bu script, migration'lar çalışmadıysa tüm gerekli tabloları oluşturur
-- Kullanım: docker-compose exec -T postgres psql -U aurora -d aurora-core -f /tmp/hotfix.sql
-- ============================================

-- ============================================
-- 1. ENUMS
-- ============================================

DO $$ BEGIN
    CREATE TYPE "ProjectStatus" AS ENUM ('provisioning', 'ready', 'error', 'deleting');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "ApiKeyType" AS ENUM ('public', 'service', 'admin');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "ServiceType" AS ENUM ('NOVA_API', 'ION_GRAPHQL', 'SENTINEL_AUTH', 'ATLAS_STORAGE', 'FLUX_REALTIME', 'PULSE_EVENTS');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- ============================================
-- 2. CORE TABLES (aurora-core)
-- ============================================

-- Project Table
CREATE TABLE IF NOT EXISTS "Project" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "status" "ProjectStatus" NOT NULL DEFAULT 'provisioning',
    "jwtSecret" TEXT NOT NULL,
    "config" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "Project_slug_key" ON "Project"("slug");
CREATE INDEX IF NOT EXISTS "Project_status_idx" ON "Project"("status");
CREATE INDEX IF NOT EXISTS "Project_createdAt_idx" ON "Project"("createdAt");

-- ApiKey Table
CREATE TABLE IF NOT EXISTS "ApiKey" (
    "id" TEXT NOT NULL,
    "type" "ApiKeyType" NOT NULL,
    "key" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "rotatedAt" TIMESTAMP(3),
    "projectId" TEXT NOT NULL,
    CONSTRAINT "ApiKey_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ApiKey_key_key" ON "ApiKey"("key");
CREATE UNIQUE INDEX IF NOT EXISTS "ApiKey_projectId_type_key" ON "ApiKey"("projectId", "type");
CREATE INDEX IF NOT EXISTS "ApiKey_projectId_idx" ON "ApiKey"("projectId");

-- DatabaseInstance Table
CREATE TABLE IF NOT EXISTS "DatabaseInstance" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "host" TEXT NOT NULL,
    "port" INTEGER NOT NULL,
    "user" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    CONSTRAINT "DatabaseInstance_pkey" PRIMARY KEY ("id")
);

-- StorageBucket Table
CREATE TABLE IF NOT EXISTS "StorageBucket" (
    "id" TEXT NOT NULL,
    "bucket" TEXT NOT NULL,
    "region" TEXT,
    "endpoint" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    CONSTRAINT "StorageBucket_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "StorageBucket_bucket_key" ON "StorageBucket"("bucket");
CREATE UNIQUE INDEX IF NOT EXISTS "StorageBucket_projectId_key" ON "StorageBucket"("projectId");

-- ServiceInstance Table
CREATE TABLE IF NOT EXISTS "ServiceInstance" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "ServiceType" NOT NULL,
    "url" TEXT NOT NULL,
    "namespace" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    CONSTRAINT "ServiceInstance_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "ServiceInstance_projectId_idx" ON "ServiceInstance"("projectId");

-- User Table
CREATE TABLE IF NOT EXISTS "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email");

-- UserInvite Table
CREATE TABLE IF NOT EXISTS "UserInvite" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "UserInvite_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "UserInvite_email_key" ON "UserInvite"("email");

-- ============================================
-- 3. ADMIN TABLES (aurora-core & aurora-auth)
-- ============================================

-- AdminUser Table
CREATE TABLE IF NOT EXISTS "AdminUser" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "totpSecret" TEXT,
    "totpEnabled" BOOLEAN NOT NULL DEFAULT false,
    "lastLogin" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AdminUser_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "AdminUser_username_key" ON "AdminUser"("username");

-- Session Table
CREATE TABLE IF NOT EXISTS "Session" (
    "id" TEXT NOT NULL,
    "adminUserId" TEXT NOT NULL,
    "refreshToken" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUsedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "Session_refreshToken_key" ON "Session"("refreshToken");
CREATE INDEX IF NOT EXISTS "Session_adminUserId_idx" ON "Session"("adminUserId");
CREATE INDEX IF NOT EXISTS "Session_refreshToken_idx" ON "Session"("refreshToken");
CREATE INDEX IF NOT EXISTS "Session_expiresAt_idx" ON "Session"("expiresAt");

-- ============================================
-- 4. PROJECT FEATURE TABLES (aurora-core)
-- ============================================

-- ProjectAuthUser Table
CREATE TABLE IF NOT EXISTS "ProjectAuthUser" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ProjectAuthUser_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "ProjectAuthUser_projectId_idx" ON "ProjectAuthUser"("projectId");
CREATE INDEX IF NOT EXISTS "ProjectAuthUser_projectId_userId_idx" ON "ProjectAuthUser"("projectId", "userId");

-- ProjectAuthProvider Table
CREATE TABLE IF NOT EXISTS "ProjectAuthProvider" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "config" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ProjectAuthProvider_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "ProjectAuthProvider_projectId_idx" ON "ProjectAuthProvider"("projectId");
CREATE UNIQUE INDEX IF NOT EXISTS "ProjectAuthProvider_projectId_providerId_key" ON "ProjectAuthProvider"("projectId", "providerId");

-- ProjectRLSPolicy Table
CREATE TABLE IF NOT EXISTS "ProjectRLSPolicy" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "policyId" TEXT NOT NULL,
    "tableName" TEXT NOT NULL,
    "operation" TEXT NOT NULL,
    "definition" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ProjectRLSPolicy_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "ProjectRLSPolicy_projectId_idx" ON "ProjectRLSPolicy"("projectId");
CREATE UNIQUE INDEX IF NOT EXISTS "ProjectRLSPolicy_projectId_policyId_tableName_key" ON "ProjectRLSPolicy"("projectId", "policyId", "tableName");

-- ProjectRealtimeChannel Table
CREATE TABLE IF NOT EXISTS "ProjectRealtimeChannel" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "channelId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "config" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ProjectRealtimeChannel_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "ProjectRealtimeChannel_projectId_idx" ON "ProjectRealtimeChannel"("projectId");
CREATE UNIQUE INDEX IF NOT EXISTS "ProjectRealtimeChannel_projectId_channelId_key" ON "ProjectRealtimeChannel"("projectId", "channelId");

-- ProjectEdgeFunction Table (aurora-core & aurora-functions)
CREATE TABLE IF NOT EXISTS "ProjectEdgeFunction" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "deployedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ProjectEdgeFunction_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "ProjectEdgeFunction_projectId_idx" ON "ProjectEdgeFunction"("projectId");
CREATE UNIQUE INDEX IF NOT EXISTS "ProjectEdgeFunction_projectId_name_version_key" ON "ProjectEdgeFunction"("projectId", "name", "version");

-- ============================================
-- 5. FOREIGN KEY CONSTRAINTS
-- ============================================

-- ApiKey -> Project
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'ApiKey_projectId_fkey'
    ) THEN
        ALTER TABLE "ApiKey" ADD CONSTRAINT "ApiKey_projectId_fkey" 
        FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- DatabaseInstance -> Project
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'DatabaseInstance_projectId_fkey'
    ) THEN
        ALTER TABLE "DatabaseInstance" ADD CONSTRAINT "DatabaseInstance_projectId_fkey" 
        FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- StorageBucket -> Project
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'StorageBucket_projectId_fkey'
    ) THEN
        ALTER TABLE "StorageBucket" ADD CONSTRAINT "StorageBucket_projectId_fkey" 
        FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- ServiceInstance -> Project
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'ServiceInstance_projectId_fkey'
    ) THEN
        ALTER TABLE "ServiceInstance" ADD CONSTRAINT "ServiceInstance_projectId_fkey" 
        FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- Session -> AdminUser
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'Session_adminUserId_fkey'
    ) THEN
        ALTER TABLE "Session" ADD CONSTRAINT "Session_adminUserId_fkey" 
        FOREIGN KEY ("adminUserId") REFERENCES "AdminUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- ProjectAuthUser -> Project
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'ProjectAuthUser_projectId_fkey'
    ) THEN
        ALTER TABLE "ProjectAuthUser" ADD CONSTRAINT "ProjectAuthUser_projectId_fkey" 
        FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- ProjectAuthProvider -> Project
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'ProjectAuthProvider_projectId_fkey'
    ) THEN
        ALTER TABLE "ProjectAuthProvider" ADD CONSTRAINT "ProjectAuthProvider_projectId_fkey" 
        FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- ProjectRLSPolicy -> Project
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'ProjectRLSPolicy_projectId_fkey'
    ) THEN
        ALTER TABLE "ProjectRLSPolicy" ADD CONSTRAINT "ProjectRLSPolicy_projectId_fkey" 
        FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- ProjectRealtimeChannel -> Project
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'ProjectRealtimeChannel_projectId_fkey'
    ) THEN
        ALTER TABLE "ProjectRealtimeChannel" ADD CONSTRAINT "ProjectRealtimeChannel_projectId_fkey" 
        FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- ProjectEdgeFunction -> Project
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'ProjectEdgeFunction_projectId_fkey'
    ) THEN
        ALTER TABLE "ProjectEdgeFunction" ADD CONSTRAINT "ProjectEdgeFunction_projectId_fkey" 
        FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- ============================================
-- 6. TRIGGERS FOR updatedAt
-- ============================================

-- Function to update updatedAt timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW."updatedAt" = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for tables with updatedAt
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_Project_updatedAt') THEN
        CREATE TRIGGER update_Project_updatedAt BEFORE UPDATE ON "Project"
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_AdminUser_updatedAt') THEN
        CREATE TRIGGER update_AdminUser_updatedAt BEFORE UPDATE ON "AdminUser"
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_ProjectAuthUser_updatedAt') THEN
        CREATE TRIGGER update_ProjectAuthUser_updatedAt BEFORE UPDATE ON "ProjectAuthUser"
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_ProjectAuthProvider_updatedAt') THEN
        CREATE TRIGGER update_ProjectAuthProvider_updatedAt BEFORE UPDATE ON "ProjectAuthProvider"
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_ProjectRLSPolicy_updatedAt') THEN
        CREATE TRIGGER update_ProjectRLSPolicy_updatedAt BEFORE UPDATE ON "ProjectRLSPolicy"
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_ProjectRealtimeChannel_updatedAt') THEN
        CREATE TRIGGER update_ProjectRealtimeChannel_updatedAt BEFORE UPDATE ON "ProjectRealtimeChannel"
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_ProjectEdgeFunction_updatedAt') THEN
        CREATE TRIGGER update_ProjectEdgeFunction_updatedAt BEFORE UPDATE ON "ProjectEdgeFunction"
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END $$;

-- ============================================
-- HOTFIX COMPLETE
-- ============================================
SELECT 'Hotfix script completed successfully!' AS status;

