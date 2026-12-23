create extension if not exists pg_cron;
create extension if not exists pg_net;
create table public.radar (
 id boolean primary key default true check(id),
 next_at bigint not null default 0,
 snapshot jsonb,
 alerted text
);
alter table public.radar enable row level security;
revoke all on public.radar from public, anon, authenticated;
grant select,update on public.radar to service_role;
insert into public.radar default values;

select cron.schedule('radar-single','*/3 * * * *',$$
 select net.http_post(
   url:='https://jidaolfifimuntujuocs.supabase.co/functions/v1/radar',
   headers:=jsonb_build_object('x-cron',decrypted_secret,'Content-Type','application/json'),
   body:='{}'::jsonb,timeout_milliseconds:=30000
 ) from vault.decrypted_secrets where name='radar_cron'
 and exists(select from public.radar where next_at<=extract(epoch from now()));
$$);
