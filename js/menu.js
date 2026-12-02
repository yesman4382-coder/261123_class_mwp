/* ==========================================================
   MELLOW BEAN — 메뉴 (Supabase 연동)
   1. Supabase의 menus 표에서 "보이는 메뉴"를 순서대로 불러오기
   2. 한 페이지에 12개씩 카드로 보여주기 (가로 4칸)
   3. 12개가 넘으면 아래에 페이지 번호 버튼 만들기
   (카드 모양과 설명 팝업은 js/menu-card.js 에 있습니다)

   메뉴 추가·수정은 sql/02_menu_examples.sql 을 참고해
   Supabase SQL Editor 에서 하고, 사이트는 새로고침만 하면 됩니다.
   ========================================================== */

const MENUS_PER_PAGE = 12;

const menuSection = document.querySelector('#menu');
const menuList = document.querySelector('.menu-grid');
const menuStatus = document.querySelector('.menu-status');
const menuPagination = document.querySelector('.menu-pagination');

let allMenus = [];
let currentPage = 1;

/* 메뉴 자리에 안내 문구 보여주기 (빈 문자열이면 숨김) */
function showStatus(message) {
  menuStatus.textContent = message;
  menuStatus.hidden = !message;
}

/* ---------- 1. 메뉴 불러오기 ---------- */
async function loadMenus() {
  if (!supabaseClient) {
    showStatus('메뉴를 불러오지 못했어요. (Supabase 연결 설정을 확인해 주세요)');
    return;
  }

  const { data, error } = await supabaseClient
    .from('menus')
    .select('id, name, category, price, image_url, image_alt, description')
    .eq('is_visible', true)
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true });

  if (error) {
    console.error('❌ 메뉴 불러오기 실패:', error.message);
    showStatus('메뉴를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
    return;
  }

  allMenus = data;
  if (allMenus.length === 0) {
    showStatus('준비 중인 메뉴예요. 곧 만나요!');
    return;
  }

  showStatus('');
  showPage(1, false);
}

/* 원하는 페이지의 메뉴 12개 보여주기 */
function showPage(page, scrollToMenu = true) {
  currentPage = page;
  const start = (page - 1) * MENUS_PER_PAGE;
  const pageMenus = allMenus.slice(start, start + MENUS_PER_PAGE);

  menuList.replaceChildren(...pageMenus.map(createMenuCard));
  renderPagination();

  // 스크롤 등장 효과 (main.js 의 함수 사용)
  setCardDelays();
  revealOnScroll(menuList.querySelectorAll('.menu-card'));

  // 페이지를 바꾸면 메뉴 맨 위로 이동
  if (scrollToMenu) {
    menuSection.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  }
}

/* ---------- 3. 페이지 번호 버튼 ---------- */
function createPageButton(label, page, { ariaLabel, disabled = false, current = false } = {}) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'page-btn';
  button.textContent = label;
  if (ariaLabel) button.setAttribute('aria-label', ariaLabel);
  if (current) button.setAttribute('aria-current', 'page');
  button.disabled = disabled;
  button.addEventListener('click', () => showPage(page));
  return button;
}

function renderPagination() {
  const totalPages = Math.ceil(allMenus.length / MENUS_PER_PAGE);

  // 1페이지뿐이면 번호를 숨김
  if (totalPages <= 1) {
    menuPagination.hidden = true;
    menuPagination.replaceChildren();
    return;
  }

  const buttons = [
    createPageButton('‹', currentPage - 1, { ariaLabel: '이전 페이지', disabled: currentPage === 1 }),
  ];
  for (let page = 1; page <= totalPages; page += 1) {
    buttons.push(
      createPageButton(String(page), page, {
        ariaLabel: `${page}페이지`,
        current: page === currentPage,
      })
    );
  }
  buttons.push(
    createPageButton('›', currentPage + 1, { ariaLabel: '다음 페이지', disabled: currentPage === totalPages })
  );

  menuPagination.replaceChildren(...buttons);
  menuPagination.hidden = false;
}

loadMenus();
