#!/bin/sh
set -e

echo "Waiting for database to be ready..."
until npx prisma migrate deploy 2>/dev/null; do
  echo "Database not ready yet, retrying in 2 seconds..."
  sleep 2
done
echo "Migrations applied successfully."

echo "Starting application..."
exec node dist/src/main.js
