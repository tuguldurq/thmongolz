#!/usr/bin/env bash
set -euo pipefail

if [[ "${EUID}" -ne 0 ]]; then
  echo 'Run bootstrap-host.sh as root through sudo.' >&2
  exit 1
fi

deploy_user="${DEPLOY_USER:-deploy}"
operator_ip="${OPERATOR_IP:?OPERATOR_IP is required}"
script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

apt-get update
apt-get install -y ca-certificates curl git ufw fail2ban unattended-upgrades

if ! id "${deploy_user}" >/dev/null 2>&1; then
  useradd --create-home --shell /bin/bash "${deploy_user}"
fi

install -d -m 0755 -o "${deploy_user}" -g "${deploy_user}" "/home/${deploy_user}/.ssh"
if [[ -n "${AUTHORIZED_KEYS_FILE:-}" ]]; then
  install -m 0600 -o "${deploy_user}" -g "${deploy_user}" \
    "${AUTHORIZED_KEYS_FILE}" "/home/${deploy_user}/.ssh/authorized_keys"
fi
usermod -aG sudo "${deploy_user}"

if ! command -v docker >/dev/null 2>&1; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg \
    -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  . /etc/os-release
  echo \
    "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu ${VERSION_CODENAME} stable" \
    > /etc/apt/sources.list.d/docker.list
  apt-get update
  apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi
usermod -aG docker "${deploy_user}"

install -d -m 0755 /etc/ssh/sshd_config.d
cat > /etc/ssh/sshd_config.d/90-themongolz.conf <<'EOF'
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
KbdInteractiveAuthentication no
EOF
sshd -t
systemctl enable --now docker fail2ban unattended-upgrades
systemctl reload ssh

OPERATOR_IP="${operator_ip}" bash "${script_dir}/firewall.sh"

install -d -o "${deploy_user}" -g "${deploy_user}" /opt/themongolz
echo "Bootstrap complete. Add the deploy SSH key before closing the root session."
