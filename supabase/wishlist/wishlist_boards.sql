-- Table for yewonie.com/wishlist. Run it in Binder's Supabase project (papxxacxvgyppikcabsp), NOT in GO Desk's.
-- Only adds one table; nothing from Binder is changed. Safe to run again.
create table if not exists public.wishlist_boards (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id),
  constraint wishlist_boards_size check (octet_length(data::text) < 300000)
);
alter table public.wishlist_boards enable row level security;
drop policy if exists wishlist_boards_admin on public.wishlist_boards;
create policy wishlist_boards_admin on public.wishlist_boards for all to authenticated
  using (user_id = auth.uid() and exists (select 1 from public.binder_profiles p where p.id = auth.uid() and p.is_admin))
  with check (user_id = auth.uid() and exists (select 1 from public.binder_profiles p where p.id = auth.uid() and p.is_admin));
revoke all on public.wishlist_boards from anon;
grant select, insert, update, delete on public.wishlist_boards to authenticated;
notify pgrst, 'reload schema';
