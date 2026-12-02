/* ==========================================================
   MELLOW BEAN — 마이페이지
   1. 로그인 확인 (로그인하지 않았으면 로그인 화면으로)
   2. 인사말과 내 정보
   3. 찜한 메뉴
   4. 닉네임 변경 / 비밀번호 변경
   5. 회원 탈퇴
   6. 나의 스탬프
   ========================================================== */

const myPage = document.querySelector('.mypage');
const myStatus = document.querySelector('.mypage-status');
const favStatus = document.querySelector('.fav-status');
const favGrid = document.querySelector('.menu-grid');
const favCount = document.querySelector('.fav-count');
const nicknameForm = document.querySelector('#nickname-form');
const passwordForm = document.querySelector('#password-form');

let myUser = null;
let favMenus = [];

/* ---------- 1. 로그인 확인 ---------- */
if (supabaseClient) {
  supabaseClient.auth.onAuthStateChange((event, session) => {
    if (!session) {
      location.replace(event === 'SIGNED_OUT' ? 'index.html' : '로그인.html?from=mypage');
      return;
    }
    const firstTime = !myUser;
    myUser = session.user;
    showProfile();
    if (firstTime) {
      nicknameForm.elements.nickname.value = displayName(myUser);
      setTimeout(loadFavMenus, 0);
      setTimeout(loadStamps, 0);
    }
  });
} else {
  myStatus.textContent = '서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.';
}

/* ---------- 2. 인사말과 내 정보 ---------- */
function showProfile() {
  const email = myUser.email || '';
  const isIdUser = email.endsWith(`@${ID_DOMAIN}`);
  const joined = new Date(myUser.created_at).toLocaleDateString('ko-KR', {
    timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric',
  });

  document.querySelector('.my-name').textContent = displayName(myUser);
  document.querySelector('.my-info').textContent =
    [isIdUser ? email.split('@')[0] : email, `${joined} 가입`].filter(Boolean).join(' · ');

  // 소셜 로그인 회원은 비밀번호가 없으므로 숨김
  passwordForm.hidden = !isIdUser;
  passwordForm.elements.username.value = isIdUser ? email.split('@')[0] : '';
  myStatus.hidden = true;
  myPage.hidden = false;
}

/* ---------- 3. 찜한 메뉴 ---------- */
function renderFavMenus() {
  favCount.textContent = favMenus.length;
  favGrid.replaceChildren(...favMenus.map(createMenuCard));
  favStatus.hidden = favMenus.length > 0;
  favStatus.textContent = '아직 찜한 메뉴가 없어요. 메뉴에서 ♡를 눌러 보세요.';
}

async function loadFavMenus() {
  const { data, error } = await supabaseClient
    .from('favorites')
    .select('created_at, menus (id, name, category, price, image_url, image_alt, description)')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('❌ 찜한 메뉴 불러오기 실패:', error.code, error.message);
    favStatus.textContent = '찜한 메뉴를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.';
    return;
  }
  // 숨긴 메뉴(is_visible = false)는 비어서 오므로 뺌
  favMenus = data.map((row) => row.menus).filter(Boolean);
  favMenus.forEach((menu) => favoriteIds.add(menu.id));
  renderFavMenus();
}

// 하트를 눌러 취소하면 목록에서 빼기
document.addEventListener('favoriteschange', () => {
  favMenus = favMenus.filter((menu) => favoriteIds.has(menu.id));
  renderFavMenus();
});

/* ---------- 4. 내 정보 변경 ---------- */
function setupForm(form, save) {
  const message = form.querySelector('.auth-message');
  const button = form.querySelector('button[type="submit"]');
  const say = (text, ok = false) => {
    message.textContent = text;
    message.classList.toggle('is-ok', ok);
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    say('');
    button.disabled = true;
    try {
      await save(say);
    } catch (error) {
      console.error('❌ 변경 실패:', error);
      say('처리하지 못했어요. 잠시 후 다시 시도해 주세요.');
    }
    button.disabled = false;
  });
}

setupForm(nicknameForm, async (say) => {
  const nickname = nicknameForm.elements.nickname.value.trim();
  if (nickname.length < 2 || nickname.length > 10) {
    say('닉네임은 2~10자로 적어 주세요.');
    return;
  }
  const { error } = await supabaseClient.auth.updateUser({ data: { nickname } });
  if (error) {
    console.error('❌ 닉네임 변경 실패:', error.code, error.message);
    say(authErrorMessage(error));
    return;
  }
  say('닉네임을 바꿨어요.', true);
});

