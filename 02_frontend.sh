#!/data/data/com.termux/files/usr/bin/bash
set -e
cd "$(dirname "$0")/frontend"
sed -i 's#http://backend:8000#http://localhost:8000#; s#ws://backend:8000#ws://localhost:8000#' vite.config.ts
printf 'VITE_API_URL=http://localhost:8000/api/v1\nVITE_WS_URL=ws://localhost:8000/ws\n' > .env.local
npm install --legacy-peer-deps --no-audit --no-fund
echo "Frontend prêt."
