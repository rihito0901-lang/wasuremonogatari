// 戦闘画面。計算結果（イベント）を受けとって見せ、コマンドを集める
import { SKILLS, MONS, JOBS, ITEMS, STATUS, STATS, ELEM, skillDesc, elemMul, BOSSES } from './data.js';
import { monSprite, person, heroLook, battleBg } from './art.js';
import { $, el, btn, wait, Pixel, bar, pushBack, focusFirst } from './ui.js';
import { sfx } from './audio.js';
const FX = { h: ['#f08a3c', '#f8d048', '#e0483e'], w: ['#68c8e8', '#4878d8', '#fff8e8'], s: ['#f8d048', '#f080a8', '#fff8e8'], p: ['#fff8e8', '#e4e4f0', '#c08850'], d: ['#8858c8', '#283868', '#c8b8e8'], '-': ['#fff8e8', '#f8d048', '#fff8e8'], heal: ['#90f0a0', '#fff8e8', '#58b858'], tame: ['#f080a8', '#fff8e8', '#f8d048'] };
let px;
export class BattleView {
  constructor({ units, me = 0, side = 0, theme = 'meadow', speed = 1, seen = {}, count = {} }) {
    Object.assign(this, { me, side, theme, seen, count, speed, auto: false, parts: [], nums: [] });
    this.u = units.map((u, i) => ({ ...u, id: i, max: { ...u.max }, ail: { ...u.ail }, buff: { ...u.buff }, ox: 0, oy: 0, fl: 0, al: u.gone || u.hp <= 0 ? 0 : 1 }));
    $('#battle').hidden = false; $('#field').hidden = true; $('#log').textContent = ''; $('#cmd').replaceChildren();
    px ||= new Pixel($('#bcv'), 136); px.fit(); this.t0 = performance.now(); this.live = true;
    this.foes = this.u.filter(u => u.side !== side); this.mine = this.u.filter(u => u.side === side);
    this.cards(); this.loop();
    $('#bstage').onclick = e => this.tap(e);
  }
  close() { this.live = false; $('#battle').hidden = true; $('#field').hidden = false; this.cancel?.(); }
  sprite(u) { return u.kind === 'hero' ? person(heroLook(Object.hasOwn(JOBS, u.job) ? u.job : 'sword', JOBS, u.c), u.side === this.side ? 3 : 0, 0) : monSprite(Object.hasOwn(MONS, u.sp) ? u.sp : 'poyon', u.shiny); }
  place() {
    const W = px.w, H = px.h, vis = this.foes.filter(u => u.al > 0 || u.hp > 0 && !u.gone), n = vis.length;
    const wide = vis.some(u => u.kind === 'hero') ? 1 : n <= 2 ? 2 : 1;
    vis.forEach((u, i) => { u.k = u.boss || u.kind === 'hero' ? 2 : wide; if (u.boss && 96 > H * .7) u.k = 1; const gap = Math.min(u.k === 2 && wide === 2 ? 66 : 40, (W - 4) / n); u.tx = W / 2 + (i - (n - 1) / 2) * gap; u.ty = H * .75 + (n > 2 && i % 2 ? 7 : 0); });
    // 自分たちは画面に出さない（正面に敵だけが見える）。数字は上の名前の下に出す
    const m = this.mine.length === 5 ? 5 : Math.min(4, this.mine.length); this.mine.forEach((u, i) => { u.tx = W * (i % m + .5) / m; u.ty = 30; });
    for (const u of this.u) { if (u.x == null) { u.x = u.tx; u.y = u.ty; } u.x += (u.tx - u.x) * .15; u.y += (u.ty - u.y) * .3; }
  }
  loop() {
    if (!this.live) return; requestAnimationFrame(() => this.loop());
    if (!px.w) return; const x = px.x, t = (performance.now() - this.t0) / 1000; this.place();
    x.drawImage(battleBg(Object.hasOwn({ town: 1, meadow: 1, cave: 1, desert: 1, library: 1, night: 1, castle: 1, snow: 1, sea: 1, blank: 1 }, this.theme) ? this.theme : 'meadow', px.w, px.h), 0, 0);
    for (const u of this.foes) {
      if (u.hp <= 0 && u.al > 0) u.al = Math.max(0, u.al - .05); if (u.gone) u.al = Math.max(0, u.al - .07); if (u.hp > 0 && !u.gone) u.al = Math.min(1, u.al + .08);
      if (u.al <= 0 && u.side !== this.side) continue;
      const s = this.sprite(u), w = s.width * u.k, h = s.height * u.k, foe = u.side !== this.side;
      const bob = u.ail.par || u.hp <= 0 ? 0 : Math.round(Math.sin(t * (u.ail.slp ? 1.2 : 2.6) + u.id * 1.7) * (foe ? 1.4 : .7));
      u.ox *= .8; u.oy *= .8; u.sh = Math.max(0, (u.sh || 0) - .06); const X = Math.round(u.x - w / 2 + u.ox + (u.sh ? Math.sin(t * 90) * 4 * u.sh : 0)), Y = Math.round(u.y - h + u.oy + bob);
      if (foe) { x.globalAlpha = .25 * u.al; x.fillStyle = '#000'; x.beginPath(); x.ellipse(u.x, u.y, w * .38, 3 * u.k, 0, 0, 7); x.fill(); }
      x.globalAlpha = u.hp <= 0 && !foe ? .3 : u.al; x.drawImage(s, X, Y, w, h);
      if (u.fl > 0) { u.fl--; if (u.fl % 4 < 2) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = .8; x.drawImage(s, X, Y, w, h); x.globalCompositeOperation = 'source-over'; } }
      x.globalAlpha = 1; u.top = Y; u.box = [X, Y, w, h];
      if (this.pickable?.includes(u.id) && t % .6 < .4) { x.fillStyle = '#1a1423'; x.fillRect(u.x - 4, Y - 9, 9, 3); x.fillStyle = '#f8d048'; x.fillRect(u.x - 3, Y - 8, 7, 1); x.fillRect(u.x - 2, Y - 7, 5, 1); x.fillRect(u.x - 1, Y - 6, 3, 1); x.fillRect(u.x, Y - 5, 1, 1); }
    }
    this.parts = this.parts.filter(p => (p.l -= .03) > 0); for (const p of this.parts) { p.x += p.vx; p.y += p.vy; p.vy += p.g; x.fillStyle = p.c; x.globalAlpha = Math.min(1, p.l * 2); x.fillRect(p.x | 0, p.y | 0, p.s, p.s); } x.globalAlpha = 1;
    px.flush(); const c = px.cx, s = px.s;
    this.nums = this.nums.filter(n => (n.l -= .022) > 0); c.textAlign = 'center'; c.lineJoin = 'round';
    for (const n of this.nums) { const k = 1 - n.l, yy = (n.y - Math.sin(Math.min(1, k * 2.2) * Math.PI / 2) * 13) * s; c.globalAlpha = Math.min(1, n.l * 3); c.font = `${Math.round(n.z * s)}px DotGothic16, monospace`; c.lineWidth = s * 2; c.strokeStyle = '#1a1423'; c.strokeText(n.t, n.x * s, yy); c.fillStyle = n.c; c.fillText(n.t, n.x * s, yy); } c.globalAlpha = 1;
  }
  num(u, t, c, z = 13) { this.nums.push({ x: Math.max(14, Math.min(px.w - 14, u.x)) + (Math.random() * 10 - 5), y: Math.max(18, Math.min(px.h - 8, u.y - 16)), t: String(t), c, z, l: 1 }); }
  burst(u, k, n = 14) { const cs = FX[k] || FX['-'], up = k === 'heal' || k === 'tame'; for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = .5 + Math.random() * 1.8; this.parts.push({ x: u.x + (up ? Math.random() * 26 - 13 : 0), y: u.y - (up ? 2 : 16), vx: up ? 0 : Math.cos(a) * v, vy: up ? -.6 - Math.random() : Math.sin(a) * v, g: up ? 0 : .05, c: cs[i % 3], s: 1 + (Math.random() * 3 | 0), l: .6 + Math.random() * .4 }); } }
  tap(e) { if (this.pickable && this.onpick) { const r = $('#bcv').getBoundingClientRect(), X = (e.clientX - r.left) / r.width * px.w, Y = (e.clientY - r.top) / r.height * px.h; const hit = this.u.filter(u => this.pickable.includes(u.id) && u.box).map(u => [u, Math.hypot(u.box[0] + u.box[2] / 2 - X, u.box[1] + u.box[3] / 2 - Y)]).sort((a, b) => a[1] - b[1])[0]; if (hit && hit[1] < 34) this.onpick(hit[0].id); } else this.skip = 1; }
  cards() {
    const w = $('#cards'); w.replaceChildren(); w.style.setProperty('--n', this.mine.length === 5 ? 5 : Math.min(4, this.mine.length));
    for (const u of this.mine) { const c = el('div', 'card' + (u.owner === this.me ? '' : ' other') + (u.hp <= 0 ? ' down' : '') + (this.now === u.id ? ' now' : '')); const st = Object.keys(u.ail).map(a => STATUS[a]?.[0]).join('') || Object.keys(u.buff).filter(k => u.buff[k]).map(k => ({ atk: '攻', def: '守', mag: '魔', spd: '速' })[k] + (u.buff[k] > 0 ? '↑' : '↓')).join(''); c.append(el('strong', '', u.name), el('span', 'v', 'H', el('b', u.hp <= u.max.hp * .3 ? 'low' : '', u.hp)), el('span', 'v', 'M', el('b', '', u.mp)), el('small', '', st || `Lv${u.lv}`)); w.append(c); }
  }
  quake() { const b = $('#bstage'); b.classList.remove('quake'); void b.offsetWidth; b.classList.add('quake'); }
  log(s) { const l = $('#log'); l.append(el('p', '', s)); while (l.children.length > 2) l.firstChild.remove(); }
  async pause(ms) { ms /= this.speed; const t = performance.now(); this.skip = 0; while (performance.now() - t < ms && !this.skip) await wait(16); }
  async play(events) {
    $('#cmd').replaceChildren(el('p', 'hint', this.auto ? '' : 'タップで早送り')); if (this.auto) $('#cmd').append(btn('オートをとめる', () => { this.auto = false; $('#cmd').replaceChildren(); }, 'wide'));
    for (let i = 0; i < events.length; i++) {
      const e = events[i], u = this.u[e.u], foe = u && u.side !== this.side;
      switch (e.t) {
        case 'msg': this.log(e.s); await this.pause(620); break;
        case 'act': this.log(e.s); if (u) { u.oy = foe ? 9 : -9; } if (e.sk && Object.hasOwn(SKILLS, e.sk)) sfx(SKILLS[e.sk].k === 'mag' ? 'magic' : 'ok'); if (e.sk === 'tame') sfx('call'); await this.pause(420); break;
        case 'dmg': u.hp = e.hp; u.fl = 10; u.sh = 1; if (!foe) this.quake(); this.burst(u, e.e || '-', e.crit ? 24 : 12); this.num(u, e.v, e.psn ? '#c8a0f0' : e.crit ? '#f8d048' : foe ? '#fff8e8' : '#ff9a90', e.crit ? 18 : 14); if (e.crit) this.log('かいしんの いちげき！'); if (e.em > 1) this.num({ x: u.x, y: u.y - 14 }, 'よわい！', '#f8d048', 9); sfx(e.crit ? 'crit' : foe ? 'hit' : 'hurt'); this.cards(); await this.pause(events[i + 1]?.t === 'dmg' ? 190 : 380); break;
        case 'heal': u.hp = e.hp; if (e.v) { this.burst(u, 'heal'); this.num(u, '+' + e.v, '#90f0a0'); sfx('heal'); } this.cards(); await this.pause(300); break;
        case 'rev': u.hp = e.hp; this.burst(u, 'heal', 24); this.log(`${u.name}は 目をさました！`); sfx('heal'); this.cards(); await this.pause(500); break;
        case 'miss': this.num(u, 'ミス', '#c8b8e8', 11); sfx('miss'); await this.pause(320); break;
        case 'resist': this.num(u, 'きかない', '#c8b8e8', 10); await this.pause(240); break;
        case 'die': u.hp = 0; u.ail = {}; this.log(foe && u.kind === 'foe' ? `${u.name}を たおした！` : `${u.name}は たおれた！`); sfx('die'); this.cards(); await this.pause(420); break;
        case 'gone': u.gone = 1; sfx('run'); await this.pause(300); break;
        case 'mp': u.mp = e.mp; this.cards(); break;
        case 'ail': if (e.off) delete u.ail[e.a]; else { u.ail[e.a] = 1; this.num(u, STATUS[e.a], '#c8a0f0', 11); this.log(`${u.name}は「${STATUS[e.a]}」に なった！`); sfx('debuff'); await this.pause(420); } this.cards(); break;
        case 'cure': u.ail = {}; this.cards(); break;
        case 'buff': u.buff[e.k] = e.b; this.num(u, STATS[e.k] + (e.v > 0 ? '↑' : '↓'), e.v > 0 ? '#90f0a0' : '#f0a0a0', 10); sfx(e.v > 0 ? 'buff' : 'debuff'); this.cards(); await this.pause(240); break;
        case 'use': this.onuse?.(e.i); break;
        case 'tame': this.burst(u, 'tame', 20); await this.pause(700); if (e.ok) { u.gone = 1; sfx('join'); } break;
        case 'end': break;
      }
    }
  }
  sync(s) { s.forEach((v, i) => { const u = this.u[i]; if (u) { u.hp = v.hp; u.mp = v.mp; u.ail = { ...v.ail }; u.buff = { ...v.buff }; u.gone = v.gone; } }); this.cards(); }
  cost(u, s) { return Math.ceil(s.mp * (u.tr.includes('save') ? .75 : 1)); }
  // 自分の仲間のコマンドを集める。opt: {tame,run,items,rate}。取り消されたら null
  async command(opt = {}) {
    if (this.auto) { await wait(150); return []; }
    const team = this.mine.filter(u => u.owner === this.me && u.hp > 0 && !u.gone), out = []; let dead = false;
    const cancelled = new Promise(r => { this.cancel = () => { dead = true; r(null); }; });
    const panel = $('#cmd'); const used = {};
    const menu = (title, items, bk) => new Promise(res => {
      const off = bk ? pushBack(() => { off(); sfx('back'); res(-1); }) : pushBack(() => {});
      const g = el('div', 'cmds ' + (items.some(i => i.d) ? 'long' : items.at(-1)?.k === 'auto' ? 'three' : '')); items.forEach((it, i) => { const b = btn('', () => { off(); sfx('ok'); res(i); }, it.cls || ''); b.append(el('span', '', it.n)); if (it.r) b.append(el('em', '', it.r)); if (it.d) b.append(el('small', '', it.d)); b.disabled = !!it.off; g.append(b); });
      const h = el('div', 'cmd-h', null, el('p', '', title)); if (bk) h.append(btn('もどる', () => { off(); sfx('back'); res(-1); }, 'ghost'));
      panel.replaceChildren(h, g); focusFirst(g); this.onpick = id => { const i = items.findIndex(t => t.id === id); if (i >= 0) { off(); sfx('ok'); res(i); } }; cancelled.then(() => off());
    });
    const target = async (title, us, note) => {
      if (us.length === 1 && us[0].side !== this.side && !note) return us[0].id;
      this.pickable = us.map(u => u.id); const i = await menu(title, us.map(u => ({ n: u.name, id: u.id, r: note ? note(u) : u.side === this.side ? `${u.hp}/${u.max.hp}` : '' })), 1); this.pickable = null; this.onpick = null; return i < 0 ? -1 : us[i].id;
    };
    const flow = async () => {
      for (let i = 0; i < team.length;) {
        const u = team[i]; this.now = u.id; this.cards(); const foes = this.u.filter(t => t.side !== this.side && t.hp > 0 && !t.gone), al = this.mine.filter(t => !t.gone);
        const hero = u.kind === 'hero', first = i === 0;
        const items = [{ n: 'たたかう', k: 'atk' }, { n: 'とくぎ', k: 'skill', off: !u.skills.length, r: u.ail.sil ? 'ちんもく' : '' }, { n: 'ぼうぎょ', k: 'guard' }];
        if (opt.items) items.push({ n: 'どうぐ', k: 'item' }); if (first && opt.tame) items.push({ n: 'なまえをよぶ', k: 'tame', cls: 'call' }); if (hero && first && opt.run) items.push({ n: 'にげる', k: 'run' }); items.push({ n: 'オート', k: 'auto', cls: 'sub' });
        const c = await menu(`${u.name}は どうする？`, items, i > 0); if (dead) return;
        if (c < 0) { i--; out.pop(); continue; } const k = items[c].k;
        if (k === 'auto') { this.auto = true; return; } if (k === 'run') { out.length = 0; out.push({ u: u.id, a: 'run' }); return; } if (k === 'guard') { out[i++] = { u: u.id, a: 'guard' }; continue; }
        if (k === 'atk') { const t = await target('だれを こうげきする？', foes); if (dead) return; if (t < 0) continue; out[i++] = { u: u.id, a: 'atk', t }; continue; }
        if (k === 'skill') {
          const ss = u.skills.map(s => SKILLS[s]).filter(Boolean), j = await menu('どの とくぎ？', ss.map(s => ({ n: s.n, r: 'MP' + this.cost(u, s), d: skillDesc(s), off: u.mp < this.cost(u, s) || u.ail.sil && s.mp })), 1); if (dead) return; if (j < 0) continue;
          const s = ss[j]; let t = u.id; if (s.t === 'e1') t = await target(`${s.n}を だれに？`, foes, s.e !== '-' ? x => { const m = x.sp && Object.hasOwn(MONS, x.sp) && this.seen[x.sp] ? elemMul(s.e, x.e) : 0; return m > 1 ? '◎' : m && m < 1 ? '△' : ''; } : null); if (s.t === 'a1') t = await target(`${s.n}を だれに？`, s.k === 'revive' ? al.filter(a => a.hp <= 0) .concat(al.filter(a => a.hp > 0)) : al.filter(a => a.hp > 0)); if (dead) return; if (t < 0) continue; out[i++] = { u: u.id, a: 'skill', s: s.id, t }; continue;
        }
        const have = Object.keys(this.count).filter(id => ITEMS[id]?.u && this.count[id] - out.slice(0, i).filter(o => o?.i === id).length > 0);
        if (k === 'item') {
          const is = have.filter(id => ITEMS[id].u[0] !== 'exit'), j = await menu(is.length ? 'なにを つかう？' : 'つかえる道具が ない。', is.map(id => ({ n: ITEMS[id].n, r: '×' + this.count[id], d: ITEMS[id].d })), 1); if (dead) return; if (j < 0) continue;
          if (ITEMS[is[j]].u[0] === 'tame') { out[i++] = { u: u.id, a: 'item', i: is[j], t: u.id }; continue; }
          const t = await target('だれに つかう？', ITEMS[is[j]].u[0] === 'st' ? foes : ITEMS[is[j]].u[0] === 'rev' ? al.filter(a => a.hp <= 0).concat(al.filter(a => a.hp > 0)) : al.filter(a => a.hp > 0)); if (dead) return; if (t < 0) continue; out[i++] = { u: u.id, a: 'item', i: is[j], t }; continue;
        }
        if (k === 'tame') {
          const tags = have.filter(id => ITEMS[id].u[0] === 'tame'); let it;
          if (tags.length && !opt.boss) { const j = await menu('クッキーを なげる？', [{ n: 'つかわない' }, ...tags.map(id => ({ n: ITEMS[id].n, r: '×' + this.count[id] }))], 1); if (dead) return; if (j < 0) continue; if (j) it = tags[j - 1]; }
          const t = await target('だれの なまえを よぶ？', foes, x => { const r = opt.rate(x.id, u.id, it ? ITEMS[it].u[1] : 1); return r ? r + '%' : '？？'; }); if (dead) return; if (t < 0) continue; out[i++] = { u: u.id, a: 'tame', t, i: it }; continue;
        }
      }
    };
    await Promise.race([flow(), cancelled]); this.pickable = null; this.onpick = null; this.now = null; this.cancel = null; this.cards(); panel.replaceChildren(); return dead ? null : out;
  }
}
