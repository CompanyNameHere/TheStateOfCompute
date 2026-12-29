#!/usr/bin/env bash
#
# Create the LXC container for The State of Compute.
# RUN THIS ON THE PROXMOX HOST, not inside a container.
#
#   ./proxmox-create-lxc.sh 110 192.168.1.90/24 192.168.1.1
#   ./proxmox-create-lxc.sh 110 dhcp
#
# Afterwards, run deploy/provision.sh inside the container.

set -euo pipefail

CTID="${1:?usage: $0 <ctid> <ip/cidr|dhcp> [gateway]}"
IPADDR="${2:?usage: $0 <ctid> <ip/cidr|dhcp> [gateway]}"
GATEWAY="${3:-}"

HOSTNAME_="${HOSTNAME_:-stateofcompute}"
STORAGE="${STORAGE:-local-lvm}"
TEMPLATE_STORAGE="${TEMPLATE_STORAGE:-local}"
TEMPLATE="${TEMPLATE:-debian-12-standard_12.7-1_amd64.tar.zst}"
BRIDGE="${BRIDGE:-vmbr0}"
CORES="${CORES:-2}"
MEMORY="${MEMORY:-2048}"
SWAP="${SWAP:-512}"
DISK="${DISK:-16}"

command -v pct >/dev/null || { echo "pct not found — run this on the Proxmox host." >&2; exit 1; }

if pct status "$CTID" >/dev/null 2>&1; then
  echo "Container $CTID already exists. Refusing to overwrite it." >&2
  exit 1
fi

# Make sure the template is present before trying to create anything.
if ! pveam list "$TEMPLATE_STORAGE" 2>/dev/null | grep -q "$TEMPLATE"; then
  echo "==> Downloading template $TEMPLATE"
  pveam update
  pveam download "$TEMPLATE_STORAGE" "$TEMPLATE"
fi

NET="name=eth0,bridge=${BRIDGE},ip=${IPADDR}"
if [[ "$IPADDR" != "dhcp" && -n "$GATEWAY" ]]; then
  NET="${NET},gw=${GATEWAY}"
fi

echo "==> Creating CT $CTID ($HOSTNAME_)"
# nesting=1 and keyctl=1 are what let Docker run inside an *unprivileged*
# container. Without them you would have to fall back to a privileged
# container, which is a meaningfully worse security posture.
pct create "$CTID" "${TEMPLATE_STORAGE}:vztmpl/${TEMPLATE}" \
  --hostname "$HOSTNAME_" \
  --cores "$CORES" \
  --memory "$MEMORY" \
  --swap "$SWAP" \
  --rootfs "${STORAGE}:${DISK}" \
  --net0 "$NET" \
  --unprivileged 1 \
  --features nesting=1,keyctl=1 \
  --onboot 1 \
  --start 1

echo "==> Waiting for the container to come up"
for _ in $(seq 1 30); do
  pct exec "$CTID" -- true >/dev/null 2>&1 && break
  sleep 1
done

cat <<EOF

Container $CTID is up.

Next:
  1. Copy the repo in, or clone it inside the container.
  2. Provision:
       pct exec $CTID -- bash -c 'cd /srv/thestateofcompute && MODE=docker ./deploy/provision.sh'
  3. Point DNS at this container's address and run certbot.

See docs/deployment.md for the full walkthrough.
EOF
