// 설정: 역할, 아이 정보, 회고 옵션, 링크 공유·재발급, 백업.
import { h, toast } from './dom.js';
import { ageInMonths } from '../lib/dates.js';
import { newFamilyCode } from '../store/index.js';
import { roleName } from './components.js';

export function renderSettings(ctx) {
  const { state } = ctx;
  const profile = ctx.profile();
  const link = `${location.origin}${location.pathname}#${state.code}`;
  const age = ageInMonths(profile.childBirth, ctx.today());
  const saveProfile = (patch) => ctx.save('meta', { ...profile, id: 'profile', ...patch });
  let confirmReissue = false;

  const roleSwitch = h('div', { class: 'seg', role: 'group', 'aria-label': '내 역할' },
    ['wife', 'husband'].map((r) => h('button', {
      type: 'button', 'aria-pressed': String(state.role === r),
      onclick: () => ctx.setRole(r),
    }, roleName(r))));

  const reissue = h('div', { class: 'stack' });
  const drawReissue = () => {
    reissue.replaceChildren(
      confirmReissue ? h('p', { class: 'err', role: 'alert' }, '기존 링크는 더 이상 쓸 수 없어요. 상대에게 새 링크를 다시 보내야 해요.') : null,
      h('div', { class: 'row' },
        h('button', {
          class: `btn danger${confirmReissue ? ' confirm' : ''}`, type: 'button',
          onclick: async () => {
            if (!confirmReissue) { confirmReissue = true; drawReissue(); return; }
            try {
              const newCode = newFamilyCode();
              await ctx.store.migrateTo(newCode);
              localStorage.setItem('family:lastCode', newCode);
              history.replaceState(null, '', `#${newCode}`);
              location.reload();
            } catch {
              toast('링크를 새로 만들지 못했어요. 다시 시도해 주세요.');
              confirmReissue = false;
              drawReissue();
            }
          },
        }, confirmReissue ? '네, 새 링크로 바꿀게요' : '링크 재발급'),
        confirmReissue ? h('button', { class: 'btn', type: 'button', onclick: () => { confirmReissue = false; drawReissue(); } }, '취소') : null));
  };
  drawReissue();

  const linkInput = h('input', { class: 'input', type: 'text', readOnly: true, value: link, 'aria-label': '공유 링크', onfocus: (e) => e.target.select() });

  return h('div', { class: 'stack' },
    h('section', { class: 'card stack' }, h('h3', null, '나는 누구예요?'), roleSwitch,
      h('p', { class: 'small muted' }, '이 기기에만 저장돼요. 일정·회고의 작성자 표시에 쓰여요.')),

    h('section', { class: 'card stack' }, h('h3', null, '아이 정보'),
      h('label', { class: 'field' }, '별명',
        h('input', { type: 'text', value: profile.childName || '', maxLength: 20, onchange: (e) => saveProfile({ childName: e.target.value.trim() }) })),
      h('label', { class: 'field' }, '생년월일',
        h('input', { type: 'date', value: profile.childBirth || '', onchange: (e) => saveProfile({ childBirth: e.target.value }) })),
      age != null ? h('p', { class: 'small muted' }, `지금 ${age}개월이에요.`) : null),

    h('section', { class: 'card stack' }, h('h3', null, '회고'),
      h('label', { class: 'check-line' },
        h('input', {
          type: 'checkbox', checked: profile.hideUntilBoth !== false,
          onchange: (e) => saveProfile({ hideUntilBoth: e.target.checked }),
        }), '서로 작성하기 전에는 상대 글 숨기기'),
      h('p', { class: 'small muted' }, '상대 글에 영향받지 않고 내 생각을 먼저 쓰도록 돕는 화면상의 설정이에요.')),

    h('section', { class: 'card stack' }, h('h3', null, '공유 링크'),
      h('p', { class: 'small' }, '이 링크를 아는 사람은 누구나 보고 고칠 수 있어요. 아내/남편 외에는 공유하지 마세요.'),
      linkInput,
      h('button', {
        class: 'btn primary', type: 'button',
        onclick: async () => {
          try { await navigator.clipboard.writeText(link); toast('링크를 복사했어요'); } catch { linkInput.select(); toast('링크를 선택했어요. 길게 눌러 복사해 주세요'); }
        },
      }, '링크 복사'),
      state.storeMode === 'local'
        ? h('p', { class: 'small muted' }, '지금은 체험 모드라 이 기기(브라우저)에만 저장돼요. Firebase를 연결하면 이 링크로 두 사람이 함께 쓸 수 있어요. (docs/firebase-setup.md)')
        : null,
      h('hr'),
      h('strong', null, '링크가 새어 나갔다면'), reissue),

    h('section', { class: 'card stack' }, h('h3', null, '백업'),
      h('p', { class: 'small muted' }, '일정·회고·준비물을 파일로 저장하거나 불러와요. 가족 코드는 파일에 들어가지 않아요.'),
      h('div', { class: 'row' },
        h('button', {
          class: 'btn', type: 'button',
          onclick: async () => {
            const dump = await ctx.store.exportAll();
            const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
            const a = h('a', { href: URL.createObjectURL(blob), download: `육아캘린더-백업-${ctx.today()}.json` });
            document.body.append(a);
            a.click();
            a.remove();
            toast('백업 파일을 저장했어요');
          },
        }, '내보내기'),
        h('label', { class: 'btn' }, '불러오기',
          h('input', {
            type: 'file', accept: 'application/json,.json', style: { display: 'none' },
            onchange: async (e) => {
              const file = e.target.files[0];
              if (!file) return;
              try {
                await ctx.store.importAll(JSON.parse(await file.text()));
                toast('불러왔어요. 같은 항목은 덮어써요');
              } catch (err) {
                toast(`불러오지 못했어요: ${err.message}`);
              }
              e.target.value = '';
            },
          })))));
}
