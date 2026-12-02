-- =====================================================
-- MELLOW BEAN 메뉴 테이블 만들기
-- 사용법: Supabase > SQL Editor > New query 에 전체 복사 후 Run
-- (한 번만 실행하세요. 두 번 실행하면 "이미 있음" 오류가 납니다)
-- =====================================================

-- 1) 메뉴 표 만들기
--    현재 사이트의 메뉴 카드(사진, 종류, 이름, 가격)와 같은 구성입니다.
create table menus (
  id          bigint generated always as identity primary key,
  name        text    not null,           -- 메뉴 이름  (예: Cafe Latte)
  category    text    not null,           -- 종류      (예: Coffee)
  price       integer not null,           -- 가격, 숫자만 (예: 5000)
  image_url   text,                       -- 사진 주소  (예: images/cafe-latte.jpg)
  image_alt   text,                       -- 사진 설명
  sort_order  integer default 0,          -- 보여줄 순서 (작은 숫자가 먼저)
  is_visible  boolean default true,       -- 화면에 보일지 여부
  created_at  timestamptz default now()   -- 만든 시간 (자동)
);

-- 2) 보안 켜기 (기본으로 아무도 못 건드리게 잠금)
alter table menus enable row level security;

-- 3) 손님 누구나 "보이는 메뉴"는 읽을 수 있게 허용
create policy "누구나 메뉴 읽기"
  on menus for select
  using (is_visible = true);

-- 3-1) 사이트(손님)에게 표를 읽을 권한 주기
grant select on public.menus to anon, authenticated;

-- 4) 지금 사이트에 있는 메뉴 6개 넣기
insert into menus (name, category, price, image_url, image_alt, sort_order) values
  ('Hand Drip Coffee',  'Coffee',   6000, 'images/hand-drip-coffee.jpg',  '핸드드립 커피',                 1),
  ('Cafe Latte',        'Coffee',   5000, 'images/cafe-latte.jpg',        '라떼아트가 그려진 카페 라떼',    2),
  ('Latte With Cookie', 'Coffee',   6500, 'images/latte-with-cookie.jpg', '라떼와 초코칩 쿠키',             3),
  ('Strawberry Latte',  'Beverage', 6000, 'images/strawberry-latte.jpg',  '딸기를 올린 딸기 라떼',          4),
  ('Lemon Ade',         'Beverage', 5500, 'images/lemon-ade.jpg',         '줄무늬 빨대를 꽂은 레몬 에이드', 5),
  ('Tiramisu',          'Dessert',  6500, 'images/tiramisu.jpg',          '초콜릿 장식을 올린 티라미수',    6);
