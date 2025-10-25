#!/bin/bash

# WhatsApp Agent Setup Script
# Automates initial project setup

set -e

echo "🤖 WhatsApp Agent Setup"
echo "======================="
echo ""

# Check if Bun is installed
if ! command -v bun &> /dev/null; then
    echo "❌ Bun is not installed"
    echo "📦 Installing Bun..."
    curl -fsSL https://bun.sh/install | bash

    # Source the shell config to get bun in PATH
    if [ -f "$HOME/.bashrc" ]; then
        source "$HOME/.bashrc"
    elif [ -f "$HOME/.zshrc" ]; then
        source "$HOME/.zshrc"
    fi

    echo "✅ Bun installed successfully"
else
    echo "✅ Bun is already installed ($(bun --version))"
fi

echo ""

# Check if .env exists
if [ ! -f ".env" ]; then
    echo "📝 Creating .env file from template..."
    cp .env.example .env
    echo "✅ .env file created"
    echo "⚠️  Please edit .env with your credentials"
else
    echo "ℹ️  .env file already exists"
fi

echo ""

# Install dependencies
echo "📦 Installing dependencies..."
bun install

echo ""
echo "✅ Setup completed!"
echo ""
echo "📋 Next steps:"
echo "   1. Edit .env with your WhatsApp and LLM credentials"
echo "   2. Start MongoDB: make mongodb-start"
echo "   3. Start development server: bun dev"
echo ""
echo "📚 Quick commands:"
echo "   bun dev          - Start development server"
echo "   bun test         - Run tests"
echo "   make docker-up   - Start with Docker"
echo "   make help        - See all commands"
echo ""
echo "📖 Documentation:"
echo "   README.md        - Complete documentation"
echo "   DEPLOYMENT.md    - Deployment guide"
echo "   PROJECT_SUMMARY.md - Project overview"
echo ""
echo "Happy coding! 🚀"
