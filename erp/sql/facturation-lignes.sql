begin;
alter table public.erp_factures add column if not exists lignes jsonb;
alter table public.erp_factures add column if not exists telephone text;
alter table public.erp_factures add column if not exists civilite text;
grant insert(lignes,telephone,civilite) on public.erp_factures to authenticated;
create or replace function public.erp_facture_lignes() returns trigger language plpgsql set search_path='' as $$ declare l jsonb; t numeric:=0; q numeric; p numeric; begin
if new.lignes is null then return new; end if;
if jsonb_typeof(new.lignes)<>'array' or jsonb_array_length(new.lignes) not between 1 and 10 then raise exception 'Une à dix lignes requises'; end if;
for l in select value from jsonb_array_elements(new.lignes) loop
q:=(l->>'quantite')::numeric; p:=(l->>'prix')::numeric;
if coalesce(trim(l->>'designation'),'')='' or q is null or p is null or q<=0 or p<=0 then raise exception 'Ligne invalide'; end if;
t:=t+round(q*p,2);
end loop;
new.quantite:=1;new.prix:=t;new.objet:=new.lignes->0->>'designation';return new;
end $$;
drop trigger if exists facture_lignes on public.erp_factures;
create trigger facture_lignes before insert on public.erp_factures for each row execute function public.erp_facture_lignes();
commit;