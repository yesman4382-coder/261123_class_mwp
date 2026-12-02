-- =====================================================
-- 메뉴 관리용 SQL 모음
-- 사용법: 필요한 부분만 복사해서 SQL Editor 에 붙여넣고 Run
--        (따옴표 안의 이름·숫자만 바꿔서 쓰면 됩니다)
-- 사이트는 새로고침만 하면 바로 바뀐 메뉴가 보입니다.
-- =====================================================


-- [보기] 전체 메뉴를 순서대로 보기
select * from menus order by sort_order;


-- [추가] 새 메뉴 넣기
--   name        : 메뉴 이름
--   category    : 종류 (Coffee / Beverage / Dessert 등)
--   price       : 가격 (숫자만, 쉼표 없이)
--   image_url   : 사진 주소 (images 폴더에 사진을 넣고 'images/파일이름.jpg')
--   image_alt   : 사진 설명 (눈이 불편한 분을 위한 글)
--   description : 메뉴를 눌렀을 때 팝업에 나오는 설명
--   sort_order  : 보여줄 순서 (작은 숫자가 먼저)
insert into menus (name, category, price, image_url, image_alt, description, sort_order)
values (
  'Vanilla Latte',
  'Coffee',
  5500,
  'images/vanilla-latte.jpg',
  '바닐라 라떼',
  '직접 끓인 바닐라 시럽을 넣어 은은하게 달콤한 라떼입니다.',
  7
);


-- [가격 변경] Cafe Latte 가격을 5,500원으로
update menus set price = 5500 where name = 'Cafe Latte';


-- [설명 변경]
update menus set description = '새로운 설명을 여기에 적어요.' where name = 'Cafe Latte';


-- [이름 변경] Lemon Ade -> Lemon Ade (Hot)
update menus set name = 'Lemon Ade (Hot)' where name = 'Lemon Ade';


-- [순서 변경] Tiramisu 를 맨 앞으로
update menus set sort_order = 0 where name = 'Tiramisu';


-- [잠시 숨기기] 품절 등으로 잠깐 안 보이게 (데이터는 남아 있음)
update menus set is_visible = false where name = 'Strawberry Latte';


-- [다시 보이기]
update menus set is_visible = true where name = 'Strawberry Latte';


-- [삭제] 완전히 지우기 (되돌릴 수 없으니 주의!)
delete from menus where name = 'Vanilla Latte';
