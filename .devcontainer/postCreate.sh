#!/bin/bash

# Fix ownership of mounted volumes (Docker creates them as root)
sudo chown -R vscode:vscode $HOME/.claude

# Install Chromium browser for web automation
sudo apt-get update && sudo apt-get install -y chromium-browser

echo "postCreate.sh successful"

if [ -e .devcontainer/postCreate.local.sh ] ; then
    echo "Running postCreate.local.sh"
    .devcontainer/postCreate.local.sh
fi
