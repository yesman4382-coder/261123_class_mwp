-- =====================================================
-- 사이트(손님)가 menus 표를 읽을 수 있게 권한 주기
-- 사용법: SQL Editor > New query 에 전체 복사 후 Run (한 번만)
--
-- 왜 필요한가요?
--   최근 Supabase 프로젝트는 SQL 로 만든 표에 자동으로 읽기 권한을
--   주지 않습니다. 그래서 "permission denied for table menus" 오류가 납니다.
--
-- 안전한가요?
--   네. 읽기(select)만 허용하고, 01 파일의 보안 규칙 때문에
--   is_visible = true 인 메뉴만 보입니다. 추가·수정·삭제는 여전히 막혀 있어요.
-- =====================================================

grant select on public.menus to anon, authenticated;
