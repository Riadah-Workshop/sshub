#!/bin/sh
# Apply pending database migrations, then start the server.
# Set SKIP_MIGRATIONS=1 to start without migrating (for example when running several replicas).
set -e

if [ "${SKIP_MIGRATIONS:-0}" != "1" ]; then
  echo "Applying database migrations..."
  cd /app/migrate
  node node_modules/prisma/build/index.js migrate deploy
fi

cd /app
exec node server.js
