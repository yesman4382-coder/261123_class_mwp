-- =====================================================
-- 직원 등록하기
-- 아래 '직원아이디' 를 실제 아이디로 바꾼 뒤 Run
-- (먼저 그 아이디로 회원가입이 되어 있어야 합니다)
-- =====================================================

insert into public.staff (user_id)
select id from auth.users
where email = lower('직원아이디') || '@mellowbean.invalid'
on conflict do nothing;

-- 등록된 직원 보기 (여기에 아이디가 나오면 성공)
select split_part(u.email, '@', 1) as 직원
from public.staff s join auth.users u on u.id = s.user_id;

-- 직원에서 빼기 (필요할 때만 앞의 -- 를 지우고 이 부분만 Run)
-- delete from public.staff
-- where user_id = (select id from auth.users where email = lower('직원아이디') || '@mellowbean.invalid');
