# SIGMA_ERP_DEPLOYMENT_GUIDE.md — Future Linux VPS Production Deployment Guide

> **Notice:** No VPS has been provisioned or modified yet. This guide provides the exact hardened deployment procedure for when you provision an India/Mumbai Linux VPS (Ubuntu 24.04 LTS, recommended 4–6 vCPU / 16 GB RAM / 160+ GB NVMe).

---

## 1. Environment Variables Reference (No Secret Values)

| Variable | Purpose |
| :--- | :--- |
| `SIGMA_ERP_IMAGE` | Immutable custom image tag built from `Containerfile` (e.g. `ghcr.io/saisuman55/sigma-erp:v16.65.0-sigma1`) |
| `SITE_NAME` | Proposed ERP hostname (`erp.sigmaschoolkhordha.com`) |
| `DB_ROOT_PASSWORD` | Strong 32+ char MariaDB root password |
| `ADMIN_PASSWORD` | Strong 20+ char initial `Administrator` password (rotate after creating `Sigma Principal` / `System Manager` accounts) |
| `SITES_PROXY_HOST` | Reverse proxy upstream host (`frontend:8080`) |

---

## 2. VPS Hardening & Docker Installation

```bash
# 1. Create non-root deploy user & harden SSH (run as root on fresh Ubuntu 24.04 VPS)
adduser sigmaops && usermod -aG sudo sigmaops
mkdir -p /home/sigmaops/.ssh && cp ~/.ssh/authorized_keys /home/sigmaops/.ssh/
chown -R sigmaops:sigmaops /home/sigmaops/.ssh && chmod 700 /home/sigmaops/.ssh && chmod 600 /home/sigmaops/.ssh/authorized_keys
# Edit /etc/ssh/sshd_config: PermitRootLogin no, PasswordAuthentication no -> systemctl restart ssh

# 2. Configure UFW firewall (HTTPS + SSH only)
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

# 3. Install Docker Engine & Docker Compose v2 (official apt repo) & unattended-upgrades
apt-get update && apt-get install -y ca-certificates curl ufw unattended-upgrades
# Follow https://docs.docker.com/engine/install/ubuntu/ then:
usermod -aG docker sigmaops
```

---

## 3. Immutable Image Build & Production Stack Startup

1. Clone the isolated `sigma-erp` repository to `/opt/sigma-erp` on the VPS.
2. Copy `.env.example` to `.env` (`chmod 600 .env`) and set `SITE_NAME=erp.sigmaschoolkhordha.com` plus strong random passwords.
3. Build the immutable image and start the stack behind Traefik/Caddy TLS 1.3 (`frontend` bound to `127.0.0.1:8080`, proxied to `https://erp.sigmaschoolkhordha.com`):
   ```bash
   docker build -f Containerfile -t sigma-erp:v16.65.0-sigma1 .
   docker compose up -d
   docker compose exec -T backend bench new-site erp.sigmaschoolkhordha.com \
     --mariadb-user-host-login-scope="%" \
     --db-root-password="$DB_ROOT_PASSWORD" \
     --admin-password="$ADMIN_PASSWORD" \
     --install-app erpnext --install-app education --install-app sigma_school
   docker compose exec -T backend bench --site erp.sigmaschoolkhordha.com enable-scheduler
   ```
4. Configure **separate ERP internal SMTP** (for fees, attendance, exam notifications) inside Frappe `Email Account` — never reusing or overwriting the Next.js website's public enquiry outbox.
5. Schedule encrypted daily off-site backups (`bench backup --with-files` → `restic` / `age` → Backblaze B2 / S3).

---

## 4. Safe Upgrade Procedure
1. Test new pinned tags (`frappe`, `erpnext`, `education`) + `sigma_school` in Staging first.
2. Take a verified `bench backup --with-files` snapshot.
3. Build new immutable image (`sigma-erp:v16.xx.x-sigmaN`), update `SIGMA_ERP_IMAGE` in `.env`, run `docker compose up -d && docker compose exec -T backend bench --site erp.sigmaschoolkhordha.com migrate`.
