// 会話ウィンドウ・選択肢などの共通部品
import { sfx } from './audio.js';
export const $ = s => document.querySelector(s);
export function el(tag, cls, text, ...kids) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; e.append(...kids); return e; }
export const wait = ms => new Promise(r => setTimeout(r, ms));
export function btn(text, fn, cls = '') { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', e => { e.stopPropagation(); fn(e); }); return b; }
const stack = []; // キャンセル（Xキー・もどる）の受け先
export const pushBack = f => { stack.push(f); return () => { const i = stack.indexOf(f); if (i >= 0) stack.splice(i, 1); }; };
export const back = () => stack.at(-1)?.();
export const modal = () => stack.length > 0 || !!$('#talk:not([hidden])');

let adv = null;
export const advance = () => adv?.();
export async function say(name, text) {
  const box = $('#talk'), body = $('#talk-body'), nm = $('#talk-name');
  for (const line of [].concat(text)) {
    if (!line) continue;
    box.hidden = false; nm.textContent = name || ''; nm.hidden = !name; body.textContent = ''; box.classList.remove('done');
    await new Promise(res => {
      let i = 0, fin = false; const chars = [...line];
      const done = () => { fin = true; body.textContent = line; box.classList.add('done'); clearInterval(t); };
      const t = setInterval(() => { i++; body.textContent = chars.slice(0, i).join(''); if (i % 3 === 0) sfx('text'); if (i >= chars.length) done(); }, 28);
      const born = performance.now();
      adv = () => { if (performance.now() - born < 90) return; if (!fin) done(); else { adv = null; sfx('ok'); res(); } };
    });
  }
  box.hidden = true;
}
// 画面下から出る選択肢。戻り値は番号、やめたら -1
export function choose(title, opts, o = {}) {
  return new Promise(res => {
    const w = el('div', 'sheet'), list = el('div', 'list' + (o.grid ? ' grid' : ''));
    const end = i => { off(); shade.remove(); res(i); };
    w.append(el('p', 'sheet-t', title));
    opts.forEach((t, i) => { const b = btn('', () => { sfx('ok'); end(i); }); if (o.icon) b.append(o.icon(i)); if (typeof t === 'string') b.append(el('span', '', t)); else { b.append(el('span', '', t.n, ...(t.d ? [el('small', '', t.d)] : []))); if (t.r) b.append(el('em', '', t.r)); if (t.off) b.disabled = true; } list.append(b); });
    w.append(list); if (!o.noBack) w.append(btn('やめる', () => { sfx('back'); end(-1); }, 'ghost'));
    const shade = el('div', 'shade', null, w); $('#game').append(shade); focusFirst(list);
    const off = pushBack(() => { if (!o.noBack) { sfx('back'); end(-1); } });
  });
}
export const yes = async (t, a = 'はい', b = 'いいえ') => (await choose(t, [a, b], { noBack: 1 })) === 0;
export function prompt(title, val = '', o = {}) {
  return new Promise(res => {
    const inp = el('input'); inp.value = val; inp.maxLength = o.max || 8; inp.id = 'prompt-input'; inp.setAttribute('aria-label', title); if (o.num) { inp.inputMode = 'numeric'; inp.pattern = '[0-9]*'; }
    const end = v => { off(); shade.remove(); res(v); };
    const f = el('form', 'sheet', null, el('p', 'sheet-t', title), inp, el('div', 'row', null, ...(o.noBack ? [] : [btn('やめる', () => end(null), 'ghost')]), Object.assign(el('button', 'main', 'けってい'), { type: 'submit' })));
    f.addEventListener('submit', e => { e.preventDefault(); const v = inp.value.trim(); if (v) end(v); });
    const shade = el('div', 'shade', null, f), off = pushBack(() => { if (!o.noBack) end(null); }); $('#game').append(shade); inp.focus();
  });
}
export function toast(t, ms = 2200) { const e = el('div', 'toast', t); $('#toasts').append(e); setTimeout(() => e.classList.add('bye'), ms); setTimeout(() => e.remove(), ms + 400); }
export function focusFirst(root) { if (matchMedia('(hover:hover)').matches) root.querySelector('button:not(:disabled)')?.focus({ preventScroll: true }); }
// 全画面ページ（メニュー用）。draw(body, page) を呼び直して更新する
export function page(title, draw) {
  return new Promise(res => {
    const body = el('div', 'pg-body'), h = el('h2', '', title);
    const end = v => { off(); root.remove(); res(v); };
    const root = el('section', 'page', null, el('header', '', null, btn('もどる', () => { sfx('back'); end(); }, 'ghost'), h), body);
    const p = { end, title: t => { h.textContent = t; }, redraw: () => { const y = body.scrollTop; body.replaceChildren(); draw(body, p); body.scrollTop = y; } };
    const off = pushBack(() => { sfx('back'); end(); });
    $('#game').append(root); p.redraw(); focusFirst(body);
  });
}
export function spriteEl(cv, px) { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; c.getContext('2d').drawImage(cv, 0, 0); c.className = 'spr'; if (px) { c.style.width = px + 'px'; } return c; }
export function bar(v, m, cls) { const b = el('i', 'bar ' + cls), f = el('b'); f.style.width = Math.max(0, Math.min(100, v / m * 100)) + '%'; b.append(f); return b; }

// ドット絵用キャンバス。内部は小さく描き、整数倍で拡大する
export class Pixel {
  constructor(cv, W) { this.cv = cv; this.W = W; this.lo = document.createElement('canvas'); this.x = this.lo.getContext('2d'); this.fit(); new ResizeObserver(() => this.fit()).observe(cv.parentElement); }
  fit() {
    const r = this.cv.parentElement.getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1); if (!r.width || !r.height) return;
    this.s = Math.max(1, Math.round(Math.min(r.width, r.height * 1.25) * dpr / this.W)); this.cv.width = Math.round(r.width * dpr); this.cv.height = Math.round(r.height * dpr);
    this.w = this.lo.width = Math.ceil(this.cv.width / this.s); this.h = this.lo.height = Math.ceil(this.cv.height / this.s); this.x.imageSmoothingEnabled = false; this.cx = this.cv.getContext('2d'); this.cx.imageSmoothingEnabled = false;
  }
  flush() { this.cx.imageSmoothingEnabled = false; this.cx.drawImage(this.lo, 0, 0, this.w * this.s, this.h * this.s); }
}
