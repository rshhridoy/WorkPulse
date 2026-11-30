#!/usr/bin/env bash
set -e

echo "Applying Django migrations..."
python manage.py makemigrations accounts attendance leaves payroll notifications --noinput
python manage.py migrate --noinput

echo "Seeding initial demo data (if empty)..."
python manage.py seed_data

PORT="${PORT:-8000}"
echo "Starting WorkPulse ASGI server (Daphne) on port ${PORT}..."
exec daphne -b 0.0.0.0 -p "${PORT}" config.asgi:application
