-- =====================================================
-- 메뉴 설명 칸 추가 (팝업창에 보이는 글)
-- 사용법: SQL Editor > New query 에 전체 복사 후 Run (한 번만)
-- =====================================================

-- 1) menus 표에 description(설명) 칸 추가
alter table menus add column if not exists description text;

-- 2) 지금 있는 메뉴 6개에 설명 넣기
update menus set description = '그날 들어온 원두를 골라 한 잔씩 천천히 내립니다. 원두에 따라 산미와 단맛이 달라져요.'
  where name = 'Hand Drip Coffee';
update menus set description = '고소한 에스프레소에 부드럽게 데운 우유를 더한 기본 라떼입니다.'
  where name = 'Cafe Latte';
update menus set description = '카페 라떼에 직접 구운 초코칩 쿠키를 곁들인 세트예요.'
  where name = 'Latte With Cookie';
update menus set description = '생딸기를 듬뿍 갈아 넣은 딸기청과 우유를 섞은 시즌 음료입니다. (커피 없음)'
  where name = 'Strawberry Latte';
update menus set description = '레몬을 직접 짜서 만든 청에 탄산수를 더한 상큼한 에이드예요.'
  where name = 'Lemon Ade';
update menus set description = '마스카포네 크림과 에스프레소에 적신 시트를 층층이 쌓은 티라미수입니다.'
  where name = 'Tiramisu';

-- 3) 확인
select name, description from menus order by sort_order;
