#!/bin/bash

echo "🧪 Testing Redis Cache Endpoints"
echo "=================================="
echo ""

# 1. Check cache stats
echo "1️⃣ Getting cache stats..."
curl -s http://localhost:5001/api/cache/stats | jq
echo ""
echo ""

# 2. Cache an LLM response
echo "2️⃣ Caching LLM response..."
curl -s -X POST http://localhost:5001/api/cache/llm \
  -H "Content-Type: application/json" \
  -d '{
    "query": "High blood pressure treatment options",
    "results": [
      {
        "title": "ACE Inhibitors for Hypertension",
        "summary": "Effective treatment for high blood pressure",
        "source": "medical_journal"
      }
    ],
    "patientContext": {
      "age": 45,
      "conditions": ["hypertension"]
    },
    "ttl": 3600
  }' | jq
echo ""
echo ""

# 3. Check if cached
echo "3️⃣ Checking if LLM response is cached..."
curl -s -X POST http://localhost:5001/api/cache/llm/check \
  -H "Content-Type: application/json" \
  -d '{
    "query": "High blood pressure treatment options",
    "patientContext": {
      "age": 45,
      "conditions": ["hypertension"]
    }
  }' | jq
echo ""
echo ""

# 4. Store patient research
echo "4️⃣ Storing patient research..."
curl -s -X POST http://localhost:5001/api/cache/patient/patient_123/research \
  -H "Content-Type: application/json" \
  -d '{
    "researchData": {
      "query": "diabetes treatment",
      "results": ["result1", "result2"],
      "timestamp": "'$(date -u +%Y-%m-%dT%H:%M:%SZ)'"
    },
    "ttl": 604800
  }' | jq
echo ""
echo ""

# 5. Get patient research
echo "5️⃣ Getting patient research..."
curl -s http://localhost:5001/api/cache/patient/patient_123/research | jq
echo ""
echo ""

# 6. Check cache stats again
echo "6️⃣ Getting updated cache stats..."
curl -s http://localhost:5001/api/cache/stats | jq
echo ""
echo ""

echo "✅ Cache tests complete!"
