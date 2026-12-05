-- Journal (Figma Storefront 303:1503 / 304:1516): the guide fields the design shows,
-- and the three guides.

alter table public.journal_posts
  add column if not exists topic text,                        -- 'Layering', 'Oud', 'Heat and wear'
  add column if not exists intro text,                        -- first paragraph of the article
  add column if not exists steps jsonb not null default '[]', -- [{ "title": "...", "text": "..." }]
  add column if not exists quote text,                        -- peach pull quote
  add column if not exists bundle_slugs text[] not null default '{}', -- "The pairs we sell"
  add column if not exists read_minutes smallint,
  add column if not exists card_image_url text,               -- photo on the journal index
  add column if not exists featured boolean not null default false,
  add column if not exists sort smallint not null default 0;

-- Product ids in the order given.
create or replace function pg_temp.ids(slugs text[]) returns uuid[] language sql as $$
  select coalesce(array_agg(p.id order by array_position(slugs, p.slug)), '{}') from public.products p where p.slug = any (slugs)
$$;

insert into public.journal_posts
  (slug, title, lead, topic, intro, steps, quote, bundle_slugs, product_ids, read_minutes, hero_image_url, card_image_url, featured, sort, author, status, published_at, seo_title, seo_description)
values
(
  'how-to-layer-a-mist-and-a-perfume',
  'How to layer a mist and a perfume',
  'A body mist under a perfume makes the perfume last longer and wear softer. Here is the order, the amounts, and the two pairs we sell as sets.',
  'Layering',
  'Most perfumes fade fastest on dry skin, and Lagos air-conditioning dries skin out. A mist gives the perfume something to hold on to. Done in the right order, the two read as one scent rather than two fighting for attention.',
  '[
    {"title": "Start with the mist", "text": "Spray the mist over your arms, neck and chest straight after a shower, while the skin is still a little damp. Two to four sprays is enough."},
    {"title": "Give it a minute", "text": "Let the mist dry down for about a minute. Spraying perfume onto wet mist dilutes it, and the opening notes disappear."},
    {"title": "Perfume on pulse points", "text": "One spray on each side of the neck and one on the inside of a wrist. Do not rub your wrists together; it breaks up the top notes."},
    {"title": "Match warm to warm", "text": "Sweet mists sit best under warm or smoky perfumes. Vanilla rounds off smoke; cherry brightens leather. A fresh perfume over a sweet mist tends to clash."}
  ]'::jsonb,
  'Mist first, perfume second, and never the other way round.',
  '{vanilla-smoked,cherry-leather}',
  pg_temp.ids('{kayali--vanilla-28--body-mist,kayali--lovefest-burning-cherry-48--body-mist,smoked-agarwood-07,leather-atlas-02}'),
  6, '/images/about/attar.jpg', null, true, 1, 'The atelier', 'published', '2026-11-20 09:00+01',
  'How to layer a body mist and a perfume',
  'The order, the amounts and the pairs that work: a short guide to layering a body mist under a perfume, from our Ikoyi atelier.'
),
(
  'oud-101',
  'Oud 101: what agarwood is and how it smells',
  'Where oud comes from, why it costs what it does, and how to tell a smoky oud from a sweet one.',
  'Oud',
  'Oud is the resin-soaked heartwood of the Aquilaria tree, and the oil distilled from it. It is one of the oldest materials in perfume, and one of the easiest to misunderstand: two ouds can smell nothing alike.',
  '[
    {"title": "It starts with a wound", "text": "Healthy Aquilaria wood smells of almost nothing. When the tree is wounded or infected, it fills the damaged wood with a dark, fragrant resin to protect itself. That resin-soaked wood is agarwood."},
    {"title": "Why it costs what it does", "text": "Only some trees ever form the resin, and it takes years. Distilling the oil takes days and a great deal of wood for a small amount of oil, which is why good oud is priced by the gram."},
    {"title": "Where it grows changes the smell", "text": "Oud from Assam, in India, tends to be smoky and animalic, like leather and a dying fire. Oud from Cambodia tends to be softer and fruitier. Our Smoked Agarwood | 07 is from an Assam harvest; Cambodi Rain | 11 is from Pursat, in Cambodia."},
    {"title": "Try it on skin, slowly", "text": "Oud opens loud and settles over the first hour. Smell it on your own skin rather than on paper, and give it until the evening before you decide. A sample is the cheapest way to do that."}
  ]'::jsonb,
  'Healthy agarwood smells of almost nothing. The scent is the tree''s answer to a wound.',
  '{}',
  pg_temp.ids('{smoked-agarwood-07,cambodi-rain-11,tom-ford--oud-wood}'),
  5, '/images/families/oud-smoky.jpg', '/images/families/oud-smoky.jpg', false, 2, 'The atelier', 'published', '2026-11-12 09:00+01',
  'Oud 101: what agarwood is and how it smells',
  'Where oud comes from, why it costs what it does, and how to tell a smoky Assam oud from a softer Cambodian one.'
),
(
  'perfume-for-lagos-heat',
  'Perfume for Lagos heat',
  'How heat and humidity change a scent, where to spray so it lasts, and which families stay fresh past noon.',
  'Heat and wear',
  'Warm skin carries a scent further and burns through it faster. In Lagos that means a perfume can feel loud at nine and gone by one. A few habits keep it closer to how it smelled in the shop.',
  '[
    {"title": "Heat makes it louder, then shorter", "text": "Warm skin pushes a scent off faster: it projects more in the first hour and fades sooner. Two sprays you can barely smell on yourself are usually plenty for everyone around you."},
    {"title": "Spray where it stays cooler", "text": "The inside of the elbows, the back of the neck under the hair, and clothes all hold a scent longer than wrists in the sun. Test fabric on a hidden spot first; some oils mark."},
    {"title": "Give it something to hold", "text": "Perfume lasts longer on moisturised skin. An unscented lotion works; a matching body mist works better."},
    {"title": "Choose the family for the hour", "text": "Fresh and woody scents (citrus, vetiver, cedar) stay clean in humidity. Heavy sweet ambers can turn cloying at midday; keep them for the evening and air-conditioned rooms."},
    {"title": "Keep the bottle out of the car", "text": "Heat and light break perfume down. Store bottles in a drawer, away from windows, and never leave one in a parked car."}
  ]'::jsonb,
  'In the heat, two sprays you can barely smell beat six that everyone else can.',
  '{}',
  pg_temp.ids('{creed--aventus,byredo--bal-dafrique,amber-meridian-03}'),
  4, '/images/about/designer-flacon.jpg', '/images/about/designer-flacon.jpg', false, 3, 'The atelier', 'published', '2026-11-05 09:00+01',
  'Perfume for Lagos heat: how to make a scent last',
  'How heat and humidity change a perfume, where to spray so it lasts, and which scent families stay fresh past noon.'
)
on conflict (slug) do nothing;
