/* ==========================================================
   MELLOW BEAN — 직원 화면 (스탬프 적립)
   화면을 숨기는 것만으로는 안전하지 않으므로,
   직원인지는 Supabase 가 매번 다시 확인합니다. (sql/08_create_stamps.sql)
   ========================================================== */

const STAMP_GOAL = 10;
const staffStatus = document.querySelector('.mypage-status');
const staffMain = document.querySelector('.staff-main');
const findForm = document.querySelector('#find-form');
const staffMessage = document.querySelector('.staff-message');
const staffCard = document.querySelector('.staff-card');
const amountInput = document.querySelector('#amount');
const staffButtons = staffMain.querySelectorAll('button');

let customer = null;  // 지금 보고 있는 손님
let retry = null;     // 결과를 못 받은 요청 (다시 눌러도 두 번 적립되지 않게)
let staffUserId = null;

function say(text, ok = false) {
  staffMessage.textContent = text;
  staffMessage.classList.toggle('is-ok', ok);
}

function setBusy(busy) {
  staffButtons.forEach((button) => { button.disabled = busy; });
  findForm.elements.code.disabled = busy;
  amountInput.disabled = busy;
  if (!busy && customer) {
    staffMain.querySelector('.staff-cancel').disabled = customer.count < 1;
    staffMain.querySelector('.staff-redeem').disabled = customer.count < STAMP_GOAL;
  }
}

function showCustomer() {
  staffCard.hidden = !customer;
  if (!customer) return;
  staffMain.querySelector('.staff-name').textContent = `${customer.nickname}님 (${customer.code})`;
  staffMain.querySelector('.staff-count').textContent =
    `스탬프 ${customer.count}개 · 무료 음료 ${Math.floor(customer.count / STAMP_GOAL)}잔`;
}

function staffError(error) {
  console.error('❌ 직원 기능 실패:', error.code, error.message);
  if (error.code === '42501') return '직원만 사용할 수 있어요.';
  if (error.code === 'P0002') return '그 번호의 손님이 없어요.';
  if (error.code === '23514') return '스탬프가 부족해요.';
  return '결과를 확인하지 못했어요. 같은 버튼을 다시 눌러 주세요.';
}

/* ---------- 직원 확인 ---------- */
async function checkStaff() {
  const { data, error } = await supabaseClient.rpc('my_stamp_card');
  if (error || !data.is_staff) {
    if (error) console.error('❌ 직원 확인 실패:', error.code, error.message);
    staffStatus.textContent = error ? '불러오지 못했어요. 잠시 후 다시 시도해 주세요.' : '직원만 볼 수 있는 화면이에요.';
    return;
  }
  staffStatus.hidden = true;
  staffMain.hidden = false;
}

if (supabaseClient) {
  supabaseClient.auth.onAuthStateChange((event, session) => {
    if (!session) {
      location.replace(event === 'SIGNED_OUT' ? 'index.html' : '로그인.html?from=staff');
      return;
    }
    if (staffUserId === session.user.id) return;
    if (staffUserId) { // 다른 창에서 다른 계정으로 바뀐 경우
      location.reload();
      return;
    }
    staffUserId = session.user.id;
    setTimeout(checkStaff, 0);
  });
} else {
  staffStatus.textContent = '서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.';
}

/* ---------- 손님 찾기 ---------- */
findForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  customer = null;
  retry = null;
  showCustomer();
  say('');

  const code = findForm.elements.code.value.trim();
  if (!/^[0-9]{6}$/.test(code)) {
    say('손님 번호 6자리를 적어 주세요.');
    return;
  }

  setBusy(true);
  const { data, error } = await supabaseClient.rpc('staff_find_card', { p_code: code });
  if (error) {
    say(error.code === '42501' ? '직원만 사용할 수 있어요.' : '손님을 찾지 못했어요. 다시 시도해 주세요.');
    console.error('❌ 손님 찾기 실패:', error.code, error.message);
  } else if (!data) {
    say('그 번호의 손님이 없어요.');
  } else {
    customer = data;
    amountInput.value = 1;
  }
  showCustomer();
  setBusy(false);
});

/* ---------- 적립 / 취소 / 사용 ---------- */
async function change(action, amount, doneText) {
  const key = `${action}-${amount}`;
  if (!retry || retry.key !== key) retry = { key, id: crypto.randomUUID() };

  say('');
  setBusy(true);
  const { data, error } = await supabaseClient.rpc('staff_change_stamps', {
    p_code: customer.code,
    p_action: action,
    p_amount: amount,
    p_request_id: retry.id,
  });
  if (error) {
    say(staffError(error));
  } else {
    retry = null;
    customer.count = data.count;
    showCustomer();
    say(doneText, true);
  }
  setBusy(false);
}

staffMain.querySelector('.staff-earn').addEventListener('click', () => {
  const amount = Number(amountInput.value);
  if (!Number.isInteger(amount) || amount < 1 || amount > 10) {
    say('1~10 사이의 숫자를 적어 주세요.');
    return;
  }
  change('earn', amount, `${amount}개 적립했어요.`);
});
staffMain.querySelector('.staff-cancel').addEventListener('click', () => {
  if (confirm(`${customer.nickname}님의 스탬프 1개를 취소할까요?`)) change('cancel', 1, '1개 취소했어요.');
});
staffMain.querySelector('.staff-redeem').addEventListener('click', () => {
  if (confirm(`${customer.nickname}님의 스탬프 10개를 쓰고 음료 1잔을 드릴까요?`)) change('redeem', STAMP_GOAL, '무료 음료 1잔을 사용했어요.');
});
