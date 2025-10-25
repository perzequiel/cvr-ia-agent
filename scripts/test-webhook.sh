#!/bin/bash

# Test webhook script
# Simulates a WhatsApp message being sent to the webhook

URL="${1:-http://localhost:3000/webhook}"
FROM="${2:-5551234567}"
MESSAGE="${3:-Hello bot, this is a test message!}"

echo "📤 Testing webhook at $URL"
echo "From: $FROM"
echo "Message: $MESSAGE"
echo ""

# Generate random message ID
MESSAGE_ID="test_msg_$(date +%s)_$RANDOM"

payload=$(cat <<EOF
{
  "object": "whatsapp_business_account",
  "entry": [
    {
      "id": "test-entry-id",
      "changes": [
        {
          "value": {
            "messaging_product": "whatsapp",
            "metadata": {
              "display_phone_number": "1234567890",
              "phone_number_id": "test-phone-id"
            },
            "messages": [
              {
                "from": "$FROM",
                "id": "$MESSAGE_ID",
                "timestamp": "$(date +%s)",
                "type": "text",
                "text": {
                  "body": "$MESSAGE"
                }
              }
            ]
          },
          "field": "messages"
        }
      ]
    }
  ]
}
EOF
)

echo "Payload:"
echo "$payload" | jq '.'
echo ""

response=$(curl -s -w "\n%{http_code}" -X POST "$URL" \
  -H "Content-Type: application/json" \
  -d "$payload")

http_code=$(echo "$response" | tail -n1)
body=$(echo "$response" | head -n-1)

echo "Response (HTTP $http_code):"
echo "$body" | jq '.' 2>/dev/null || echo "$body"

if [ "$http_code" -eq 200 ]; then
    echo ""
    echo "✅ Webhook test successful"
    exit 0
else
    echo ""
    echo "❌ Webhook test failed"
    exit 1
fi
