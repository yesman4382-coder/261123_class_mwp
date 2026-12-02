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
