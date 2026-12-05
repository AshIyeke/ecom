-- Designer 2 ml samples for "Pick your own five" (Figma Discovery 263:1330 shows Tom Ford Oud Wood,
-- Creed Aventus, Parfums de Marly Layton and Byredo Bal d'Afrique as "Designer · 2 ml").
-- Sample data: decanted in the atelier, priced like our own samples (settings.samples.paid_sample_ngn).
-- Stock goes in only through stock_movements (reason 'decanted').

with picks(slug, sku) as (
  values
    ('tom-ford--oud-wood', 'TOM-FO-OUD-WOOD-2ML'),
    ('creed--aventus', 'CREED-AVENTUS-2ML'),
    ('parfums-de-marly--layton', 'PARFUM-LAYTON-2ML'),
    ('byredo--bal-dafrique', 'BYREDO-BAL-DAFRIQUE-2ML')
),
price as (
  select coalesce((value->>'paid_sample_ngn')::int, 7500) ngn from public.settings where key = 'samples'
  union all select 7500 limit 1
)
insert into public.variants (product_id, sku, size_ml, label, price_ngn, is_sample, reorder_point, sort, status)
select p.id, k.sku, 2, '2 ml sample', (select ngn from price), true, 5, 99, 'published'
from picks k join public.products p on p.slug = k.slug
on conflict (sku) do nothing;

insert into public.stock_movements (variant_id, location_id, qty, reason, note)
select v.id, 'warehouse', 20, 'decanted', 'Designer samples for discovery sets (sample data)'
from public.variants v
where v.sku in ('TOM-FO-OUD-WOOD-2ML', 'CREED-AVENTUS-2ML', 'PARFUM-LAYTON-2ML', 'BYREDO-BAL-DAFRIQUE-2ML')
  and not exists (select 1 from public.stock_movements m where m.variant_id = v.id);
