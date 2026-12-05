-- Featured guide card on /journal shows the Burning Cherry mist (Figma 303:1546).
update public.journal_posts j
set card_image_url = (
  select pi.url from public.product_images pi join public.products p on p.id = pi.product_id
  where p.slug = 'kayali--lovefest-burning-cherry-48--body-mist' order by pi.sort limit 1
)
where j.slug = 'how-to-layer-a-mist-and-a-perfume' and j.card_image_url is null;
