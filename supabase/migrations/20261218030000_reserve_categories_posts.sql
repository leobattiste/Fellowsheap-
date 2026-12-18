-- /categories and /posts are app pages, so they can't be usernames.
alter table public.profiles drop constraint if exists profiles_username_not_reserved;
alter table public.profiles add constraint profiles_username_not_reserved check (username is null or username not in
  ('admin','api','bookings','categories','dashboard','explore','feed','help','legal','messages','notifications','p','partners','posts','profile','reset-password','sentry-tunnel','service','sign-in','students','u','welcome','settings','about','s','search')) not valid;
