#!/bin/bash
set -euo pipefail
IFS=$'\n\t'

# ============================================================
# GuudeVR Install Script — Private Repo Clone via SSH
#  - SSH Deploy Key erwartet unter ~/.ssh/OpenStack  ODER env SSH_PRIVATE_KEY
#  - Fallback: HTTPS via GITHUB_TOKEN (fine-grained PAT)
#  - clont & baut immer als 'ubuntu' (auch wenn root/cloud-init)
#  - Feature-Flags via -i: production|python|node|mysql|server|spacy|apache|ssl|ssh
# ============================================================

# ---- Flags ----
INSTALL_PYTHON=0
INSTALL_NODE=0
INSTALL_SERVER=0
INSTALL_MYSQL=0
INSTALL_SPACY=0
INSTALL_APACHE=0
REQUEST_CERTIFICATE=0
INSTALL_SSH=0
PRODUCTION_SERVER=false

# ---- Repo / Paths ----
OWNER_REPO="${OWNER_REPO:-foxytocin/GuudeVR}"   # z.B. user/repo
BRANCH="${BRANCH:-main}"
SSH_USER="${SSH_CLONE_USER:-ubuntu}"
SSH_HOME="/home/${SSH_USER}"
TARGET_DIR="${TARGET_DIR:-${SSH_HOME}/GuudeVR}"

# ---- App ENV ----
OPENAI_API_KEY="${OPENAI_API_KEY:-__SET_OPENAI_API_KEY__}"
NEXTAUTH_SECRET="${NEXTAUTH_SECRET:-__SET_NEXTAUTH_SECRET__}"
SSL_DOMAIN_DEFAULT='guudevr.de'
SSL_MAIL="${SSL_MAIL:-info@anfuchs.de}"

export DEBIAN_FRONTEND=noninteractive

# ===================== Helpers =====================
log(){ echo "[INFO] $*"; }
warn(){ echo "[WARN] $*" >&2; }
die(){ echo "[ERROR] $*" >&2; exit 1; }

retry(){ n=0; until "$@"; do n=$((n+1)); [[ $n -ge 5 ]] && return 1; sleep $((n*3)); done; }

apt_fix(){ sudo dpkg --configure -a || true; sudo apt-get -f install -y || true; }
apt_refresh(){ retry sudo apt-get update -y || true; }
apt_install(){ retry sudo apt-get install -y --no-install-recommends "$@"; }

as_ubuntu(){ sudo -u "${SSH_USER}" -H bash -lc "$*"; }

# ===================== Args =====================
while getopts 'i:' FLAG; do
  case "$FLAG" in
    i)
      case "$OPTARG" in
        production) PRODUCTION_SERVER=true ;;
        python)     INSTALL_PYTHON=1 ;;
        node)       INSTALL_NODE=1 ;;
        mysql)      INSTALL_MYSQL=1 ;;
        server)     INSTALL_SERVER=1 ;;
        spacy)      INSTALL_SPACY=1 ;;
        apache)     INSTALL_APACHE=1 ;;
        ssl)        REQUEST_CERTIFICATE=1 ;;
        ssh)        INSTALL_SSH=1 ;;
        *) die "unknown -i option '$OPTARG'" ;;
      esac
      ;;
    *) die "unknown option '-$FLAG'";;
  esac
done
shift $((OPTIND-1))

# ===================== OS Base =====================
[[ -e /etc/os-release ]] || die "/etc/os-release not found"
# shellcheck disable=SC1091
source /etc/os-release

if [[ "${ID}" = "ubuntu" || "${ID}" = "debian" ]]; then
  apt_refresh
  apt_install git openssh-client ca-certificates curl
elif [[ "${ID}" = "fedora" ]]; then
  retry sudo dnf update -y
  sudo dnf install -y git openssh-clients ca-certificates curl
else
  die "Distribution ${ID} not supported"
fi

# ===================== Private Clone Support =====================
REPO_SSH="git@github.com:${OWNER_REPO}.git"
REPO_HTTPS="https://github.com/${OWNER_REPO}.git"
SSH_DIR="${SSH_HOME}/.ssh"
KEY_PATH="${SSH_DIR}/OpenStack"

