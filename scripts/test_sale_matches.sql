\set ON_ERROR_STOP on
\ir ../supabase/migrations/202612050002_sale_offers.sql
begin;
insert into auth.users(id) values ('30000000-0000-4000-8000-000000000001'),('30000000-0000-4000-8000-000000000002');
set request.jwt.claim.sub='30000000-0000-4000-8000-000000000001';
insert into public.wardrobe_items(user_id,name,category,brand,size,primary_colour) values
(auth.uid(),'Owned white shirt','shirts','NEXT','M','white'),(auth.uid(),'Tan trousers','trousers','NEXT','32','tan');
insert into public.sale_offers values ('NEXT','fixture','Sale shirt','NEXT','shirts','blue',array['M'],array['trousers'],30,50,'https://www.next.ie/example',now());
set role authenticated;
do $$ begin
 if (select count(*) from public.my_sale_matches(array['NEXT'],40,30))<>1 then raise exception 'Missing eligible offer'; end if;
 if exists(select from public.my_sale_matches(array['NEXT'],41,30)) or exists(select from public.my_sale_matches(array['NEXT'],40,29)) then raise exception 'Sale threshold failed'; end if;
end $$;
set request.jwt.claim.sub='30000000-0000-4000-8000-000000000002';
do $$ begin
 if exists(select from public.my_sale_matches(array['NEXT'],0,100)) then raise exception 'Shared wardrobe match'; end if;
end $$;
reset role;
set request.jwt.claim.sub='30000000-0000-4000-8000-000000000001';
update public.sale_offers set checked_at=now()-interval '25 hours';
do $$ begin
 if exists(select from public.my_sale_matches(array['NEXT'],0,100)) then raise exception 'Stale sale exposed'; end if;
end $$;
rollback;
