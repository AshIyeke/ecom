-- Not needed: emails are rendered when they are sent.
alter table public.notification_outbox drop column if exists rendered_subject, drop column if exists rendered_html;
