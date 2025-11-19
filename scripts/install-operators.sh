#!/usr/bin/env bash
set -euo pipefail

NAMESPACE_OPERATORS="aurora-operators"

kubectl create namespace "$NAMESPACE_OPERATORS" --dry-run=client -o yaml | kubectl apply -f -

helm repo add jetstack https://charts.jetstack.io >/dev/null
helm repo add hashicorp https://helm.releases.hashicorp.com >/dev/null
helm repo add zalando https://raw.githubusercontent.com/zalando/postgres-operator/master/charts/postgres-operator >/dev/null
helm repo add minio https://charts.min.io/ >/dev/null
helm repo add bitnami https://charts.bitnami.com/bitnami >/dev/null
helm repo update >/dev/null

helm upgrade --install cert-manager jetstack/cert-manager \
  --namespace cert-manager \
  --create-namespace \
  --set installCRDs=true

helm upgrade --install vault hashicorp/vault \
  --namespace vault \
  --create-namespace \
  --set "server.dev.enabled=true"

helm upgrade --install postgres-operator zalando/postgres-operator \
  --namespace "$NAMESPACE_OPERATORS"

helm upgrade --install redis-operator bitnami/redis \
  --namespace "$NAMESPACE_OPERATORS" \
  --set persistence.enabled=false \
  --set architecture=standalone

helm upgrade --install minio-operator minio/operator \
  --namespace "$NAMESPACE_OPERATORS"

helm upgrade --install nats-jetstream nats/nats \
  --namespace "$NAMESPACE_OPERATORS" \
  --set jetstream.enabled=true \
  --set auth.enabled=false

helm upgrade --install kafka bitnami/kafka \
  --namespace "$NAMESPACE_OPERATORS" \
  --set persistence.enabled=false

echo "[aurora] base operators installed"