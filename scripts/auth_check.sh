#!/usr/bin/env bash
set -eu

BASE=${1:-http://127.0.0.1:8010}
PASSWORD=${2:-secret123}

EMAIL="test+$(date +%s)@example.com"

echo "Using backend: $BASE"
echo "Registering user: $EMAIL"
REG_RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/api/v1/register" -H "Content-Type: application/json" -d "{\"name\":\"CI Test\",\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\",\"password_confirmation\":\"$PASSWORD\"}")
REG_HTTP=$(echo "$REG_RESP" | tail -n1)
REG_BODY=$(echo "$REG_RESP" | sed '$d')
echo "Register HTTP: $REG_HTTP"
echo "Register body: $REG_BODY"

REG_TOKEN=$(echo "$REG_BODY" | python3 -c "import sys, json
try:
    obj=json.load(sys.stdin)
    print(obj.get('token',''))
except:
    sys.exit(0)") || true

echo "Extracted token: ${REG_TOKEN:-<none>}"

echo "Logging in"
LOGIN_RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/api/v1/login" -H "Content-Type: application/json" -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")
LOGIN_HTTP=$(echo "$LOGIN_RESP" | tail -n1)
LOGIN_BODY=$(echo "$LOGIN_RESP" | sed '$d')
echo "Login HTTP: $LOGIN_HTTP"
echo "Login body: $LOGIN_BODY"
LOGIN_TOKEN=$(echo "$LOGIN_BODY" | python3 -c "import sys, json
try:
    obj=json.load(sys.stdin)
    print(obj.get('token',''))
except:
    sys.exit(0)") || true
echo "Extracted login token: ${LOGIN_TOKEN:-<none>}"

TOKEN=${LOGIN_TOKEN:-$REG_TOKEN}
if [ -n "$TOKEN" ]; then
  echo "Fetching /api/v1/user with token"
  USER_RESP=$(curl -s -w "\n%{http_code}" -H "Authorization: Bearer $TOKEN" "$BASE/api/v1/user")
  USER_HTTP=$(echo "$USER_RESP" | tail -n1) || true
  USER_BODY=$(echo "$USER_RESP" | sed '$d') || true
  echo "User HTTP: ${USER_HTTP:-<none>}"
  echo "User body: ${USER_BODY:-<none>}"
else
  echo "No token available to fetch /user"
fi

echo "--- SUMMARY ---"
echo "REGISTER_HTTP=$REG_HTTP"
echo "LOGIN_HTTP=$LOGIN_HTTP"
echo "USER_HTTP=${USER_HTTP:-<none>}"

exit 0
