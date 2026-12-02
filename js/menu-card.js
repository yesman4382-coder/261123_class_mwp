/* ==========================================================
   MELLOW BEAN — 메뉴 카드와 설명 팝업
   메인(menu.js)과 마이페이지(mypage.js)에서 함께 사용합니다.
   ========================================================== */

const modal = document.querySelector('.menu-modal');
const modalImg = modal.querySelector('.menu-modal-img');
const modalCategory = modal.querySelector('.menu-modal-category');
const modalName = modal.querySelector('.menu-name');
const modalPrice = modal.querySelector('.menu-modal-price');
const modalDesc = modal.querySelector('.menu-modal-desc');

/* 6000 → "6,000원" */
function formatPrice(price) {
  return `${Number(price).toLocaleString('ko-KR')}원`;
}

/* ---------- 카드 만들기 ---------- */
function createMenuCard(menu) {
  const item = document.createElement('li');
  item.className = 'menu-card';

  // 카드 전체를 버튼으로 → 마우스 클릭, 키보드(Enter/Space) 모두 가능
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'menu-card-btn';
  button.setAttribute('aria-haspopup', 'dialog');
  button.addEventListener('click', () => openMenuModal(menu));

  if (menu.image_url) {
    const img = document.createElement('img');
    img.src = menu.image_url;
    img.alt = menu.image_alt || menu.name;
    img.loading = 'lazy';
    button.append(img);
  } else {
    const noImg = document.createElement('div');
    noImg.className = 'menu-noimg';
    noImg.textContent = 'MELLOW BEAN';
    button.append(noImg);
  }

  const info = document.createElement('div');
  info.className = 'menu-info';

  const category = document.createElement('span');
  category.className = 'menu-category';
  category.textContent = menu.category;

  const name = document.createElement('h3');
  name.className = 'menu-name';
  name.textContent = menu.name;

  const price = document.createElement('p');
  price.className = 'menu-price';
  price.textContent = formatPrice(menu.price);

  info.append(category, name, price);
  button.append(info);
  item.append(button, createHeartButton(menu)); // 하트는 favorites.js
  return item;
}

/* ---------- 메뉴 설명 팝업 ---------- */
function openMenuModal(menu) {
  if (menu.image_url) {
    modalImg.src = menu.image_url;
    modalImg.alt = menu.image_alt || menu.name;
    modalImg.hidden = false;
  } else {
    modalImg.hidden = true;
  }
  modalCategory.textContent = menu.category;
  modalName.textContent = menu.name;
  modalPrice.textContent = formatPrice(menu.price);
  modalDesc.textContent = menu.description || '메뉴 설명을 준비하고 있어요.';

  modal.showModal();
  document.body.classList.add('modal-open'); // 뒤쪽 페이지 스크롤 막기
}

// 닫기: × 버튼 / 팝업 바깥(어두운 부분) 클릭 / Esc 키
modal.querySelector('.menu-modal-close').addEventListener('click', () => modal.close());
modal.addEventListener('click', (event) => {
  if (event.target === modal) modal.close();
});
modal.addEventListener('close', () => {
  document.body.classList.remove('modal-open');
});

