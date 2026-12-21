-- ============================================================
-- AES MARKET — Initialisation base de données PostgreSQL
-- Exécuté automatiquement par Docker au premier démarrage
-- ============================================================

-- Extension géospatiale (PostGIS) — requise pour les champs location
CREATE EXTENSION IF NOT EXISTS postgis;

-- Extension UUID natif
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Extension pour la recherche full-text optimisée
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Extension pour les statistiques de performance
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;

-- Message de confirmation
DO $$
BEGIN
    RAISE NOTICE 'AES Market — Extensions PostgreSQL initialisées avec succès.';
END $$;
