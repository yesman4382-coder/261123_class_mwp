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