ensure_ubuntu(){
  id -u "$SSH_USER" >/dev/null 2>&1 || die "User $SSH_USER not found"
  sudo install -d -m 755 -o "$SSH_USER" -g "$SSH_USER" "$SSH_HOME"
}
prepare_ssh_for_github(){
  sudo install -d -m 700 -o "${SSH_USER}" -g "${SSH_USER}" "${SSH_DIR}"
  as_ubuntu "ssh-keyscan -t rsa,ecdsa,ed25519 github.com >> '${SSH_DIR}/known_hosts' || true"
  sudo chown "${SSH_USER}:${SSH_USER}" "${SSH_DIR}/known_hosts"
  sudo chmod 644 "${SSH_DIR}/known_hosts"
}
ensure_openstack_key(){
  if [[ -n "${SSH_PRIVATE_KEY:-}" ]]; then
    printf "%s\n" "${SSH_PRIVATE_KEY}" | sudo tee "${KEY_PATH}" >/dev/null
    sudo chown "${SSH_USER}:${SSH_USER}" "${KEY_PATH}"
    sudo chmod 600 "${KEY_PATH}"
    return 0
  fi
  if [[ -f "${KEY_PATH}" ]]; then
    sudo chown "${SSH_USER}:${SSH_USER}" "${KEY_PATH}"
    sudo chmod 600 "${KEY_PATH}"
    return 0
  fi
  return 1
}
clone_repo(){
  ensure_ubuntu
  prepare_ssh_for_github
  as_ubuntu "mkdir -p '${TARGET_DIR%/*}'"
  if ensure_openstack_key; then
    log "Cloning via SSH key: ${KEY_PATH}"
    if as_ubuntu "[ -d '${TARGET_DIR}/.git' ]"; then
      as_ubuntu "cd '${TARGET_DIR}' && git fetch origin && git checkout '${BRANCH}' && git pull --ff-only origin '${BRANCH}' || true"
    else
      as_ubuntu "GIT_SSH_COMMAND=\"ssh -i '${KEY_PATH}' -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new\" git clone '${REPO_SSH}' '${TARGET_DIR}'"
      as_ubuntu "cd '${TARGET_DIR}' && git checkout '${BRANCH}' || true"
    fi
  else
    warn "No ~/.ssh/OpenStack and SSH_PRIVATE_KEY not set → trying HTTPS"
    if [[ -n "${GITHUB_TOKEN:-}" ]]; then
      as_ubuntu "git -c http.extraHeader=\"Authorization: Bearer ${GITHUB_TOKEN}\" clone '${REPO_HTTPS}' '${TARGET_DIR}' || true"
    else
      as_ubuntu "git clone '${REPO_HTTPS}' '${TARGET_DIR}' || true"
    fi
    as_ubuntu "cd '${TARGET_DIR}' && git checkout '${BRANCH}' || true"
  fi
  sudo chown -R "${SSH_USER}:${SSH_USER}" "${TARGET_DIR}"
}

# ===================== Optional: Python =====================
do_python(){
  if [[ "${ID}" = "ubuntu" || "${ID}" = "debian" ]]; then
    apt_refresh; apt_fix
    apt_install software-properties-common
    sudo add-apt-repository -y ppa:deadsnakes/ppa
    apt_refresh
    apt_install python3.8
  fi
}

# ===================== Optional: spaCy =====================
do_spacy(){
  if [[ "${ID}" = "ubuntu" || "${ID}" = "debian" ]]; then
    apt_install python3-pip
    pip install -U pip setuptools wheel spacy spacytextblob "googletrans==4.0.0-rc1" textblob==0.15.3
    python3 -m spacy download en_core_web_md
    python3 -m spacy download de_core_news_md
    python3 -m textblob.download_corpora
  fi
}

