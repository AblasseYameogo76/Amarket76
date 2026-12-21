#!/data/data/com.termux/files/usr/bin/bash
cd "$(dirname "$0")/backend"
. venv/bin/activate
export DJANGO_SETTINGS_MODULE=config.settings_local
python manage.py runserver 0.0.0.0:8000
