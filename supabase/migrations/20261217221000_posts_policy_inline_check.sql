-- Check photo URLs inline so the policy doesn't need the private schema.
drop policy if exists "partners post" on public.posts;
create policy "partners post" on public.posts for insert to authenticated with check (author_id = auth.uid() and public.is_student(auth.uid())
  and array_to_string(photos, ' ') ~ '^https://\S+( https://\S+)*$');
drop function if exists private.photos_ok(text[]);
revoke usage on schema private from authenticated;