setupForm(passwordForm, async (say) => {
  const { current, password, passwordCheck } = passwordForm.elements;
  if (!current.value) return say('지금 비밀번호를 입력해 주세요.');
  if (password.value.length < PASSWORD_MIN) return say(`새 비밀번호는 ${PASSWORD_MIN}자 이상으로 만들어 주세요.`);
  if (password.value !== passwordCheck.value) return say('새 비밀번호가 서로 달라요.');

  // 지금 비밀번호가 맞는지 먼저 확인
  const check = await supabaseClient.auth.signInWithPassword({
    email: myUser.email,
    password: current.value,
  });
  if (check.error) {
    return say(check.error.code === 'invalid_credentials'
      ? '지금 비밀번호가 맞지 않아요.'
      : authErrorMessage(check.error));
  }

  const { error } = await supabaseClient.auth.updateUser({
    password: password.value,
    current_password: current.value,
  });
  if (error) {
    console.error('❌ 비밀번호 변경 실패:', error.code, error.message);
    return say(error.code === 'same_password'
      ? '지금과 다른 비밀번호로 만들어 주세요.'
      : authErrorMessage(error));
  }
  passwordForm.reset();
  passwordForm.elements.username.value = myUser.email.split('@')[0];
  return say('비밀번호를 바꿨어요.', true);
});

/* ---------- 5. 회원 탈퇴 (sql/07_delete_account.sql) ---------- */
const withdrawModal = document.querySelector('.withdraw-modal');
const withdrawForm = document.querySelector('#withdraw-form');
const isPasswordUser = () => (myUser.email || '').endsWith(`@${ID_DOMAIN}`);

document.querySelector('.withdraw-open').addEventListener('click', () => {
  withdrawForm.reset();
  withdrawForm.querySelector('.auth-message').textContent = '';
  withdrawForm.querySelector('.withdraw-password').hidden = !isPasswordUser();
  withdrawForm.querySelector('.withdraw-word').hidden = isPasswordUser();
  withdrawForm.elements.username.value = isPasswordUser() ? myUser.email.split('@')[0] : '';
  withdrawModal.showModal();
});
withdrawForm.querySelector('.withdraw-cancel').addEventListener('click', () => withdrawModal.close());

setupForm(withdrawForm, async (say) => {
  const { withdrawPassword, withdrawWord } = withdrawForm.elements;

  // 본인이 맞는지, 실수로 누른 것은 아닌지 확인
  if (isPasswordUser()) {
    if (!withdrawPassword.value) return say('비밀번호를 입력해 주세요.');
    const { error } = await supabaseClient.auth.signInWithPassword({
      email: myUser.email,
      password: withdrawPassword.value,
    });
    if (error) {
      return say(error.code === 'invalid_credentials' ? '비밀번호가 맞지 않아요.' : authErrorMessage(error));
    }
  } else if (withdrawWord.value.trim() !== '탈퇴') {
    return say('"탈퇴"라고 적어 주세요.');
  }

  // 확인하는 동안 취소(또는 Esc)를 눌렀으면 탈퇴하지 않음
  if (!withdrawModal.open) return undefined;

  withdrawForm.querySelector('.withdraw-cancel').disabled = true;
  const { error } = await supabaseClient.rpc('delete_my_account');
  withdrawForm.querySelector('.withdraw-cancel').disabled = false;
  if (error) {
    console.error('❌ 회원 탈퇴 실패:', error.code, error.message);
    return say('탈퇴하지 못했어요. 잠시 후 다시 시도해 주세요.');
  }

  // 이 브라우저의 로그인도 지우기 → 위의 1번이 메인으로 보냄
  sessionStorage.setItem('toast', '탈퇴가 완료되었어요. 그동안 감사했습니다.');
  const { error: signOutError } = await supabaseClient.auth.signOut({ scope: 'local' });
  if (signOutError) console.error('❌ 로그아웃 실패:', signOutError.message);
  return location.replace('index.html');
});

/* ---------- 6. 나의 스탬프 (sql/08_create_stamps.sql) ---------- */
const STAMP_GOAL = 10;

async function loadStamps() {
  const status = document.querySelector('.stamp-status');
  const { data, error } = await supabaseClient.rpc('my_stamp_card');
  if (error) {
    console.error('❌ 스탬프 불러오기 실패:', error.code, error.message);
    status.textContent = '스탬프를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.';
    return;
  }

  const { code, count, is_staff: isStaff } = data;
  const free = Math.floor(count / STAMP_GOAL);
  const dots = Array.from({ length: STAMP_GOAL }, (_, index) => {
    const dot = document.createElement('span');
    dot.classList.toggle('is-on', index < count);
    return dot;
  });

  document.querySelector('.stamp-count').textContent = count;
  document.querySelector('.stamp-dots').replaceChildren(...dots);
  document.querySelector('.stamp-text').textContent = free > 0
    ? `무료 음료 ${free}잔을 받을 수 있어요! 직원에게 말씀해 주세요.`
    : `${STAMP_GOAL - count}개만 더 모으면 음료 1잔 무료!`;
  document.querySelector('.stamp-code strong').textContent = code;
  document.querySelector('.stamp-staff').hidden = !isStaff;
  status.hidden = true;
  document.querySelector('.stamp-box').hidden = false;
}
