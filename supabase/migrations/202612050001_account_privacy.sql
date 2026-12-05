begin;
-- Each export is one database snapshot. Include only account fields suitable for download.
create or replace function public.export_my_account() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'version', 1, 'account_id', u.id, 'email', u.email, 'created_at', u.created_at,
    'profile', (select to_jsonb(p) from public.profiles p where p.id=u.id),
    'wardrobe', (select coalesce(jsonb_agg(w order by w.id),'[]') from public.wardrobe_items w where w.user_id=u.id),
    'photos', (select coalesce(jsonb_agg(to_jsonb(p) || jsonb_build_object('uploaded',exists(
        select 1 from storage.objects o where o.bucket_id='wardrobe-private' and o.name=p.path)) order by p.id),'[]')
        from public.wardrobe_photos p where p.user_id=u.id),
    'outfit_events', (select coalesce(jsonb_agg(e order by e.id),'[]') from public.outfit_events e where e.user_id=u.id),
    'purchase_checks', (select coalesce(jsonb_agg(c order by c.id),'[]') from public.purchase_checks c where c.user_id=u.id),
    'visual_usage', (select coalesce(jsonb_agg(v order by v.usage_day),'[]') from public.outfit_visual_usage v where v.user_id=u.id),
    'import_usage', (select coalesce(jsonb_agg(i order by i.usage_day),'[]') from public.outfit_import_usage i where i.user_id=u.id)
  ) from auth.users u where u.id=auth.uid();
$$;

-- Return a batch for removal through the Storage API. Only erase the identity once
-- every physical object is gone. FK/row locks serialize new reservations and uploads.
create or replace function public.delete_my_account(confirmation text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := auth.uid(); paths jsonb;
begin
  if confirmation is distinct from 'DELETE' or owner_id is null or not exists (
    select 1 from auth.sessions s where s.id=(auth.jwt()->>'session_id')::uuid
      and s.user_id=owner_id and s.created_at > now()-interval '15 minutes'
  ) then raise exception 'Fresh sign-in and confirmation required' using errcode='42501'; end if;
  perform 1 from auth.users where id=owner_id for update;
  if not found then raise exception 'Account unavailable'; end if;
  perform 1 from public.wardrobe_items where user_id=owner_id order by id for update;
  update public.wardrobe_photos set state='removing' where user_id=owner_id;
  update public.wardrobe_items set deleted_at=coalesce(deleted_at,now()), photo_id=null,
    status='stored', revision=revision+1 where user_id=owner_id and deleted_at is null;
  select jsonb_agg(name) into paths from (select name from storage.objects
    where bucket_id='wardrobe-private' and name like owner_id::text||'/%' order by name limit 100) batch;
  if paths is not null then return jsonb_build_object('paths',paths,'deleted',false); end if;
  delete from auth.users where id=owner_id;
  return jsonb_build_object('deleted',true);
end $$;
revoke all on function public.export_my_account(), public.delete_my_account(text) from public, anon;
grant execute on function public.export_my_account(), public.delete_my_account(text) to authenticated;
commit;
