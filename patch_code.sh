#!/usr/bin/env bash
# Corrige 4 blocages connus pour un test local (Termux / SQLite, sans PostGIS)
set -e
cd "$(dirname "$0")/backend"

# 1. apps/core/permissions.py manquant (importé par listings/views.py)
if [ ! -f apps/core/permissions.py ]; then
cat > apps/core/permissions.py <<'PYEOF'
from .pagination import IsOwnerOrReadOnly, IsOwner, IsVerifiedUser, IsAdminOrReadOnly  # noqa: F401
PYEOF
fi

# 2. imports relatifs cassés dans users/views/auth.py
sed -i -e 's/^from \.serializers import/from apps.users.serializers import/' \
       -e 's/^from \.models import/from apps.users.models import/' \
       -e 's/^from \.tasks import/from apps.users.tasks import/' \
       apps/users/views/auth.py

# 3. PostGIS indisponible sous Termux : PointField -> JSONField
sed -i '/^from django.contrib.gis.db import models as gis_models$/d' apps/listings/models.py
sed -i "s/gis_models.PointField(_('coordonnées GPS'), null=True, blank=True, srid=4326)/models.JSONField(_('coordonnées GPS'), null=True, blank=True)/" apps/listings/models.py

# 4. migrations écrites à la main : on les régénère proprement
find apps -path '*/migrations/0*.py' -delete
mkdir -p static logs media
echo "OK : correctifs appliqués"
