#!/bin/bash

# Health check script for monitoring
# Usage: ./scripts/healthcheck.sh [url]

URL="${1:-http://localhost:3000/health}"

echo "🔍 Checking health at $URL..."

response=$(curl -s -w "\n%{http_code}" "$URL")
http_code=$(echo "$response" | tail -n1)
body=$(echo "$response" | head -n-1)

if [ "$http_code" -eq 200 ]; then
    echo "✅ Health check passed"
    echo "$body" | jq '.' 2>/dev/null || echo "$body"
    exit 0
else
    echo "❌ Health check failed with status $http_code"
    echo "$body"
    exit 1
fi
