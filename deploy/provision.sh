#!/usr/bin/env bash
#
# Provision a fresh Debian 12/13 host (LXC container or VM) to serve
# The State of Compute. Run this INSIDE the container, as root.
#
#   MODE=docker ./deploy/provision.sh    # containerised app (recommended)
#   MODE=node   ./deploy/provision.sh    # native Node + PM2
#
# Idempotent: safe to re-run.

set -euo pipefail

MODE="${MODE:-docker}"
APP_ROOT="${APP_ROOT:-/srv/thestateofcompute}"
APP_USER="${APP_USER:-tsoc}"
NODE_MAJOR="${NODE_MAJOR:-24}"

log() { printf '\n\033[1m==> %s\033[0m\n' "$*"; }

[[ $EUID -eq 0 ]] || { echo "Run as root." >&2; exit 1; }
case "$MODE" in docker|node) ;; *) echo "MODE must be 'docker' or 'node'." >&2; exit 1 ;; esac

log "Base packages"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq --no-install-recommends \
  ca-certificates curl gnupg git nginx ufw fail2ban unattended-upgrades sqlite3

log "Unattended security upgrades"
# Patch the OS automatically; an unpatched box is the likeliest way in.
cat >/etc/apt/apt.conf.d/20auto-upgrades <<'EOF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
EOF

log "Firewall"
# Default-deny inbound. Only SSH and the web ports are reachable; the app
# itself listens on loopback and is only ever reached through nginx.
ufw --force reset >/dev/null
ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

log "fail2ban (SSH brute-force protection)"
cat >/etc/fail2ban/jail.d/sshd.local <<'EOF'
[sshd]
enabled = true
maxretry = 5
bantime = 1h
findtime = 10m
EOF
systemctl enable --now fail2ban

log "Application user and directories"
id -u "$APP_USER" >/dev/null 2>&1 || useradd --system --create-home --shell /usr/sbin/nologin "$APP_USER"
mkdir -p "$APP_ROOT" "$APP_ROOT/data/db" "$APP_ROOT/data/uploads" "$APP_ROOT/logs"

if [[ "$MODE" == "docker" ]]; then
  log "Docker Engine"
  if ! command -v docker >/dev/null 2>&1; then
    install -m 0755 -d /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/debian/gpg \
      -o /etc/apt/keyrings/docker.asc
    chmod a+r /etc/apt/keyrings/docker.asc
    echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] \
https://download.docker.com/linux/debian $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
      >/etc/apt/sources.list.d/docker.list
    apt-get update -qq
    apt-get install -y -qq docker-ce docker-ce-cli containerd.io \
      docker-buildx-plugin docker-compose-plugin
  fi
  systemctl enable --now docker

  # docker-compose.yml runs the container as uid/gid 1001 and bind-mounts
  # these paths, so the host directories must be owned by that uid.
  chown -R 1001:1001 "$APP_ROOT/data"
else
  log "Node.js ${NODE_MAJOR}.x"
  if ! command -v node >/dev/null 2>&1 || [[ "$(node -v)" != v${NODE_MAJOR}* ]]; then
    curl -fsSL "https://deb.nodesource.com/setup_${NODE_MAJOR}.x" | bash -
    apt-get install -y -qq nodejs
  fi

  log "PM2"
  command -v pm2 >/dev/null 2>&1 || npm install -g pm2
  pm2 startup systemd -u "$APP_USER" --hp "/home/$APP_USER" >/dev/null || true

  chown -R "$APP_USER:$APP_USER" "$APP_ROOT"
fi

log "nginx"
rm -f /etc/nginx/sites-enabled/default
if [[ -f "$APP_ROOT/nginx.conf" ]]; then
  cp "$APP_ROOT/nginx.conf" /etc/nginx/sites-available/state-of-compute
  ln -sf /etc/nginx/sites-available/state-of-compute /etc/nginx/sites-enabled/state-of-compute
  nginx -t && systemctl reload nginx
else
  echo "   nginx.conf not found at $APP_ROOT — copy the repo in, then re-run."
fi

log "certbot (TLS)"
apt-get install -y -qq python3-certbot-nginx

cat <<EOF

Provisioning complete (MODE=$MODE).

Remaining steps:
  1. Put the code in $APP_ROOT and create $APP_ROOT/.env from .env.example.
       openssl rand -base64 32   # NEXTAUTH_SECRET
       openssl rand -hex 32      # CRON_SECRET
  2. Point DNS at this host, then:
       certbot --nginx -d thestateofcompute.com -d www.thestateofcompute.com \\
                       -d stateofcompute.com -d www.stateofcompute.com
  3. Deploy:
EOF
if [[ "$MODE" == "docker" ]]; then
  echo "       cd $APP_ROOT && docker compose up -d --build"
else
  echo "       cd $APP_ROOT && ./deploy/deploy.sh"
fi
echo
