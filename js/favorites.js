/* ==========================================================
   MELLOW BEAN — 찜한 메뉴 (메인, 마이페이지에서 함께 사용)
   - 하트 버튼 만들기 / 찜하기 / 찜 취소
   - 찜은 Supabase 의 favorites 표에 저장 (sql/06_create_favorites.sql)
   ========================================================== */

const favoriteIds = new Set();   // 내가 찜한 메뉴 번호들
const favoriteBusy = new Set();  // 저장 중인 메뉴 (연타 방지)
let favoriteUserId = null;

/* 화면 아래에 잠깐 나타나는 안내 */
let toastTimer;
function showToast(text) {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    document.body.append(toast);
  }
  toast.textContent = text;
  toast.classList.add('is-open');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-open'), 2500);
}

/* 모든 하트를 지금 찜 상태에 맞추기 */
function syncHearts() {
  document.querySelectorAll('.fav-btn').forEach((button) => {
    const on = favoriteIds.has(Number(button.dataset.menuId));
    button.setAttribute('aria-pressed', String(on));
    button.textContent = on ? '♥' : '♡';
  });
}

function createHeartButton(menu) {
  const on = favoriteIds.has(menu.id);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'fav-btn';
  button.dataset.menuId = menu.id;
  button.setAttribute('aria-label', `${menu.name} 찜하기`);
  button.setAttribute('aria-pressed', String(on));
  button.textContent = on ? '♥' : '♡';
  button.addEventListener('click', () => toggleFavorite(menu.id));
  return button;
}

async function toggleFavorite(menuId) {
  if (!supabaseClient) {
    showToast('서버에 연결하지 못했어요.');
    return;
  }
  if (!favoriteUserId) {
    location.href = '로그인.html?from=favorite';
    return;
  }
  if (favoriteBusy.has(menuId)) return;

  favoriteBusy.add(menuId);
  const adding = !favoriteIds.has(menuId);
  const table = supabaseClient.from('favorites');
  const { error } = adding
    ? await table.insert({ menu_id: menuId })
    : await table.delete().eq('user_id', favoriteUserId).eq('menu_id', menuId);
  favoriteBusy.delete(menuId);

  // 23505 = 이미 찜한 메뉴 (다른 창에서 먼저 찜한 경우) → 성공으로 처리
  if (error && error.code !== '23505') {
    console.error('❌ 찜 저장 실패:', error.code, error.message);
    showToast('찜을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.');
    return;
  }

  if (adding) favoriteIds.add(menuId);
  else favoriteIds.delete(menuId);
  syncHearts();
  showToast(adding ? '찜한 메뉴에 담았어요.' : '찜을 취소했어요.');
  document.dispatchEvent(new CustomEvent('favoriteschange'));
}

async function loadFavoriteIds(userId) {
  const { data, error } = await supabaseClient.from('favorites').select('menu_id');
  if (userId !== favoriteUserId) return; // 그 사이 로그아웃한 경우
  if (error) {
    console.error('❌ 찜 불러오기 실패:', error.code, error.message);
    return;
  }
  data.forEach((row) => favoriteIds.add(row.menu_id));
  syncHearts();
}

if (supabaseClient) {
  supabaseClient.auth.onAuthStateChange((_event, session) => {
    const userId = session ? session.user.id : null;
    if (userId === favoriteUserId) return;
    favoriteUserId = userId;
    favoriteIds.clear();
    syncHearts();
    // 이 콜백 안에서 바로 Supabase 를 부르면 멈출 수 있어 잠깐 뒤에 실행
    if (userId) setTimeout(() => loadFavoriteIds(userId), 0);
  });
}

// 앞 화면에서 남긴 안내가 있으면 보여주기 (예: 탈퇴 완료)
const savedToast = sessionStorage.getItem('toast');
if (savedToast) {
  sessionStorage.removeItem('toast');
  showToast(savedToast);
}