# ===================== Optional: Apache & SSL =====================
do_apache(){
  apt_install apache2
  sudo a2enmod proxy proxy_http ssl rewrite
  retry sudo systemctl restart apache2
}
do_ssl(){
  apt_refresh; apt_fix
  apt_install certbot python3-certbot-apache
  sudo certbot --apache -n --agree-tos --email "${SSL_MAIL}" -d "${SSL_DOMAIN_DEFAULT}"
  sudo tee /etc/apache2/sites-available/000-default-le-ssl.conf >/dev/null <<EOF
<IfModule mod_ssl.c>
<VirtualHost *:443>
  ServerName ${SSL_DOMAIN_DEFAULT}
  ServerAdmin ${SSL_MAIL}
  DocumentRoot /var/www/html
  ErrorLog \${APACHE_LOG_DIR}/error.log
  CustomLog \${APACHE_LOG_DIR}/access.log combined
  SSLEngine on
  SSLCertificateFile /etc/letsencrypt/live/${SSL_DOMAIN_DEFAULT}/fullchain.pem
  SSLCertificateKeyFile /etc/letsencrypt/live/${SSL_DOMAIN_DEFAULT}/privkey.pem
  Include /etc/letsencrypt/options-ssl-apache.conf
  ProxyPreserveHost On
  ProxyPass        / http://127.0.0.1:3000/
  ProxyPassReverse / http://127.0.0.1:3000/
</VirtualHost>
</IfModule>
EOF
  retry sudo a2ensite 000-default-le-ssl.conf
  retry sudo systemctl reload apache2
}

# ===================== Optional: Node =====================
do_node(){
  sudo apt-get purge -y nodejs || true
  sudo apt-get remove -y libnode-dev || true
  sudo rm -rf /etc/apt/sources.list.d/nodesource.list /etc/apt/keyrings/nodesource.gpg || true
  apt_refresh
  apt_install ca-certificates curl gnupg build-essential
  sudo mkdir -p /etc/apt/keyrings
  curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | sudo gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg
  echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_20.x nodistro main" | sudo tee /etc/apt/sources.list.d/nodesource.list >/dev/null
  apt_refresh; apt_fix
  apt_install nodejs
  node -v && npm -v
}

# ===================== Optional: MySQL =====================
do_mysql(){
  apt_refresh; apt_fix
  apt_install mysql-server
  sudo systemctl enable --now mysql.service
  sudo mysql -e "CREATE USER IF NOT EXISTS 'ubuntu'@'localhost' IDENTIFIED BY 'ubuntu';"
  sudo mysql -e "CREATE DATABASE IF NOT EXISTS guudevr CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
  sudo mysql -e "GRANT ALL PRIVILEGES ON guudevr.* TO 'ubuntu'@'localhost';"
  sudo mysql -e "FLUSH PRIVILEGES;"
}

# ===================== Server Setup =====================
do_server(){
  clone_repo
  as_ubuntu "tee '${TARGET_DIR}/.env' >/dev/null" <<EOF
DATABASE_URL=mysql://ubuntu:ubuntu@localhost:3306/guudevr
STABLE_DIFFUSION_SERVER=https://sd.anfuchs.de
NEXT_PUBLIC_PRODUCTION_SERVER=${PRODUCTION_SERVER}
OPENAI_API_KEY=${OPENAI_API_KEY}
NEXTAUTH_SECRET=${NEXTAUTH_SECRET}
NEXTAUTH_URL=https://${SSL_DOMAIN_DEFAULT}
DOMAIN_BASE=https://${SSL_DOMAIN_DEFAULT}
EOF
  sudo chown "${SSH_USER}:${SSH_USER}" "${TARGET_DIR}/.env"
  sudo chmod 600 "${TARGET_DIR}/.env"
  as_ubuntu "
    set -e
    cd '${TARGET_DIR}'
    npm i
    npx prisma generate
    npx prisma db push --accept-data-loss
    npm run build
    npm run restore || true
    npm run start
  "
}

# ===================== MAIN =====================
main(){
  [[ $INSTALL_PYTHON -eq 1 ]] && do_python
  [[ $INSTALL_SPACY  -eq 1 ]] && do_spacy
  [[ $INSTALL_NODE   -eq 1 ]] && do_node
  [[ $INSTALL_MYSQL  -eq 1 ]] && do_mysql
  [[ $INSTALL_APACHE -eq 1 ]] && do_apache
  [[ $REQUEST_CERTIFICATE -eq 1 ]] && do_ssl
  [[ $INSTALL_SERVER -eq 1 ]] && do_server
}

main "$@"