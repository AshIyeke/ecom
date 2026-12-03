-- OUD & ORIGIN · 10/10 · Reference rows every environment needs.
-- Shop settings, catalogue and sample data come from scripts/seed.ts (catalogue/*.json).

insert into public.locations (id, name, address, is_pickup_point, sells_in_store, sort) values
  ('warehouse', 'Stock room', null, false, false, 0),
  ('atelier', 'Ikoyi atelier', 'Awolowo Road, Ikoyi', true, true, 1)
on conflict (id) do nothing;

-- Message templates (store plan: Emails, SMS and WhatsApp).
-- Email carries the record; WhatsApp/SMS carry time-sensitive updates and stay
-- off until a provider is chosen (the outbox logs them as skipped).
insert into public.message_templates (key, name, audience, channels, subject, marketing, phase) values
  ('sign_in_code',          'Sign-in code',                        'customer', '{email,sms}',          'Your sign-in code', false, 1),
  ('welcome',               'Welcome',                             'customer', '{email}',              'Welcome to Oud & Origin', false, 1),
  ('newsletter_confirm',    'Newsletter: confirm subscription',    'customer', '{email}',              'Confirm your subscription', false, 1),
  ('awaiting_transfer',     'Order received, awaiting transfer',   'customer', '{email,whatsapp}',     'Your order is waiting for your transfer', false, 1),
  ('order_confirmed',       'Order confirmed',                     'customer', '{email,whatsapp}',     'Order confirmed', false, 1),
  ('order_packed',          'Order packed',                        'customer', '{email,whatsapp,sms}', 'Your order is packed', false, 1),
  ('out_for_delivery',      'Out for delivery',                    'customer', '{email,whatsapp,sms}', 'Your order is on its way', false, 1),
  ('order_delivered',       'Delivered',                           'customer', '{email,whatsapp,sms}', 'Delivered', false, 1),
  ('ready_to_collect',      'Ready to collect',                    'customer', '{email,whatsapp}',     'Ready to collect at the atelier', false, 1),
  ('order_cancelled',       'Order cancelled',                     'customer', '{email,whatsapp}',     'Your order has been cancelled', false, 1),
  ('refund_sent',           'Refund sent',                         'customer', '{email,whatsapp}',     'Your refund is on its way', false, 1),
  ('return_approved',       'Return approved',                     'customer', '{email}',              'Your return is approved', false, 1),
  ('return_received',       'Return received',                     'customer', '{email}',              'We have your return', false, 1),
  ('return_refunded',       'Return refunded',                     'customer', '{email}',              'Your return is refunded', false, 1),
  ('abandoned_bag',         'Abandoned bag',                       'customer', '{email,whatsapp}',     'Still thinking it over?', true, 1),
  ('back_in_stock',         'Back in stock',                       'customer', '{email,sms,whatsapp}', 'It''s back', false, 1),
  ('price_drop',            'Price drop',                          'customer', '{email,sms,whatsapp}', 'A saved perfume costs less', true, 1),
  ('review_request',        'Review request',                      'customer', '{email}',              'How is it wearing?', false, 1),
  ('discovery_follow_up',   'Discovery set follow-up',             'customer', '{email}',              'Which one did you love?', false, 1),
  ('contact_received',      'Contact form received',               'customer', '{email}',              'We have your message', false, 1),
  ('gift_sent',             'Gift on its way (recipient)',         'customer', '{email,whatsapp}',     'A gift is on its way to you', false, 2),
  ('gift_card_delivered',   'Gift card delivered',                 'customer', '{email,whatsapp}',     'You have a gift card', false, 2),
  ('atelier_booking',       'Atelier booking confirmation',        'customer', '{whatsapp,email}',     'Your atelier booking', false, 2),
  ('atelier_reminder',      'Atelier booking reminder',            'customer', '{whatsapp,email}',     'See you at the atelier', false, 2),
  ('staff_new_order',       'Staff: new order',                    'staff',    '{email,whatsapp}',     'New order', false, 1),
  ('staff_low_stock',       'Staff: low stock',                    'staff',    '{email}',              'Low stock', false, 1),
  ('staff_payment_mismatch','Staff: payment mismatch',             'staff',    '{email,whatsapp}',     'Payment needs a look', false, 1),
  ('staff_contact_message', 'Staff: new contact message',          'staff',    '{email}',              'New contact message', false, 1),
  ('staff_return_requested','Staff: return requested',             'staff',    '{email}',              'Return requested', false, 1)
on conflict (key) do nothing;

-- Phase 2 messages stay off until those features launch.
update public.message_templates set email_enabled = false where phase > 1;
