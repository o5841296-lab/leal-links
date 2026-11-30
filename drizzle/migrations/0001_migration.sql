create or replace function public.increment_views(_ids uuid[])
returns void language sql security definer set search_path = public as $$
  update public.listings set views = views + 1 where id = any(_ids) and status = 'active';
$$;
create or replace function public.increment_joins(_id uuid)
returns void language sql security definer set search_path = public as $$
  update public.listings set joins = joins + 1 where id = _id and status = 'active';
$$;
revoke execute on function public.increment_views(uuid[]) from public, anon, authenticated;
revoke execute on function public.increment_joins(uuid) from public, anon, authenticated;
grant execute on function public.increment_views(uuid[]) to service_role;
grant execute on function public.increment_joins(uuid) to service_role;