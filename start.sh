#!/bin/bash
cd "$(dirname "$0")"
(sleep 12; (xdg-open http://localhost:5173 || open http://localhost:5173) >/dev/null 2>&1) &
node scripts/dev.mjs
