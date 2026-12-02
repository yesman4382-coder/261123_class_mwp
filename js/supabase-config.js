/* ==========================================================
   Supabase 연결 설정
   Supabase > Project Settings > API (또는 Connect 버튼) 에서
   아래 두 값을 복사해 따옴표 안에 붙여넣으세요.

   ⚠️ 꼭 "anon" 또는 "publishable" 키를 쓰세요.
      "service_role" / "secret" 키는 절대 여기에 넣으면 안 됩니다.
   ========================================================== */

const SUPABASE_URL = 'https://nmcnpmpdodxcsckeiogs.supabase.co';
const SUPABASE_KEY = 'sb_publishable_qxONM7kcZtlIwczjF9_veg_NLuNUkhU';

// Supabase와 대화하는 도구 (js/menu.js 에서 supabaseClient 로 사용)
// (주소나 키가 잘못되면 null 이 되고, 메뉴 자리에 안내 문구가 나옵니다)
let supabaseClient = null;
try {
  supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
} catch (error) {
  console.error('❌ Supabase 연결 설정을 확인해 주세요:', error.message);
}
