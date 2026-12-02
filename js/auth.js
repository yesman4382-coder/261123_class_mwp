/* ==========================================================
   MELLOW BEAN — 로그인 / 회원가입 / 로그아웃 (Supabase Auth)
   index.html, 로그인.html, 회원가입.html 에서 함께 사용합니다.

   Supabase 로그인은 이메일이 꼭 필요해서, 아이디 뒤에 가짜 주소를
   붙여 저장합니다. (예: mellow01 → mellow01@mellowbean.invalid)
   .invalid 는 실제로 존재할 수 없는 주소라 메일이 남에게 가지 않아요.

   비밀번호는 Supabase가 암호화해서 보관합니다.
   ========================================================== */

const ID_DOMAIN = 'mellowbean.invalid';
const HOME_PAGE = 'index.html';

// 어디서 로그인 화면으로 왔는지 (마이페이지에서 왔으면 로그인 후 마이페이지로)
const cameFrom = new URLSearchParams(location.search).get('from');
const NEXT_PAGE = { mypage: '마이페이지.html', staff: '직원.html' }[cameFrom] || HOME_PAGE;

const ID_PATTERN = /^[a-z][a-z0-9]{3,15}$/;
const PASSWORD_MIN = 8;

/* 아이디는 대문자로 적어도 같은 아이디로 처리 */
function cleanId(value) {
  return value.trim().toLowerCase();
}

function idToEmail(id) {
  return `${id}@${ID_DOMAIN}`;
}

/* Supabase 오류를 손님이 읽기 쉬운 문구로 바꾸기 */
function authErrorMessage(error) {
  switch (error.code) {
    case 'invalid_credentials':
      return '아이디 또는 비밀번호가 맞지 않아요.';
    case 'user_already_exists':
    case 'email_exists':
      return '이미 사용 중인 아이디예요.';
    case 'weak_password':
      return '비밀번호가 너무 쉬워요. 더 길고 복잡하게 만들어 주세요.';
    case 'over_request_rate_limit':
      return '시도가 너무 많았어요. 잠시 후 다시 시도해 주세요.';
    case 'email_not_confirmed':
    case 'email_address_invalid':
    case 'email_address_not_authorized':
    case 'over_email_send_rate_limit':
      return '가입 설정에 문제가 있어요. 매장에 문의해 주세요.';
    default:
      return '처리하지 못했어요. 잠시 후 다시 시도해 주세요.';
  }
}

/* 화면에 보여줄 이름: 닉네임이 있으면 닉네임, 없으면 아이디 회원은 아이디, 소셜 회원은 이름 */
function displayName(user) {
  const email = user.email || '';
  const info = user.user_metadata || {};
  if (info.nickname) return info.nickname;
  if (email.endsWith(`@${ID_DOMAIN}`)) return email.split('@')[0];
  return info.name || info.full_name || email.split('@')[0] || '회원';
}

/* ---------- 메인 화면: 오른쪽 위 로그인 / 로그아웃 ---------- */
function initAccount(account) {
  const loginLink = account.querySelector('.login-btn');
  const userBox = account.querySelector('.account-user');
  const nameEl = account.querySelector('.account-name');
  const logoutBtn = account.querySelector('.logout-btn');
  if (!supabaseClient) return;

  // 로그인 상태가 바뀔 때마다 (처음 열 때 포함) 화면을 맞춤
  supabaseClient.auth.onAuthStateChange((_event, session) => {
    loginLink.hidden = Boolean(session);
    userBox.hidden = !session;
    nameEl.textContent = session ? `${displayName(session.user)}님` : '';
  });

  logoutBtn.addEventListener('click', async () => {
    logoutBtn.disabled = true;
    // local: 다른 기기의 로그인은 그대로 두고 이 브라우저만 로그아웃
    const { error } = await supabaseClient.auth.signOut({ scope: 'local' });
    logoutBtn.disabled = false;
    if (error) {
      console.error('❌ 로그아웃 실패:', error.message);
      alert('로그아웃하지 못했어요. 잠시 후 다시 시도해 주세요.');
    }
  });
}

/* ---------- 로그인·회원가입 화면 공통 ---------- */
function initAuthForm(form, getProblem, submit) {
  const message = form.querySelector('.auth-message');
  const button = form.querySelector('.auth-submit');
  const buttonText = button.textContent;

  // 이미 로그인한 손님은 메인으로
  if (supabaseClient) {
    supabaseClient.auth.getSession().then(({ data }) => {
      if (data.session) location.replace(NEXT_PAGE);
    });
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    message.textContent = '';

    if (!supabaseClient) {
      message.textContent = '서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.';
      return;
    }

    const id = cleanId(form.elements.userid.value);
    const password = form.elements.password.value;

    const problem = getProblem(id, password);
    if (problem) {
      message.textContent = problem.text;
      form.elements[problem.field].focus();
      return;
    }

    button.disabled = true;
    button.textContent = '잠시만요…';

    try {
      const { data, error } = await submit({ email: idToEmail(id), password });
      if (!error && data.session) {
        location.replace(NEXT_PAGE); // 성공 → 메인 화면
        return;
      }
      if (error) {
        console.error('❌ 인증 실패:', error.code, error.message);
        message.textContent = authErrorMessage(error);
      } else {
        // 로그인 상태가 되지 않음 = Supabase "Confirm email" 이 켜져 있음
        console.error('❌ Supabase 의 Confirm email 을 꺼 주세요.');
        message.textContent = '가입 설정에 문제가 있어요. 매장에 문의해 주세요.';
      }
    } catch (error) {
      console.error('❌ 인증 오류:', error);
      message.textContent = '처리하지 못했어요. 잠시 후 다시 시도해 주세요.';
    }
    button.disabled = false;
    button.textContent = buttonText;
  });
}

