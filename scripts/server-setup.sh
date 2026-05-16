#!/bin/bash
# Run this once on a fresh Ubuntu 22.04 droplet as root.
# It installs Docker, clones the repo, and starts the app.
set -e

REPO_URL="https://github.com/Moha-Bishly/Software-Architecture.git"
APP_DIR="/opt/taskflow"

echo ">>> Updating system packages..."
apt-get update -y && apt-get upgrade -y

echo ">>> Installing Docker..."
apt-get install -y ca-certificates curl git

install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc

echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] \
  https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
  tee /etc/apt/sources.list.d/docker.list > /dev/null

apt-get update -y
apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

echo ">>> Docker version: $(docker --version)"
echo ">>> Docker Compose version: $(docker compose version)"

echo ">>> Cloning repo to $APP_DIR..."
git clone "$REPO_URL" "$APP_DIR"
cd "$APP_DIR"

echo ""
echo "============================================"
echo "  Setup complete!"
echo "============================================"
echo ""
echo "Next steps:"
echo "  1. cd $APP_DIR"
echo "  2. cp .env.example .env"
echo "  3. nano .env   (fill in your values)"
echo "  4. docker compose up -d --build"
echo ""
