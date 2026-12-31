#!/bin/sh
# Start the API, migrating first.
#
# A script rather than a one-liner in render.yaml: Render does not run
# dockerCommand through a shell, so "&&" there is not an operator, and
# the whole string was handed to sh as if it were a filename.
set -e

npx prisma migrate deploy --schema=prisma/schema.prisma

# exec so the API is PID 1 and receives the host's stop signals rather
# than being killed under a shell that ignores them.
exec node apps/api/dist/main.js
