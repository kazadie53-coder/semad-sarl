begin;
create table if not exists public.erp_learning_courses(id integer primary key,title text not null,lesson text not null,questions jsonb not null,active boolean default true);
create table if not exists public.erp_learning_attempts(id uuid primary key default gen_random_uuid(),agent_id uuid not null references public.erp_agents(id),course_id integer not null references public.erp_learning_courses(id),score numeric not null,correction jsonb not null,created_at timestamptz default now());
create table if not exists public.erp_learning_certificates(id uuid primary key default gen_random_uuid(),agent_id uuid not null references public.erp_agents(id),course_id integer not null references public.erp_learning_courses(id),nom text not null,title text not null,issued_at timestamptz default now(),unique(agent_id,course_id));
alter table public.erp_learning_courses enable row level security;
alter table public.erp_learning_attempts enable row level security;
alter table public.erp_learning_certificates enable row level security;
drop policy if exists learning_attempt_read on public.erp_learning_attempts;
create policy learning_attempt_read on public.erp_learning_attempts for select to authenticated using(public.erp_agent_actif() and (agent_id=auth.uid() or public.erp_a_role('ADMIN')));
drop policy if exists learning_cert_read on public.erp_learning_certificates;
create policy learning_cert_read on public.erp_learning_certificates for select to authenticated using(public.erp_agent_actif() and (agent_id=auth.uid() or public.erp_a_role('ADMIN')));
grant select on public.erp_learning_attempts,public.erp_learning_certificates to authenticated;
revoke all on public.erp_learning_courses from anon,authenticated;
create or replace function public.erp_learning_catalogue() returns jsonb language sql stable security definer set search_path='' as $$ select coalesce(jsonb_agg(jsonb_build_object('id',id,'title',title,'lesson',lesson,'questions',(select jsonb_agg(q-'correct' order by ord) from jsonb_array_elements(questions) with ordinality as x(q,ord))) order by id),'[]'::jsonb) from public.erp_learning_courses where active and public.erp_agent_actif() $$;
create or replace function public.erp_learning_submit(p_course integer,p_answers jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare c record; q jsonb; i integer:=0; good integer:=0; chosen integer; total integer; score numeric; corrections jsonb:='[]'; cert uuid; agentname text;
begin
if not public.erp_agent_actif() then raise exception 'Compte inactif'; end if;
select * into c from public.erp_learning_courses where id=p_course and active;
if not found then raise exception 'Formation indisponible'; end if;
total:=jsonb_array_length(c.questions);
if total<1 or jsonb_typeof(p_answers)<>'array' or jsonb_array_length(p_answers)<>total then raise exception 'Questionnaire incomplet'; end if;
for q in select value from jsonb_array_elements(c.questions) loop
chosen:=(p_answers->>i)::integer;
if chosen is null or chosen<0 or chosen>=jsonb_array_length(q->'options') then raise exception 'Réponse invalide'; end if;
if chosen=(q->>'correct')::integer then good:=good+1; end if;
corrections:=corrections||jsonb_build_array(jsonb_build_object('question',q->>'question','answer',q->'options'->chosen,'correct',q->'options'->((q->>'correct')::integer),'ok',chosen=(q->>'correct')::integer));
i:=i+1;
end loop;
score:=100.0*good/total;
insert into public.erp_learning_attempts(agent_id,course_id,score,correction) values(auth.uid(),p_course,score,corrections);
if score>=90 then
select nom_complet into agentname from public.erp_agents where id=auth.uid();
insert into public.erp_learning_certificates(agent_id,course_id,nom,title) values(auth.uid(),p_course,agentname,c.title) on conflict(agent_id,course_id) do nothing;
select id into cert from public.erp_learning_certificates where agent_id=auth.uid() and course_id=p_course;
end if;
return jsonb_build_object('score',score,'correction',corrections,'certificate',cert);
end $$;
revoke all on function public.erp_learning_catalogue(),public.erp_learning_submit(integer,jsonb) from public;
grant execute on function public.erp_learning_catalogue(),public.erp_learning_submit(integer,jsonb) to authenticated;
commit;