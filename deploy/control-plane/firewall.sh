#!/usr/bin/env bash
set -euo pipefail

operator_ip="${OPERATOR_IP:?OPERATOR_IP is required}"

ufw --force reset
ufw default deny incoming
ufw default allow outgoing
ufw allow from "${operator_ip}" to any port 22 proto tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable
ufw status verbose
