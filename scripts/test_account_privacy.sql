\set ON_ERROR_STOP on
-- Disposable database after the wardrobe suite.
create table auth.sessions(id uuid primary key, user_id uuid references auth.users on delete cascade, created_at timestamptz);
create function auth.jwt() returns jsonb language sql stable as $$
 select jsonb_build_object('session_id', current_setting('request.jwt.claim.session_id',true))
$$;
alter table auth.users add column email text, add column created_at timestamptz default now();
\ir ../supabase/migrations/202612050001_account_privacy.sql
insert into auth.sessions values ('10000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001',now());
set role authenticated;
set request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';
set request.jwt.claim.session_id='10000000-0000-4000-8000-000000000001';
do $$ declare snapshot jsonb := public.export_my_account(); begin
 if snapshot->>'account_id' is distinct from auth.uid()::text or jsonb_array_length(snapshot->'wardrobe')=0
 or exists(select 1 from jsonb_array_elements(snapshot->'wardrobe') w where w->>'user_id' <> auth.uid()::text)
 then raise exception 'Export ownership or contents incorrect'; end if;
 begin perform public.delete_my_account(''); raise exception 'Confirmation missing'; exception when insufficient_privilege then null; end;
end $$;
reset role;
update auth.sessions set created_at=now()-interval '1 hour';
set role authenticated;
do $$ begin
 begin perform public.delete_my_account('DELETE'); raise exception 'Old session accepted'; exception when insufficient_privilege then null; end;
end $$;
reset role;
update auth.sessions set created_at=now();
insert into public.wardrobe_photos(id,item_id,user_id,path,state)
select '10000000-0000-4000-8000-000000000201',id,user_id,user_id||'/'||id||'/10000000-0000-4000-8000-000000000201.jpg','current'
from public.wardrobe_items where user_id=auth.uid() limit 1;
insert into storage.objects(bucket_id,name) select 'wardrobe-private',path from public.wardrobe_photos where id='10000000-0000-4000-8000-000000000201';
set role authenticated;
do $$ begin
 if not exists(select 1 from jsonb_array_elements(public.export_my_account()->'photos') p where (p->>'uploaded')::boolean) then raise exception 'Missing photo export'; end if;
 if public.delete_my_account('DELETE')->>'deleted' is distinct from 'false' then raise exception 'Deleted before storage cleanup'; end if;
end $$;
delete from storage.objects where bucket_id='wardrobe-private';
do $$ begin
 if public.delete_my_account('DELETE')->>'deleted' is distinct from 'true' then raise exception 'Deletion incomplete'; end if;
end $$;
reset role;
do $$ begin
 if exists(select from auth.users where id=auth.uid()) or exists(select from public.wardrobe_items where user_id=auth.uid())
 or exists(select from public.wardrobe_photos where user_id=auth.uid()) or exists(select from public.outfit_events where user_id=auth.uid())
 or not exists(select from auth.users where id='00000000-0000-4000-8000-000000000002')
 then raise exception 'Account deletion isolation failed'; end if;
 if has_function_privilege('anon','public.export_my_account()','execute') or has_function_privilege('anon','public.delete_my_account(text)','execute')
 then raise exception 'Anonymous access allowed'; end if;
end $$;
