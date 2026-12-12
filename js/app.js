// 앱 코어: 가족 코드·저장소 연결, 상태, 구독, 탭 이동, 렌더 스케줄러.
import { h, newId, toast } from './ui/dom.js';
import { createStore, resolveFamilyCode } from './store/index.js';
import { NAMES } from './store/dump.js';
import { toDateStr, weekKey, monthKey } from './lib/dates.js';
import { CATEGORIES } from './lib/stats.js';
import { openSheet } from './ui/sheet.js';
import { renderToday } from './ui/today.js';
import { renderCalendar } from './ui/calendar.js';
import { renderReview } from './ui/review.js';
import { renderShopping } from './ui/shopping.js';
import { renderSettings } from './ui/settings.js';
import { askRole } from './ui/onboarding.js';

const ROLE_KEY = 'family:role';
const TABS = [
  { id: 'today', label: '오늘', icon: '🏠' },
  { id: 'calendar', label: '캘린더', icon: '📅' },
  { id: 'review', label: '회고', icon: '📝' },
  { id: 'shopping', label: '준비물', icon: '🛒' },
];
const VIEWS = {
  today: renderToday, calendar: renderCalendar, review: renderReview, shopping: renderShopping, settings: renderSettings,
};
const TITLES = { today: '오늘', calendar: '캘린더', review: '회고', shopping: '준비물', settings: '설정' };
const SAVE_TEXT = { saving: '저장 중…', saved: '저장됨', error: '저장 실패' };

const viewEl = document.getElementById('view');
const titleEl = document.getElementById('title');
const tabbarEl = document.getElementById('tabbar');
const saveEl = document.getElementById('save-state');
const bannerEl = document.getElementById('mode-banner');

const today = () => toDateStr(new Date());
const savedRole = localStorage.getItem(ROLE_KEY);

const state = {
  tab: 'today',
  date: today(),
  month: monthKey(today()),
  calMode: 'month',
  filters: new Set(CATEGORIES.map((c) => c.code)),
  reviewMode: 'week',
  reviewKey: weekKey(today()),
  shopTab: 'need',
  role: savedRole === 'wife' || savedRole === 'husband' ? savedRole : null,
  code: '',
  storeMode: 'local',
  data: { meta: [], entries: [], shopping: [], reviews: [], activity: [] },
};

let store = null;
const ctx = {
  state,
  today,
  profile: () => state.data.meta.find((d) => d.id === 'profile') || {},
  rerender,
  openSheet: (opts) => openSheet(ctx, opts),
  go(tab, patch = {}) {
    Object.assign(state, patch, { tab });
    rerender(true);
    window.scrollTo(0, 0);
  },
  setRole(role) {
    state.role = role;
    localStorage.setItem(ROLE_KEY, role);
    rerender(true);
  },
  save(name, doc, act) {
    const now = Date.now();
    const stamped = { ...doc, updatedBy: state.role, updatedAt: now };
    if (!stamped.createdBy) { stamped.createdBy = state.role; stamped.createdAt = now; }
    run(() => store.save(name, stamped));
    if (act) {
      run(() => store.save('activity', {
        id: newId(), who: state.role, action: act.action, type: act.type,
        targetDate: act.targetDate || '', title: act.title || '', at: now,
      }));
    }
  },
  remove(name, id, act) {
    run(() => store.remove(name, id));
    if (act) {
      run(() => store.save('activity', {
        id: newId(), who: state.role, action: act.action, type: act.type,
        targetDate: act.targetDate || '', title: act.title || '', at: Date.now(),
      }));
    }
  },
};

function run(fn) {
  const fail = () => toast('저장하지 못했어요. 잠시 후 다시 시도해 주세요.');
  try {
    const r = fn();
    if (r && typeof r.catch === 'function') r.catch(fail);
  } catch {
    fail();
  }
}

/* ---------- 렌더 ---------- */
let queued = false;
let forced = false;

function isTyping() {
  const a = document.activeElement;
  return Boolean(a && viewEl.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
}

function rerender(force = false) {
  forced = forced || force;
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    const wasForced = forced;
    forced = false;
    // 입력 중인 칸이 있으면 데이터 갱신으로 지워지지 않게 건너뛴다. 포커스가 빠지면 다시 그린다.
    if (!wasForced && isTyping()) return;
    draw();
  });
}

function draw() {
  const y = window.scrollY;
  titleEl.textContent = TITLES[state.tab];
  tabbarEl.querySelectorAll('.tab').forEach((b) => {
    if (b.dataset.tab === state.tab) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  viewEl.replaceChildren(VIEWS[state.tab](ctx));
  window.scrollTo(0, y);
}

function buildTabbar() {
  tabbarEl.replaceChildren(...TABS.map((t) => h('button', {
    class: 'tab', type: 'button', 'data-tab': t.id, onclick: () => ctx.go(t.id),
  }, h('span', { class: 'tab-icon', 'aria-hidden': 'true' }, t.icon), t.label)));
}

/* ---------- 시작 ---------- */
async function main() {
  buildTabbar();
  document.getElementById('btn-settings').addEventListener('click', () => ctx.go('settings'));
  viewEl.addEventListener('focusout', () => setTimeout(() => rerender(false), 0));
  window.addEventListener('hashchange', () => location.reload());

  const { code } = resolveFamilyCode(location.hash, localStorage);
  if (location.hash !== `#${code}`) history.replaceState(null, '', `#${code}`);
  state.code = code;

  store = await createStore(code);
  state.storeMode = store.mode;
  ctx.store = store;

  let saveTimer = null;
  store.onSaveState((s) => {
    clearTimeout(saveTimer);
    saveEl.textContent = SAVE_TEXT[s] || '';
    saveEl.classList.toggle('error', s === 'error');
    if (s === 'saved') saveTimer = setTimeout(() => { saveEl.textContent = ''; }, 2000);
  });

  for (const name of NAMES) {
    store.subscribe(name, (docs) => { state.data[name] = docs; rerender(false); });
  }

  if (store.mode === 'local') {
    bannerEl.hidden = false;
    bannerEl.textContent = '체험 모드예요. 지금은 이 기기(브라우저)에만 저장돼요.';
  }

  draw();
  if (!state.role) askRole((role) => ctx.setRole(role));
  if (['localhost', '127.0.0.1'].includes(location.hostname)) window.__family = { state, ctx }; // 로컬 점검용
}

main().catch((err) => {
  console.error(err);
  viewEl.replaceChildren(h('div', { class: 'empty' },
    h('div', { class: 'empty-icon', 'aria-hidden': 'true' }, '😢'),
    h('p', null, '앱을 시작하지 못했어요.\n네트워크나 Firebase 설정을 확인해 주세요.'),
    h('button', { class: 'btn primary', type: 'button', onclick: () => location.reload() }, '다시 시도')));
});