/* ---------- 로그인 ---------- */
function initLogin(form) {
  const notice = { favorite: '로그인하면 메뉴를 찜할 수 있어요.', mypage: '로그인하면 마이페이지를 볼 수 있어요.', staff: '직원 아이디로 로그인해 주세요.' }[cameFrom];
  if (notice) form.querySelector('.auth-message').textContent = notice;

  initAuthForm(
    form,
    (id, password) => {
      if (!id) return { field: 'userid', text: '아이디를 입력해 주세요.' };
      if (!password) return { field: 'password', text: '비밀번호를 입력해 주세요.' };
      return null;
    },
    (account) => supabaseClient.auth.signInWithPassword(account)
  );
}

/* ---------- 회원가입 ---------- */
function initSignup(form) {
  initAuthForm(
    form,
    (id, password) => {
      if (!ID_PATTERN.test(id)) {
        return { field: 'userid', text: '아이디는 영문으로 시작하는 영문·숫자 4~16자로 만들어 주세요.' };
      }
      if (password.length < PASSWORD_MIN) {
        return { field: 'password', text: `비밀번호는 ${PASSWORD_MIN}자 이상으로 만들어 주세요.` };
      }
      if (password !== form.elements.passwordCheck.value) {
        return { field: 'passwordCheck', text: '비밀번호가 서로 달라요. 다시 확인해 주세요.' };
      }
      return null;
    },
    (account) => supabaseClient.auth.signUp(account)
  );
}

/* ---------- 소셜 로그인 (카카오·구글·네이버) ---------- */
function initSocial(social) {
  const buttons = social.querySelectorAll('.social-btn');
  const message = social.querySelector('.social-message');
  const setDisabled = (value) => buttons.forEach((button) => { button.disabled = value; });

  // 카카오 등에서 취소하거나 실패하고 돌아온 경우 (주소에 error 가 붙음)
  const returned = new URLSearchParams(`${location.search.slice(1)}&${location.hash.slice(1)}`);
  if (returned.get('error')) {
    console.error('❌ 소셜 로그인 실패:', returned.get('error_code'), returned.get('error_description'));
    message.textContent = '로그인이 취소되었거나 실패했어요. 다시 시도해 주세요.';
    history.replaceState(null, '', location.pathname);
  }

  // 뒤로 가기로 돌아와도 다시 누를 수 있게
  window.addEventListener('pageshow', () => setDisabled(false));

  async function start(provider) {
    message.textContent = '';
    if (!supabaseClient) {
      message.textContent = '서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.';
      return;
    }
    // 파일을 더블클릭해서 열면 (file://) 로그인 후 돌아올 주소가 없음
    if (!location.protocol.startsWith('http')) {
      message.textContent = '간편 로그인은 http 주소로 열었을 때만 쓸 수 있어요. (예: Live Server)';
      return;
    }

    setDisabled(true);
    try {
      // 로그인 화면으로 돌아오고, 성공이면 initAuthForm 이 메인으로 보냄
      const { data, error } = await supabaseClient.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${location.origin}${location.pathname}`,
          skipBrowserRedirect: true,
        },
      });
      if (error) throw error;

      // 아직 Supabase 에 등록하지 않은 서비스면 오류 화면 대신 안내 문구
      const check = await fetch(data.url, { redirect: 'manual' }).catch(() => null);
      if (check && check.status >= 400) {
        console.error('❌ 소셜 로그인 설정 확인 필요:', provider, await check.text());
        message.textContent = '아직 준비 중인 로그인 방법이에요.';
        setDisabled(false);
        return;
      }
      location.assign(data.url);
    } catch (error) {
      console.error('❌ 소셜 로그인 오류:', error);
      message.textContent = '처리하지 못했어요. 잠시 후 다시 시도해 주세요.';
      setDisabled(false);
    }
  }

  buttons.forEach((button) => {
    button.addEventListener('click', () => start(button.dataset.provider));
  });
}

const accountEl = document.querySelector('.account');
const loginForm = document.querySelector('#login-form');
const signupForm = document.querySelector('#signup-form');
if (accountEl) initAccount(accountEl);
if (loginForm) initLogin(loginForm);
if (signupForm) initSignup(signupForm);
const socialEl = document.querySelector('.social');
if (socialEl) initSocial(socialEl);
