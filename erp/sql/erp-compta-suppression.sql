BEGIN;
CREATE OR REPLACE FUNCTION public.erp_compta_supprimer_brouillon(p_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT coalesce(public.erp_compta_acces(),false) THEN RAISE EXCEPTION 'Accès refusé'; END IF;
 DELETE FROM public.erp_compta_ecritures WHERE id=p_id AND statut='Brouillon' AND (auteur=auth.uid() OR public.erp_a_role('DG') OR public.erp_a_role('ADMIN'));
 IF NOT FOUND THEN RAISE EXCEPTION 'Brouillon indisponible ou suppression non autorisée'; END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.erp_compta_supprimer_brouillon(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.erp_compta_supprimer_brouillon(uuid) TO authenticated;
NOTIFY pgrst, 'reload schema';
COMMIT;
SELECT 'Suppression sécurisée des brouillons installée' AS resultat;