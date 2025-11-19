-- Project Database Schema Initialization
-- This script is used to initialize auth and realtime schemas in project databases

-- Create auth schema
CREATE SCHEMA IF NOT EXISTS auth;

-- Create auth.users table
CREATE TABLE IF NOT EXISTS auth.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  encrypted_password TEXT,
  raw_user_meta_data JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_auth_users_email ON auth.users(email);
CREATE INDEX IF NOT EXISTS idx_auth_users_created_at ON auth.users(created_at);

-- Create auth.providers table
CREATE TABLE IF NOT EXISTS auth.providers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id TEXT NOT NULL,
  provider_type TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT true,
  config JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(provider_id)
);

CREATE INDEX IF NOT EXISTS idx_auth_providers_type ON auth.providers(provider_type);
CREATE INDEX IF NOT EXISTS idx_auth_providers_enabled ON auth.providers(enabled);

-- Create realtime schema
CREATE SCHEMA IF NOT EXISTS realtime;

-- Create realtime.channels table
CREATE TABLE IF NOT EXISTS realtime.channels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  config JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_realtime_channels_channel_id ON realtime.channels(channel_id);

-- Create realtime.subscriptions table
CREATE TABLE IF NOT EXISTS realtime.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id TEXT NOT NULL REFERENCES realtime.channels(channel_id) ON DELETE CASCADE,
  user_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_realtime_subscriptions_channel_id ON realtime.subscriptions(channel_id);
CREATE INDEX IF NOT EXISTS idx_realtime_subscriptions_user_id ON realtime.subscriptions(user_id);

-- Enable Row Level Security on public schema tables (optional, can be enabled per table)
-- ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

