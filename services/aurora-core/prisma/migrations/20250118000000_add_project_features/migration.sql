-- CreateTable
CREATE TABLE "ProjectAuthUser" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectAuthUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectAuthProvider" (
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

-- CreateTable
CREATE TABLE "ProjectRLSPolicy" (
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

-- CreateTable
CREATE TABLE "ProjectRealtimeChannel" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "channelId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "config" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectRealtimeChannel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectEdgeFunction" (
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

-- CreateIndex
CREATE INDEX "ProjectAuthUser_projectId_idx" ON "ProjectAuthUser"("projectId");

-- CreateIndex
CREATE INDEX "ProjectAuthUser_projectId_userId_idx" ON "ProjectAuthUser"("projectId", "userId");

-- CreateIndex
CREATE INDEX "ProjectAuthProvider_projectId_idx" ON "ProjectAuthProvider"("projectId");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectAuthProvider_projectId_providerId_key" ON "ProjectAuthProvider"("projectId", "providerId");

-- CreateIndex
CREATE INDEX "ProjectRLSPolicy_projectId_idx" ON "ProjectRLSPolicy"("projectId");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectRLSPolicy_projectId_policyId_tableName_key" ON "ProjectRLSPolicy"("projectId", "policyId", "tableName");

-- CreateIndex
CREATE INDEX "ProjectRealtimeChannel_projectId_idx" ON "ProjectRealtimeChannel"("projectId");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectRealtimeChannel_projectId_channelId_key" ON "ProjectRealtimeChannel"("projectId", "channelId");

-- CreateIndex
CREATE INDEX "ProjectEdgeFunction_projectId_idx" ON "ProjectEdgeFunction"("projectId");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectEdgeFunction_projectId_name_version_key" ON "ProjectEdgeFunction"("projectId", "name", "version");

-- AddForeignKey
ALTER TABLE "ProjectAuthUser" ADD CONSTRAINT "ProjectAuthUser_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectAuthProvider" ADD CONSTRAINT "ProjectAuthProvider_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectRLSPolicy" ADD CONSTRAINT "ProjectRLSPolicy_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectRealtimeChannel" ADD CONSTRAINT "ProjectRealtimeChannel_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectEdgeFunction" ADD CONSTRAINT "ProjectEdgeFunction_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

