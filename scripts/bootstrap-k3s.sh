#!/usr/bin/env bash
set -euo pipefail

CLUSTER_NAME="aurora-k3s"
INSTALL_CHANNEL="stable"
K3S_VERSION="${K3S_VERSION:-}" # optional pin
K3S_TOKEN_FILE="/var/lib/rancher/k3s/server/node-token"

if command -v k3s >/dev/null 2>&1; then
  echo "[aurora] k3s already installed; skipping"
  exit 0
fi

curl -sfL https://get.k3s.io |
  INSTALL_K3S_CHANNEL="$INSTALL_CHANNEL" \
  INSTALL_K3S_VERSION="$K3S_VERSION" \
  INSTALL_K3S_EXEC="--disable traefik --write-kubeconfig-mode 644 --cluster-init" \
  sh -

echo "[aurora] waiting for kubeconfig"
while [ ! -f /etc/rancher/k3s/k3s.yaml ]; do
  sleep 2
  echo "..."
done

mkdir -p "$HOME/.kube"
cp /etc/rancher/k3s/k3s.yaml "$HOME/.kube/config"
chmod 600 "$HOME/.kube/config"
chown $(id -u):$(id -g) "$HOME/.kube/config"

echo "[aurora] kubeconfig ready"