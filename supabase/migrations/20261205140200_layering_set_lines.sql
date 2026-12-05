-- One-line reason for each pair, as the journal shows it (Figma 304:1587, 304:1600).
update public.bundles set description = 'Vanilla rounds off the smoke' where slug = 'vanilla-smoked' and description is null;
update public.bundles set description = 'Cherry brightens the leather' where slug = 'cherry-leather' and description is null;
