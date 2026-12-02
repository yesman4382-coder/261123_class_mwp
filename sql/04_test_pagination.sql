-- =====================================================
-- (시험용) 페이지 넘김 확인하기
-- 메뉴 8개를 더 넣어 총 14개 → 1페이지 12개 + 2페이지 2개가 됩니다.
-- 사진은 이미 있는 사진을 돌려 씁니다.
-- =====================================================

-- [A] 시험 메뉴 8개 넣기
insert into menus (name, category, price, image_url, image_alt, description, sort_order) values
  ('Americano',          'Coffee',   4500, 'images/hand-drip-coffee.jpg',  '아메리카노',        '(시험용) 진하게 내린 에스프레소에 물을 더했어요.', 7),
  ('Vanilla Latte',      'Coffee',   5500, 'images/cafe-latte.jpg',        '바닐라 라떼',       '(시험용) 직접 끓인 바닐라 시럽을 넣은 라떼예요.', 8),
  ('Einspanner',         'Coffee',   6000, 'images/latte-with-cookie.jpg', '아인슈페너',        '(시험용) 진한 커피 위에 달콤한 크림을 올렸어요.', 9),
  ('Grapefruit Ade',     'Beverage', 5500, 'images/lemon-ade.jpg',         '자몽 에이드',       '(시험용) 자몽청에 탄산수를 더했어요.', 10),
  ('Milk Tea',           'Beverage', 5500, 'images/strawberry-latte.jpg',  '밀크티',            '(시험용) 홍차를 진하게 우려 우유와 섞었어요.', 11),
  ('Basque Cheesecake',  'Dessert',  6500, 'images/tiramisu.jpg',          '바스크 치즈케이크', '(시험용) 겉은 캐러멜처럼, 속은 촉촉한 치즈케이크예요.', 12),
  ('Scone',              'Dessert',  3500, 'images/latte-with-cookie.jpg', '스콘',              '(시험용) 버터 향이 진한 플레인 스콘이에요.', 13),
  ('Chocolate Cookie',   'Dessert',  3000, 'images/latte-with-cookie.jpg', '초코칩 쿠키',       '(시험용) 매일 아침 굽는 초코칩 쿠키예요.', 14);


-- [B] 확인이 끝나면 시험 메뉴 지우기 (이 부분만 복사해서 Run)
-- delete from menus where description like '(시험용)%';
