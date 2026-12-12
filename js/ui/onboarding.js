// 첫 접속: "나는 누구예요?" — 선택은 이 기기에 저장되고 작성자 표시에 쓰인다.
import { h } from './dom.js';

export function askRole(onPick) {
  const modal = h('div', { class: 'backdrop center', role: 'dialog', 'aria-modal': 'true', 'aria-label': '나는 누구예요?' },
    h('div', { class: 'modal stack' },
      h('h2', null, '나는 누구예요?'),
      h('p', { class: 'muted' }, '일정과 회고에 누가 적었는지 표시하는 데 써요. 이 기기에만 저장되고, 설정에서 바꿀 수 있어요.'),
      ['wife', 'husband'].map((role) => h('button', {
        class: 'btn who-btn', type: 'button',
        onclick: () => { modal.remove(); onPick(role); },
      }, role === 'wife' ? '아내예요' : '남편이에요'))));
  document.getElementById('overlay-root').append(modal);
  modal.querySelector('button').focus();
}
