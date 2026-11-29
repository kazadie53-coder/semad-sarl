BEGIN;
ALTER TABLE public.erp_registres_departements ADD COLUMN IF NOT EXISTS donnees_metier jsonb NOT NULL DEFAULT '{}'::jsonb;
GRANT SELECT (donnees_metier), INSERT (donnees_metier), UPDATE (donnees_metier) ON public.erp_registres_departements TO authenticated;


CREATE TABLE IF NOT EXISTS public.erp_compta_ecritures (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 date_piece date NOT NULL,
 reference text NOT NULL,
 journal text NOT NULL CHECK (journal IN ('AC','VE','BQ','CA','OD')),
 libelle text NOT NULL,
 compte_debit text NOT NULL CHECK (compte_debit ~ '^[1-8][0-9]{1,9}$'),
 compte_credit text NOT NULL CHECK (compte_credit ~ '^[1-8][0-9]{1,9}$'),
 montant numeric(18,2) NOT NULL CHECK (montant > 0),
 devise text NOT NULL CHECK (devise IN ('USD','CDF')),
 auteur uuid NOT NULL DEFAULT auth.uid(),
 statut text NOT NULL DEFAULT 'Brouillon' CHECK (statut IN ('Brouillon','Validé')),
 valide_par uuid,
 valide_le timestamptz,
 CHECK (compte_debit <> compte_credit)
);
ALTER TABLE public.erp_compta_ecritures ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.erp_compta_acces() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT public.erp_agent_actif() AND (public.erp_a_role('ADMIN') OR public.erp_a_role('DG') OR public.erp_a_role('FINANCE'));
$$;
REVOKE ALL ON FUNCTION public.erp_compta_acces() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.erp_compta_acces() TO authenticated;
DROP POLICY IF EXISTS compta_lecture ON public.erp_compta_ecritures;
CREATE POLICY compta_lecture ON public.erp_compta_ecritures FOR SELECT TO authenticated USING (public.erp_compta_acces());
DROP POLICY IF EXISTS compta_creation ON public.erp_compta_ecritures;
CREATE POLICY compta_creation ON public.erp_compta_ecritures FOR INSERT TO authenticated WITH CHECK (public.erp_compta_acces() AND auteur=auth.uid() AND statut='Brouillon' AND valide_par IS NULL AND valide_le IS NULL);
REVOKE ALL ON public.erp_compta_ecritures FROM anon,authenticated;
GRANT SELECT ON public.erp_compta_ecritures TO authenticated;
GRANT INSERT (date_piece,reference,journal,libelle,compte_debit,compte_credit,montant,devise) ON public.erp_compta_ecritures TO authenticated;
CREATE OR REPLACE FUNCTION public.erp_compta_valider(p_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT coalesce(public.erp_agent_actif() AND (public.erp_a_role('DG') OR public.erp_a_role('ADMIN')),false) THEN RAISE EXCEPTION 'Validation non autorisée'; END IF;
 UPDATE public.erp_compta_ecritures SET statut='Validé',valide_par=auth.uid(),valide_le=now() WHERE id=p_id AND statut='Brouillon' AND auteur<>auth.uid();
 IF NOT FOUND THEN RAISE EXCEPTION 'Écriture indisponible ou auto-validation interdite'; END IF;
END; $$;
REVOKE ALL ON FUNCTION public.erp_compta_valider(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.erp_compta_valider(uuid) TO authenticated;
CREATE OR REPLACE VIEW public.erp_compta_grand_livre WITH (security_invoker=true) AS
 SELECT id,date_piece,reference,journal,libelle,devise,compte_debit AS compte,montant AS debit,0::numeric AS credit FROM public.erp_compta_ecritures WHERE statut='Validé'
 UNION ALL SELECT id,date_piece,reference,journal,libelle,devise,compte_credit,0::numeric,montant FROM public.erp_compta_ecritures WHERE statut='Validé';
CREATE OR REPLACE VIEW public.erp_compta_balance WITH (security_invoker=true) AS SELECT compte,devise,sum(debit) AS debit,sum(credit) AS credit,sum(debit-credit) AS solde FROM public.erp_compta_grand_livre GROUP BY compte,devise;
GRANT SELECT ON public.erp_compta_grand_livre,public.erp_compta_balance TO authenticated;

COMMIT;
SELECT 'Modules métiers et socle comptable installés' AS resultat;
