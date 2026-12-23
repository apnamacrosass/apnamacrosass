-- Posts appear at once. The team can switch the check before publishing back on. Run after db/community_accounts.sql.
create table feed.setting (one boolean primary key default true check (one), review boolean not null default false);
insert into feed.setting default values;
alter table feed.setting enable row level security;
create function public.feed_review(k text, yes boolean default null) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if yes is not null and feed.boss(k) then update feed.setting set review = yes where one; end if; return (select s.review from feed.setting s);
end $$;
create or replace function public.feed_done(k text, id text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare p feed.person; s text;
begin
  select * into p from feed.person x where x.pub = feed.pubof(k); if p.pub is null or p.banned then return jsonb_build_object('no', 'This account cannot post.'); end if;
  if exists (select 1 from feed.file f where f.post = feed_done.id and not exists (select 1 from storage.objects s where s.bucket_id = 'feed' and s.name = f.path)) then return jsonb_build_object('no', 'A file did not arrive. Try again.'); end if;
  s := case when p.boss or p.trusted or not (select t.review from feed.setting t) then 'live' else 'wait' end;
  update feed.post o set state = s, okay = p.boss where o.id = feed_done.id and o.who = p.pub and o.state = 'new'; if not found then return jsonb_build_object('no', 'This post was not found.'); end if;
  return jsonb_build_object('state', s);
end $$;
revoke execute on function public.feed_review(text, boolean) from public, anon, authenticated;
grant execute on function public.feed_review(text, boolean) to anon, service_role;
