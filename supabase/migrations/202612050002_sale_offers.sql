begin;
create table if not exists public.sale_offers (
  retailer text not null,
  product_key text not null,
  name text not null,
  brand text not null,
  category text not null,
  colour text not null,
  sizes text[] not null,
  pairs_with_categories text[] not null,
  price_eur numeric(10,2) not null check (price_eur>0),
  original_eur numeric(10,2) not null check (original_eur>price_eur),
  product_url text not null check (product_url like 'https://%'),
  checked_at timestamptz not null,
  primary key (retailer,product_key)
);
alter table public.sale_offers enable row level security;
revoke all on public.sale_offers from public, anon, authenticated;
grant select,insert,update,delete on public.sale_offers to service_role;
create or replace function public.my_sale_matches(retailers text[], min_discount numeric, max_price numeric)
returns table(retailer text,product_key text,name text,product_url text,price_eur numeric,discount int,checked_at timestamptz,matched_size text,pairing text)
language sql stable security definer set search_path='' as $$
  select o.retailer,o.product_key,o.name,o.product_url,o.price_eur,
    floor(100*(1-o.price_eur/o.original_eur))::int,o.checked_at,s.size,p.name
  from public.sale_offers o
  cross join lateral (
    select w.size from public.wardrobe_items w where w.user_id=auth.uid() and w.deleted_at is null
      and lower(w.brand)=lower(o.brand) and lower(w.category)=lower(o.category)
      and lower(trim(w.size)) not in ('','unknown') and exists(select from unnest(o.sizes) z where lower(trim(z))=lower(trim(w.size)))
    order by w.id limit 1
  ) s
  cross join lateral (
    select w.name from public.wardrobe_items w where w.user_id=auth.uid() and w.deleted_at is null
      and w.status='available' and w.category=any(o.pairs_with_categories) and w.category<>o.category
    order by w.id limit 1
  ) p
  where o.retailer=any(retailers) and o.price_eur<=max_price and min_discount between 0 and 100
    and 100*(1-o.price_eur/o.original_eur)>=min_discount and o.checked_at between now()-interval '24 hours' and now()
    and not exists(select from public.wardrobe_items w where w.user_id=auth.uid() and w.deleted_at is null
      and lower(w.category)=lower(o.category) and lower(w.primary_colour)=lower(o.colour))
  order by 6 desc,o.price_eur,o.retailer,o.product_key limit 50;
$$;
revoke all on function public.my_sale_matches(text[],numeric,numeric) from public,anon;
grant execute on function public.my_sale_matches(text[],numeric,numeric) to authenticated;
commit;
