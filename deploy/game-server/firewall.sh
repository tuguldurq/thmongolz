#!/usr/bin/env bash
set -euo pipefail

operator_ip="${OPERATOR_IP:?OPERATOR_IP is required}"
game_port="${GAME_SERVER_PORT:-7777}"

ufw --force reset
ufw default deny incoming
ufw default allow outgoing
ufw allow from "${operator_ip}" to any port 22 proto tcp
ufw allow "${game_port}/tcp"
ufw allow "${game_port}/udp"
ufw --force enable
ufw status verbose
