#!/bin/bash

# Test Twilio webhook script
# Simulates a Twilio WhatsApp message being sent to the webhook

URL="${1:-http://localhost:3000/webhook}"
FROM="${2:-whatsapp:+15551234567}"
MESSAGE="${3:-Hello bot, this is a test message from Twilio!}"

echo "📤 Testing Twilio webhook at $URL"
echo "From: $FROM"
echo "Message: $MESSAGE"
echo ""

# Generate random message SID (Twilio format)
MESSAGE_SID="SM$(openssl rand -hex 16)"
ACCOUNT_SID="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"

# Twilio sends data as application/x-www-form-urlencoded
payload="MessageSid=${MESSAGE_SID}&AccountSid=${ACCOUNT_SID}&From=${FROM}&To=whatsapp:+10987654321&Body=${MESSAGE}&NumMedia=0"

echo "Payload (form-encoded):"
echo "$payload"
echo ""

response=$(curl -s -w "\n%{http_code}" -X POST "$URL" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  --data-urlencode "MessageSid=$MESSAGE_SID" \
  --data-urlencode "AccountSid=$ACCOUNT_SID" \
  --data-urlencode "From=$FROM" \
  --data-urlencode "To=whatsapp:+10987654321" \
  --data-urlencode "Body=$MESSAGE" \
  --data-urlencode "NumMedia=0" \
  --data-urlencode "ProfileName=Test User")

http_code=$(echo "$response" | tail -n1)
body=$(echo "$response" | head -n-1)

echo "Response (HTTP $http_code):"
echo "$body"

if [ "$http_code" -eq 200 ]; then
    echo ""
    echo "✅ Webhook test successful"
    exit 0
else
    echo ""
    echo "❌ Webhook test failed"
    exit 1
fi
