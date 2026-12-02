-- =====================================================
-- 찜한 메뉴 표 만들기 (마이페이지용)
-- 사용법: Supabase > SQL Editor > New query 에 전체 복사 후 Run (한 번만)
-- =====================================================

-- 1) 누가(user_id) 어떤 메뉴(menu_id)를 찜했는지 저장
--    회원이나 메뉴가 삭제되면 찜도 함께 지워집니다.
create table public.favorites (
  user_id    uuid   not null default auth.uid() references auth.users (id) on delete cascade,
  menu_id    bigint not null references public.menus (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, menu_id)          -- 같은 메뉴를 두 번 찜할 수 없음
);

-- 2) 보안 켜기
alter table public.favorites enable row level security;

-- 3) 로그인한 회원이 "자기 찜"만 보고, 넣고, 지울 수 있게
create policy "내 찜 보기"
  on public.favorites for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "내 찜 넣기"
  on public.favorites for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "내 찜 지우기"
  on public.favorites for delete to authenticated
  using ((select auth.uid()) = user_id);

-- 4) 로그인한 회원에게만 사용 권한 주기 (손님은 불가)
revoke all on public.favorites from anon, authenticated;
grant select, insert, delete on public.favorites to authenticated;
-- =====================================================
-- 회원 탈퇴 기능 만들기 (마이페이지용)
-- 사용법: Supabase > SQL Editor > New query 에 전체 복사 후 Run
-- (06 파일을 먼저 실행하세요. 이 파일은 여러 번 실행해도 괜찮습니다)
--
-- 이 SQL 은 기능을 "만들기"만 합니다. 실행해도 회원이 지워지지 않아요.
-- =====================================================

-- 1) 로그인한 회원이 "자기 계정만" 지우는 기능
--    지울 대상을 밖에서 받지 않고 로그인 정보(auth.uid())로만 정하므로
--    다른 사람의 계정은 지울 수 없습니다.
--    찜한 메뉴는 06 파일의 on delete cascade 로 함께 지워집니다.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception '로그인이 필요합니다';
  end if;

  delete from auth.users where id = auth.uid();
end;
$$;

-- 2) 로그인한 회원만 쓸 수 있게 (손님은 불가)
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- 3) 사이트가 새 기능을 바로 알아보게
notify pgrst, 'reload schema';
-- =====================================================
-- 스탬프 만들기 (한 번만 실행)
-- 스탬프 10개 = 음료 1잔 무료
-- 손님은 자기 스탬프를 보기만 하고, 직원만 바꿀 수 있습니다.
-- =====================================================

-- 1) 직원 명단
create table public.staff (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 2) 손님 스탬프 카드 (code = 직원에게 보여줄 6자리 번호)
create table public.stamp_cards (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  code       text not null unique,
  count      integer not null default 0 check (count >= 0),
  created_at timestamptz not null default now()
);

-- 3) 누가 언제 바꿨는지 남기는 기록
create table public.stamp_logs (
  request_id uuid primary key,             -- 같은 요청이 두 번 저장되지 않게
  user_id    uuid not null references auth.users (id) on delete cascade,
  staff_id   uuid references auth.users (id) on delete set null,
  action     text not null check (action in ('earn', 'cancel', 'redeem')),
  amount     integer not null,
  created_at timestamptz not null default now()
);

-- 4) 세 표 모두 잠금: 사이트에서 직접 읽거나 고칠 수 없고,
--    아래 기능을 통해서만 사용할 수 있습니다.
alter table public.staff       enable row level security;
alter table public.stamp_cards enable row level security;
alter table public.stamp_logs  enable row level security;
revoke all on public.staff, public.stamp_cards, public.stamp_logs from anon, authenticated;

-- 5) 내 스탬프 보기 (카드가 없으면 새로 만듦)
create or replace function public.my_stamp_card()
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text;
  v_count integer;
begin
  if auth.uid() is null then
    raise exception 'login required';
  end if;

  loop
    select c.code, c.count into v_code, v_count
      from public.stamp_cards c where c.user_id = auth.uid();
    exit when found;
    -- 번호가 겹치면 아무것도 넣지 않고 다른 번호로 다시 시도
    insert into public.stamp_cards (user_id, code)
      values (auth.uid(), lpad(floor(random() * 1000000)::int::text, 6, '0'))
      on conflict do nothing;
  end loop;

  return json_build_object(
    'code', v_code,
    'count', v_count,
    'is_staff', exists (select 1 from public.staff s where s.user_id = auth.uid())
  );
end;
$$;

-- 6) (직원용) 손님 번호로 찾기
create or replace function public.staff_find_card(p_code text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_result json;
begin
  if not exists (select 1 from public.staff s where s.user_id = auth.uid()) then
    raise exception 'staff only' using errcode = '42501';
  end if;

  select json_build_object(
      'code', c.code,
      'count', c.count,
      'nickname', coalesce(nullif(u.raw_user_meta_data ->> 'nickname', ''), '회원'))
    into v_result
    from public.stamp_cards c join auth.users u on u.id = c.user_id
    where c.code = p_code;
  return v_result;   -- 없는 번호면 null
end;
$$;

-- 7) (직원용) 적립 / 적립 취소 / 무료 음료 사용
create or replace function public.staff_change_stamps(
  p_code text, p_action text, p_amount integer, p_request_id uuid)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_count integer;
  v_change integer;
begin
  if not exists (select 1 from public.staff s where s.user_id = auth.uid()) then
    raise exception 'staff only' using errcode = '42501';
  end if;

  -- 두 직원이 동시에 눌러도 차례대로 처리
  select c.user_id, c.count into v_user, v_count
    from public.stamp_cards c where c.code = p_code for update;
  if not found then
    raise exception 'card not found' using errcode = 'P0002';
  end if;

  -- 이미 처리한 요청이면 또 바꾸지 않음
  if exists (select 1 from public.stamp_logs l where l.request_id = p_request_id) then
    return json_build_object('count', v_count);
  end if;

  if p_action = 'earn' and p_amount between 1 and 10 then
    v_change := p_amount;
  elsif p_action = 'cancel' then
    v_change := -1;
  elsif p_action = 'redeem' then
    v_change := -10;
  else
    raise exception 'invalid request' using errcode = '22023';
  end if;

  if v_count + v_change < 0 then
    raise exception 'not enough stamps' using errcode = '23514';
  end if;

  update public.stamp_cards set count = count + v_change
    where user_id = v_user returning count into v_count;
  insert into public.stamp_logs (request_id, user_id, staff_id, action, amount)
    values (p_request_id, v_user, auth.uid(), p_action, v_change);

  return json_build_object('count', v_count);
end;
$$;

-- 8) 로그인한 사람만 부를 수 있게 (직원 확인은 기능 안에서 한 번 더 함)
revoke all on function public.my_stamp_card() from public, anon, authenticated;
revoke all on function public.staff_find_card(text) from public, anon, authenticated;
revoke all on function public.staff_change_stamps(text, text, integer, uuid) from public, anon, authenticated;
grant execute on function public.my_stamp_card() to authenticated;
grant execute on function public.staff_find_card(text) to authenticated;
grant execute on function public.staff_change_stamps(text, text, integer, uuid) to authenticated;

notify pgrst, 'reload schema';
