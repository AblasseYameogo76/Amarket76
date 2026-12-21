#!/data/data/com.termux/files/usr/bin/bash
set -e
cd "$(dirname "$0")"
echo "[1/5] Paquets Termux"
pkg update -y
pkg install -y python python-pillow nodejs
echo "[2/5] Correctifs du code"
bash patch_code.sh
cd backend
echo "[3/5] Environnement Python"
python -m venv --system-site-packages venv
. venv/bin/activate
pip install --upgrade pip
pip install -r requirements-termux.txt
echo "[4/5] Fichier .env"
if [ ! -f .env ]; then
  KEY=$(python -c "import secrets;print(secrets.token_urlsafe(50))")
  printf 'DEBUG=True\nSECRET_KEY=%s\nALLOWED_HOSTS=*\nCORS_ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000\n' "$KEY" > .env
fi
echo "[5/5] Base de données"
export DJANGO_SETTINGS_MODULE=config.settings_local
python manage.py check
python manage.py makemigrations
python manage.py migrate
python manage.py seed_categories
python manage.py seed_geo
python manage.py seed_plans
echo "Backend prêt. Créez un admin : cd backend && . venv/bin/activate && DJANGO_SETTINGS_MODULE=config.settings_local python manage.py createsuperuser"
