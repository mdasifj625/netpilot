#!/usr/bin/env bash
set -euo pipefail

KEY_ALIAS="netpilot_alias"
KEYSTORE_FILE="netpilot.keystore"
CREDENTIALS_FILE="keystore-credentials.txt"

if [[ -f "$KEYSTORE_FILE" ]]; then
  echo "ERROR: '$KEYSTORE_FILE' already exists. Aborting to prevent overwriting your release signing key." >&2
  echo "Move or back up the existing file first if you intentionally want to generate a new one." >&2
  exit 1
fi

echo "Generating PKCS12 Android release keystore..."
PASS=$(openssl rand -base64 24 | tr -d '\n')

keytool -genkeypair -v \
  -storetype PKCS12 \
  -keystore "$KEYSTORE_FILE" \
  -alias "$KEY_ALIAS" \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000 \
  -storepass "$PASS" \
  -keypass "$PASS" \
  -dname "CN=mdasifj625, OU=OpenSource, O=NetPilot, L=Internet, S=Web, C=US"

# Encode to a single line (compatible with GNU coreutils and macOS base64)
if base64 --help 2>&1 | grep -q -- '-w'; then
  KEYSTORE_BASE64=$(base64 -w 0 "$KEYSTORE_FILE")
else
  KEYSTORE_BASE64=$(base64 < "$KEYSTORE_FILE" | tr -d '\n')
fi

cat > "$CREDENTIALS_FILE" <<EOF
KEYSTORE_BASE64=$KEYSTORE_BASE64
KEY_ALIAS=$KEY_ALIAS
KEY_PASSWORD=$PASS
KEYSTORE_PASSWORD=$PASS
EOF

chmod 600 "$KEYSTORE_FILE" "$CREDENTIALS_FILE"

echo ""
echo "Done! Created:"
echo "  - $KEYSTORE_FILE (chmod 600) — back this up permanently!"
echo "  - $CREDENTIALS_FILE (chmod 600) — copy all 4 values into GitHub Actions Secrets, then delete this plaintext file."
