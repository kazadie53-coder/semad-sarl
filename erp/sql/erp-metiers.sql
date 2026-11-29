BEGIN;
ALTER TABLE public.erp_registres_departements ADD COLUMN IF NOT EXISTS donnees_metier jsonb NOT NULL DEFAULT '{}'::jsonb;
GRANT SELECT (donnees_metier), INSERT (donnees_metier), UPDATE (donnees_metier) ON public.erp_registres_departements TO authenticated;
COMMIT;
SELECT 'Champs métiers ERP installés' AS resultat;