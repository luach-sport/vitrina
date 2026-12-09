// Small reusable pieces of the phone app: toast, bottom sheet, confirm, toggles, segmented choices, fields.
import { h, clear } from '../core/dom.js';
import { t } from '../i18n/index.js';
import { icon } from './icons.js';

export function toast(text, ms = 2600) {
  const el = document.getElementById('toast');
  el.textContent = text; el.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => { el.hidden = true; }, ms);
}

// Bottom sheet. Returns { el, close }. build(body, close) fills it.
const stack = [];
export function sheet(title, build, opts = {}) {
  const root = document.getElementById('sheets');
  const body = h('div.sheet-body');
  const card = h('div.sheet' + (opts.tall ? '.tall' : ''), { role: 'dialog' },
    h('div.sheet-head', h('h2', title), h('button.icon-btn', { 'aria-label': t('close'), onclick: () => close() }, icon('x'))),
    body);
  const wrap = h('div.sheet-wrap', { onclick: (e) => { if (e.target === wrap) close(); } }, card);
  root.appendChild(wrap);
  requestAnimationFrame(() => wrap.classList.add('open'));
  let closed = false;
  function close(result) {
    if (closed) return; closed = true;
    wrap.classList.remove('open');
    setTimeout(() => wrap.remove(), 220);
    stack.splice(stack.indexOf(close), 1);
    opts.onClose && opts.onClose(result);
  }
  stack.push(close);
  build(body, close);
  return { el: body, close, rebuild: () => { clear(body); build(body, close); } };
}
export const closeTopSheet = () => { if (!stack.length) return false; stack[stack.length - 1](); return true; };

export function confirmBox(text, okText = t('ok'), danger = false) {
  return new Promise((resolve) => {
    sheet('', (body, close) => {
      body.append(
        h('p.confirm-text', text),
        h('div.row-btns',
          h('button.btn', { onclick: () => close(false) }, t('cancel')),
          h('button.btn.' + (danger ? 'danger' : 'primary'), { onclick: () => close(true) }, okText))
      );
    }, { onClose: (r) => resolve(!!r) });
  });
}

export function toggle(checked, onChange) {
  const inp = h('input', { type: 'checkbox', checked: !!checked, onchange: () => onChange(inp.checked) });
  return h('label.switch', inp, h('span.slider'));
}

// seg([{ v, label }], value, onChange)
export function seg(options, value, onChange) {
  const wrap = h('div.seg');
  const paint = (val) => [...wrap.children].forEach((b, i) => b.classList.toggle('on', options[i].v === val));
  options.forEach((o) => wrap.appendChild(h('button', { type: 'button', onclick: () => { paint(o.v); onChange(o.v); } }, o.label)));
  paint(value);
  return wrap;
}

export const field = (label, control, hint) => h('label.field', h('span.field-label', label), control, hint ? h('span.field-hint', hint) : null);
export const row = (label, control, ic) => h('div.set-row', ic ? icon(ic, 20) : null, h('span.set-label', label), control);
export const group = (title, ...kids) => h('section.group', title ? h('h3', title) : null, ...kids);
