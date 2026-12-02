BEGIN;
CREATE TABLE IF NOT EXISTS public.erp_learning_resources(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),title text NOT NULL,description text NOT NULL DEFAULT '',url text NOT NULL CHECK(url ~ '^https://'),active boolean NOT NULL DEFAULT true);
ALTER TABLE public.erp_learning_resources ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.erp_learning_resources FROM anon,authenticated;
GRANT SELECT ON public.erp_learning_resources TO authenticated;
DROP POLICY IF EXISTS learning_resource_read ON public.erp_learning_resources;
CREATE POLICY learning_resource_read ON public.erp_learning_resources FOR SELECT TO authenticated USING(public.erp_agent_actif() AND (active OR public.erp_a_role('ADMIN')));
CREATE OR REPLACE FUNCTION public.erp_learning_admin() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$ SELECT coalesce(public.erp_agent_actif() AND public.erp_a_role('ADMIN'),false) $$;
CREATE OR REPLACE FUNCTION public.erp_learning_admin_courses() RETURNS SETOF public.erp_learning_courses LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ BEGIN IF NOT public.erp_learning_admin() THEN RAISE EXCEPTION 'Accès refusé'; END IF; RETURN QUERY SELECT * FROM public.erp_learning_courses ORDER BY id; END $$;
CREATE OR REPLACE FUNCTION public.erp_learning_save_course(p_id integer,p_title text,p_lesson text,p_questions jsonb,p_active boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE q jsonb; n integer;
BEGIN
IF NOT public.erp_learning_admin() THEN RAISE EXCEPTION 'Accès refusé'; END IF;
IF coalesce(trim(p_title),'')='' OR coalesce(trim(p_lesson),'')='' OR p_active IS NULL OR jsonb_typeof(p_questions) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Contenu incomplet'; END IF;
IF jsonb_array_length(p_questions)<1 THEN RAISE EXCEPTION 'Questionnaire vide'; END IF;
FOR q IN SELECT value FROM jsonb_array_elements(p_questions) LOOP
IF coalesce(trim(q->>'question'),'')='' OR jsonb_typeof(q->'options') IS DISTINCT FROM 'array' OR coalesce(q->>'correct','') !~ '^[0-9]+$' THEN RAISE EXCEPTION 'Question invalide'; END IF;
IF coalesce(q->>'type','QCM') IN ('QCM','Mise en situation') AND jsonb_array_length(q->'options')<>5 THEN RAISE EXCEPTION 'Un QCM ou une mise en situation doit comporter exactement cinq propositions'; END IF;
IF coalesce(q->>'type','QCM')='Vrai/Faux' AND (jsonb_array_length(q->'options')<>2 OR q->'options'<>'["Vrai","Faux"]'::jsonb) THEN RAISE EXCEPTION 'Une question Vrai/Faux doit comporter les choix Vrai et Faux'; END IF;
IF coalesce(q->>'type','QCM') NOT IN ('QCM','Mise en situation','Vrai/Faux') THEN RAISE EXCEPTION 'Type de question invalide'; END IF;
IF (q->>'correct')::integer>=jsonb_array_length(q->'options') THEN RAISE EXCEPTION 'Réponse invalide'; END IF;
END LOOP;
LOCK TABLE public.erp_learning_courses IN SHARE ROW EXCLUSIVE MODE;
IF p_id IS NULL THEN SELECT coalesce(max(id),0)+1 INTO n FROM public.erp_learning_courses; INSERT INTO public.erp_learning_courses VALUES(n,p_title,p_lesson,p_questions,p_active);
ELSE UPDATE public.erp_learning_courses SET title=p_title,lesson=p_lesson,questions=p_questions,active=p_active WHERE id=p_id; IF NOT FOUND THEN RAISE EXCEPTION 'Formation introuvable'; END IF; END IF;
END $$;
CREATE OR REPLACE FUNCTION public.erp_learning_save_resource(p_id uuid,p_title text,p_description text,p_url text,p_active boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ BEGIN
IF NOT public.erp_learning_admin() THEN RAISE EXCEPTION 'Accès refusé'; END IF;
IF coalesce(trim(p_title),'')='' THEN RAISE EXCEPTION 'Titre requis'; END IF;
IF p_id IS NULL THEN INSERT INTO public.erp_learning_resources(title,description,url,active) VALUES(p_title,p_description,p_url,p_active);
ELSE UPDATE public.erp_learning_resources SET title=p_title,description=p_description,url=p_url,active=p_active WHERE id=p_id; END IF;
END $$;
REVOKE ALL ON FUNCTION public.erp_learning_admin(),public.erp_learning_admin_courses(),public.erp_learning_save_course(integer,text,text,jsonb,boolean),public.erp_learning_save_resource(uuid,text,text,text,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.erp_learning_admin(),public.erp_learning_admin_courses(),public.erp_learning_save_course(integer,text,text,jsonb,boolean),public.erp_learning_save_resource(uuid,text,text,text,boolean) TO authenticated;
NOTIFY pgrst,'reload schema';
COMMIT;
SELECT 'Administration et bibliothèque installées' AS resultat;