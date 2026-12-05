-- Emails from the Figma Emails page that had no template row yet:
-- the newsletter welcome (after the confirm link) and the team invite (staff added in admin).
insert into public.message_templates (key, name, audience, channels, subject, marketing, phase) values
  ('newsletter_welcome', 'Newsletter: welcome',  'customer', '{email}', 'You''re on the list', false, 1),
  ('team_invite',        'Staff: team invite',   'staff',    '{email}', 'You''re on the team', false, 1)
on conflict (key) do nothing;
