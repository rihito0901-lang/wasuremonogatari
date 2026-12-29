// 戦闘の計算だけを行う。画面には触らない（一人用も通信も同じものを使う）
import { SKILLS, MONS, JOBS, EQUIP, ITEMS, TRAITS, STATS, STATUS, ELEM, statAt, elemMul, itemName, MAX_LV, MAX_JLV, BOSSES } from './data.js';

export const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const KEYS = ['hp', 'mp', 'atk', 'def', 'mag', 'spd'];

// 主人公の能力をまとめて計算。h = {name,lv,job,jobs:{id:{lv,nodes:[]}},eq:{w,a,c}}
export function heroStats(h) {
  const pct = Object.fromEntries(KEYS.map((k, i) => [k, JOBS[h.job].mul[i]]));
  const skills = [], traits = new Set();
  for (const j in h.jobs) for (const i of h.jobs[j].nodes) {
    const [t, v] = JOBS[j].tree[i].split(':');
    if (t === 's' && !skills.includes(v)) skills.push(v);
    if (t === 't') traits.add(v);
    if (t === 'p') { const [k, n] = v.split('+'); pct[k] += +n; }
  }
  const st = Object.fromEntries(KEYS.map(k => [k, statAt(k, h.lv, pct[k])]));
  for (const s in h.eq) { const e = EQUIP[h.eq[s]]; if (!e) continue; for (const k in e.b) st[k] += e.b[k]; if (e.tr) traits.add(e.tr); }
  return { st, skills, traits: [...traits] };
}
export function monStats(m) {
  const d = MONS[m.sp], bonus = (m.shiny ? 1.1 : 1) * (1 + (m.plus || 0) * .02);
  const st = Object.fromEntries(KEYS.map((k, i) => [k, statAt(k, m.lv, d.b[i] * bonus)]));
  return { st, skills: d.sk.filter(([l]) => l <= m.lv).map(([, s]) => s), traits: [d.tr] };
}
const unit = (o, s) => ({ ...o, st: s.st, max: { hp: s.st.hp, mp: s.st.mp }, hp: Math.min(o.hp ?? s.st.hp, s.st.hp), mp: Math.min(o.mp ?? s.st.mp, s.st.mp), skills: s.skills, tr: s.traits, buff: { atk: 0, def: 0, mag: 0, spd: 0 }, ail: {}, guard: 0 });
export const heroUnit = (h, side, owner) => unit({ kind: 'hero', c: h.c, name: h.name, job: h.job, lv: h.lv, e: '-', side, owner, hp: h.hp, mp: h.mp }, heroStats(h));
export const monUnit = (m, side, owner) => unit({ kind: 'mon', sp: m.sp, shiny: !!m.shiny, name: m.nick || MONS[m.sp].n, lv: m.lv, e: MONS[m.sp].e, side, owner, hp: m.hp, mp: m.mp }, monStats(m));
export function foeUnit(sp, lv, o = {}) {
  const boss = BOSSES.includes(sp), u = unit({ kind: 'foe', sp, name: MONS[sp].n, lv, e: MONS[sp].e, side: 1, owner: -1, boss, shiny: !!o.shiny }, monStats({ sp, lv, shiny: o.shiny }));
  if (!boss) u.max.hp = u.hp = Math.max(1, Math.floor(u.hp * .72));
  if (o.hpMul) u.max.hp = u.hp = Math.floor(u.hp * o.hpMul);
  u.acts = o.acts || 1;
  return u;
}

// 通信相手から来たデータは信用せず、範囲を直してから使う
export function cleanParty(p, level) {
  const int = (v, a, b) => Math.min(b, Math.max(a, Math.floor(+v) || a));
  const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
  const human = h => {
    h = h || {}; const jobs = {};
    for (const j of Object.keys(JOBS)) { const q = h.jobs?.[j]; if (!q) continue; const lv = int(q.lv, 1, MAX_JLV); const nodes = [...new Set((Array.isArray(q.nodes) ? q.nodes : []).map(Number))].filter(i => Number.isInteger(i) && i >= 0 && i < 8); let sp = lv; jobs[j] = { lv, nodes: nodes.filter(i => (sp -= NODE_COST[i]) >= 0) }; }
    const eq = {}; for (const s of ['w', 'a', 'c']) if (own(EQUIP, h.eq?.[s]) && EQUIP[h.eq[s]].s === s) eq[s] = h.eq[s];
    return { c: ['mina', 'gard', 'lize'].includes(h.c) ? h.c : undefined, name: String(h.name || 'アルト').slice(0, 8), lv: level || int(h.lv, 1, MAX_LV), job: own(JOBS, h.job) ? h.job : 'sword', jobs, eq };
  };
  const mons = (Array.isArray(p?.mons) ? p.mons : []).slice(0, 1).filter(m => own(MONS, m?.sp) && !BOSSES.includes(m.sp)).map(m => ({ sp: m.sp, lv: level || int(m.lv, 1, MAX_LV), shiny: !!m.shiny, plus: int(m.plus, 0, 10), nick: m.nick ? String(m.nick).slice(0, 8) : undefined }));
  return { hero: human(p?.hero), allies: (Array.isArray(p?.allies) ? p.allies : []).slice(0, 3).map(human), mons };
}
// 主人公、仲間、おともの順にならべる
export const teamUnits = (p, side, owner, max = 5) => [...[p.hero, ...p.allies].map(h => () => heroUnit(h, side, owner)), ...p.mons.map(m => () => monUnit(m, side, owner))].slice(0, max).map(f => f());
export const NODE_COST = [1, 1, 1, 2, 2, 2, 2, 3];
export const nodeOpen = (nodes, i) => !nodes.includes(i) && (i === 0 || (i === 1 || i === 2) && nodes.includes(0) || i > 2 && i < 7 && nodes.includes(i - 2) || i === 7 && (nodes.includes(5) || nodes.includes(6)));

export class Battle {
  // opt: {seed, tame, run, items, kind:'wild'|'boss'|'pvp'|'raid'}
  constructor(units, opt = {}) {
    this.u = units; units.forEach((u, i) => { u.id = i; });
    const names = {}; for (const u of units) if (u.kind === 'foe') (names[u.name] ||= []).push(u);
    for (const n in names) if (names[n].length > 1) names[n].forEach((u, i) => { u.name = n + 'ABCD'[i]; });
    this.opt = opt; this.rnd = mulberry(opt.seed ?? (Math.random() * 1e9 | 0)); this.turn = 0; this.over = null; this.caught = []; this.runTry = 0; this.stolen = [];
    for (const u of units) {
      if (u.kind === 'mon' && units.some(h => h.kind === 'hero' && h.owner === u.owner && h.tr.includes('leader'))) for (const k of ['atk', 'def', 'mag']) u.st[k] = Math.floor(u.st[k] * 1.15);
      if (this.has(u, 'autodef')) u.buff.def = 1; if (this.has(u, 'autoatk')) u.buff.atk = 1;
    }
  }
  has(u, t) { return u.tr.includes(t); }
  live(side) { return this.u.filter(u => u.side === side && u.hp > 0 && !u.gone); }
  ch(p) { return this.rnd() * 100 < p; }
  pick(a) { return a[Math.floor(this.rnd() * a.length)]; }
  stat(u, k) { const b = u.buff[k]; let v = u.st[k] * (b >= 0 ? 1 + b * .25 : 1 / (1 - b * .25)); if (this.has(u, 'pinch') && (k === 'atk' || k === 'mag') && u.hp <= u.max.hp * .3) v *= 1.4; return v; }
  cost(u, s) { return Math.ceil(s.mp * (this.has(u, 'save') ? .75 : 1)); }
  usable(u, id) { return u.skills.includes(id) && !u.ail.sil && u.mp >= this.cost(u, SKILLS[id]); }

  tameRate(t, u, mul = 1) {
    if (t.sp === 'maou' && this.opt.truename) return t.hp < t.max.hp * .35 ? 100 : 0;
    if (!this.opt.tame || t.boss || !MONS[t.sp].tame) return 0;
    return 0;
  }
  // 戦いのあと、たおした相手が起き上がって仲間になりたがるか
  riser(sure) {
    const k = .4 * (this.lure || 1) * (this.u.some(u => u.side === 0 && this.has(u, 'tame')) ? 1.2 : 1);
    return this.u.find(u => u.kind === 'foe' && u.hp <= 0 && !u.boss && MONS[u.sp].tame && (sure || this.ch(MONS[u.sp].tame * k)));
  }
  // ダメージ
  hit(u, t, s, ev, o = {}) {
    if (t.hp <= 0) return;
    const phys = s.k !== 'mag';
    if (!this.has(t, 'metal') && phys && this.ch(3 + (this.has(t, 'eva') ? 8 : 0)) && !t.ail.slp && !t.ail.par) { ev.push({ t: 'miss', u: t.id }); return; }
    let e = s.rainbow ? this.pick(['h', 'w', 's', 'p', 'd']) : s.e;
    const crit = this.ch(4 + (this.has(u, 'crit') ? 10 : 0) + (s.crit || 0));
    let d = phys ? this.stat(u, 'atk') * s.p * 1.05 - this.stat(t, 'def') * .5 * Math.min(1.2, s.p) : this.stat(u, 'mag') * s.p * 1.12 - this.stat(t, 'mag') * .28 * s.p;
    d = Math.max(d, this.stat(u, phys ? 'atk' : 'mag') * s.p * .12);
    const em = elemMul(e, t.e); d *= em;
    if (e !== '-' && this.has(u, 'up' + e)) d *= 1.2;
    if (phys && this.has(t, 'pwall')) d *= .88; if (!phys && this.has(t, 'mwall')) d *= .85;
    if (t.guard) d *= .5; if (crit) d *= 1.6;
    if (this.opt.kind === 'pvp') d *= s.t === 'ea' ? .34 : .44;
    d = Math.max(1, Math.round(d * (.9 + this.rnd() * .2)));
    if (this.has(t, 'metal') && t.kind === 'foe') d = crit ? Math.ceil(t.max.hp / 2) : 1;
    if (d >= t.hp && this.has(t, 'guts') && !t.gutsUsed && t.hp > 1) { d = t.hp - 1; t.gutsUsed = true; ev.push({ t: 'msg', s: `${t.name}は ふんばった！` }); }
    t.hp = Math.max(0, t.hp - d);
    ev.push({ t: 'dmg', u: t.id, v: d, hp: t.hp, crit, em, e });
    if (t.ail.slp && this.ch(60)) { delete t.ail.slp; ev.push({ t: 'ail', u: t.id, a: 'slp', off: 1 }); }
    if (s.drain) this.heal(u, Math.ceil(d * s.drain), ev);
    if (t.hp <= 0) this.die(t, ev, u);
    else if (phys && !o.counter && this.has(t, 'counter') && !t.ail.slp && !t.ail.par && this.ch(25)) { ev.push({ t: 'act', u: t.id, s: `${t.name}の しかえし！` }); this.hit(t, u, { k: 'phys', p: .7, e: '-' }, ev, { counter: 1 }); }
  }
  heal(t, v, ev) { if (t.hp <= 0) return; v = Math.min(v, t.max.hp - t.hp); t.hp += v; ev.push({ t: 'heal', u: t.id, v, hp: t.hp }); }
  die(t, ev, by) { t.ail = {}; t.buff = { atk: 0, def: 0, mag: 0, spd: 0 }; ev.push({ t: 'die', u: t.id }); if (by && by.hp > 0 && this.has(by, 'leech')) this.heal(by, Math.ceil(by.max.hp * .15), ev); }
  ail(t, a, c, ev) {
    if (t.hp <= 0) return; if (t.boss) c *= a === 'psn' ? .6 : .3; if (this.has(t, 'tough')) c *= .4;
    if (t.ail[a]) return;
    if (this.ch(c)) { t.ail[a] = a === 'psn' ? 6 : a === 'sil' ? 4 : t.boss ? 1 : 3; ev.push({ t: 'ail', u: t.id, a }); } else ev.push({ t: 'resist', u: t.id });
  }
  buff(t, k, v, ev) { if (t.hp <= 0) return; const o = t.buff[k]; t.buff[k] = Math.max(-2, Math.min(2, o + v)); ev.push({ t: 'buff', u: t.id, k, v, b: t.buff[k] }); }
  targets(u, s, tid) {
    const foes = this.live(1 - u.side), al = this.live(u.side);
    switch (s.t) {
      case 'e1': { const t = this.u[+tid]; return t && t.hp > 0 && !t.gone && t.side !== u.side ? [t] : foes.length ? [this.pick(foes)] : []; }
      case 'ea': return foes; case 'aa': return al; case 'self': return [u];
      case 'er': return ['er'];
      case 'a1': { const t = this.u[+tid]; if (t && t.side === u.side && !t.gone && (t.hp > 0 || s.k === 'revive')) return [t]; return [u]; }
    }
  }
  cast(u, s, tid, ev) {
    const ts = this.targets(u, s, tid);
    if (s.t === 'er') { for (let i = 0; i < s.hits; i++) { const f = this.live(1 - u.side); if (!f.length || u.hp <= 0) break; this.hit(u, this.pick(f), s, ev); } return; }
    for (const t of ts) {
      if (s.k === 'phys' || s.k === 'mag' || s.k === 'steal') { for (let i = 0; i < s.hits; i++) if (t.hp > 0 && u.hp > 0) this.hit(u, t, s, ev); }
      if (s.k === 'heal') this.heal(t, Math.round((this.stat(u, 'mag') * s.p + 8) * (this.has(u, 'healup') ? 1.25 : 1) * (this.opt.kind === 'pvp' ? .7 : 1) * (u.boss ? 2.5 : 1)), ev);
      if (s.k === 'revive') { if (t.hp <= 0) { t.hp = Math.ceil(t.max.hp * s.p); ev.push({ t: 'rev', u: t.id, hp: t.hp }); } else ev.push({ t: 'msg', s: 'しかし なにも起こらなかった。' }); }
      if (s.k === 'cure' || s.cure) { t.ail = {}; ev.push({ t: 'cure', u: t.id }); }
      if (s.k === 'mp') { const v = Math.min(t.max.mp - t.mp, Math.ceil(t.max.mp * s.p)); t.mp += v; ev.push({ t: 'mp', u: t.id, mp: t.mp }, { t: 'msg', s: `${t.name}のMPが ${v} 回復した！` }); }
      if (s.k === 'steal' && u.kind === 'hero' && t.kind === 'foe') { if (!t.stolen && this.ch(45)) { t.stolen = 1; const i = MONS[t.sp].drop; this.stolen.push(i); ev.push({ t: 'steal', u: u.id, i }, { t: 'msg', s: `${itemName(i)}を ぬすんだ！` }); } else ev.push({ t: 'msg', s: 'ぬすめなかった。' }); }
      if (s.k === 'scan' && t.sp) { const m = MONS[t.sp], w = Object.keys(ELEM).find(e => e !== '-' && elemMul(e, m.e) > 1); ev.push({ t: 'msg', s: `${t.name} HP${t.hp}/${t.max.hp}　属性:${ELEM[m.e]}　弱点:${w ? ELEM[w] : 'なし'}　持ち物:${itemName(m.drop)}` }); }
      for (const [a, c] of s.st) this.ail(t, a, c, ev);
      for (const [k, v, c] of s.buff) if (this.ch(t.boss && v < 0 ? c * .5 : c)) this.buff(t, k, v, ev);
    }
  }
  // AI: 敵・おまかせ・切断した人の代わり
  ai(u) {
    const foes = this.live(1 - u.side), al = this.live(u.side), hurt = al.filter(a => a.hp < a.max.hp * .5).sort((a, b) => a.hp / a.max.hp - b.hp / b.max.hp);
    const weak = [...foes].sort((a, b) => a.hp - b.hp)[0], t = this.ch(55) ? weak : this.pick(foes);
    const can = u.skills.filter(s => this.usable(u, s)).map(s => SKILLS[s]);
    if (u.sp === 'pikari' && u.kind === 'foe' && this.ch(35)) return { u: u.id, a: 'flee' };
    const dead = this.u.find(x => x.side === u.side && x.hp <= 0 && !x.gone);
    const rv = can.find(s => s.k === 'revive'); if (dead && rv && this.ch(60)) return { u: u.id, a: 'skill', s: rv.id, t: dead.id };
    if (hurt.length) { const hs = can.filter(s => s.k === 'heal' && (s.t !== 'self' || hurt.includes(u))); if (hs.length && this.ch(u.boss ? 30 : 75)) { const s = hurt.length > 1 && hs.find(s => s.t === 'aa') || this.pick(hs); return { u: u.id, a: 'skill', s: s.id, t: hurt[0].id }; } }
    const att = can.filter(s => ['phys', 'mag', 'status', 'buff', 'steal'].includes(s.k) && !(s.k === 'buff' && (this.turn > 1 && this.ch(75) || s.buff.every(([k, v]) => u.buff[k] >= v))) && !(s.k === 'status' && this.ch(60)));
    if (att.length && this.ch(u.boss ? 78 : u.kind === 'foe' ? 45 : 70)) { let s = this.pick(att); if (t) { const best = att.filter(q => elemMul(q.e, t.e) > 1); if (best.length && this.ch(50)) s = this.pick(best); } return { u: u.id, a: 'skill', s: s.id, t: ['a1', 'aa', 'self'].includes(s.t) ? u.id : t?.id }; }
    return { u: u.id, a: 'atk', t: t?.id };
  }
  // 1ターン進める。cmds: 各ユニットの行動。足りない分はAI
  step(cmds) {
    this.turn++; const ev = [], by = new Map();
    for (const c of cmds) if (c && this.u[c.u]) by.set(c.u, c);
    for (const u of this.u) u.guard = 0;
    const run = [...by.values()].find(c => c.a === 'run' && this.u[c.u].kind === 'hero');
    if (run && this.opt.run) {
      const me = this.live(0), f = this.live(1), avg = a => a.reduce((s, u) => s + this.stat(u, 'spd'), 0) / a.length;
      ev.push({ t: 'msg', s: `${this.u[run.u].name}たちは にげだした！` });
      if (this.ch(55 + 25 * this.runTry + 30 * (avg(me) / avg(f) - 1))) { this.over = 'run'; ev.push({ t: 'end', r: 'run' }); return ev; }
      this.runTry++; ev.push({ t: 'msg', s: 'しかし まわりこまれてしまった！' });
      for (const u of me) by.set(u.id, { u: u.id, a: 'none' });
    }
    const q = [];
    for (const u of this.u) if (u.hp > 0 && !u.gone) for (let i = 0; i < (u.acts || 1); i++) {
      const c = i === 0 && by.get(u.id) || this.ai(u);
      if (c.a === 'guard') u.guard = 1;
      const pri = c.a === 'guard' || c.a === 'item' || c.a === 'tame' ? 1e5 : c.a === 'skill' && SKILLS[c.s]?.pri ? 5e4 : this.turn === 1 && this.has(u, 'first') ? 4e4 : 0;
      q.push({ u, c, o: pri + this.stat(u, 'spd') * (.8 + this.rnd() * .4) * (i ? .6 : 1) });
    }
    q.sort((a, b) => b.o - a.o);
    for (const { u, c } of q) {
      if (this.over) break; if (u.hp <= 0 || u.gone) continue;
      this.act(u, c, ev); this.check(ev);
      if (!this.over && u.hp > 0 && c.a !== 'none' && this.has(u, 'twice') && !u.ail.slp && !u.ail.par && this.ch(15)) { ev.push({ t: 'msg', s: `${u.name}は せわしなく もう一度うごいた！` }); this.act(u, { u: u.id, a: 'atk', t: c.t }, ev); this.check(ev); }
    }
    if (!this.over) for (const u of this.u) {
      if (u.hp <= 0 || u.gone) continue;
      if (u.ail.psn) { const d = Math.max(1, Math.floor(Math.min(u.max.hp * (u.boss ? .02 : .07), 150))); u.hp = Math.max(0, u.hp - d); ev.push({ t: 'dmg', u: u.id, v: d, hp: u.hp, psn: 1 }); if (u.hp <= 0) { this.die(u, ev); this.check(ev); if (this.over) break; continue; } }
      if (this.has(u, 'regen') && u.hp < u.max.hp) this.heal(u, Math.ceil(Math.min(u.max.hp * .05, 60)), ev);
      if (this.has(u, 'mpregen')) { u.mp = Math.min(u.max.mp, u.mp + Math.ceil(u.max.mp * .04)); ev.push({ t: 'mp', u: u.id, mp: u.mp }); }
      for (const a in u.ail) if (--u.ail[a] <= 0) { delete u.ail[a]; ev.push({ t: 'ail', u: u.id, a, off: 1 }); }
      if (this.turn % 4 === 0) for (const k in u.buff) if (u.buff[k]) u.buff[k] -= Math.sign(u.buff[k]);
    }
    if (!this.over && this.opt.kind === 'pvp' && this.turn >= 30) { const r = s => this.u.filter(u => u.side === s).reduce((a, u) => a + u.hp / u.max.hp, 0); this.over = r(0) >= r(1) ? 'win' : 'lose'; ev.push({ t: 'msg', s: '時間ぎれ！ のこりHPで判定！' }, { t: 'end', r: this.over }); }
    return ev;
  }
  act(u, c, ev) {
    if (c.a === 'none') return;
    if (u.ail.slp) { ev.push({ t: 'msg', s: `${u.name}は ねむっている…` }); return; }
    if (u.ail.par && this.ch(65)) { ev.push({ t: 'msg', s: `${u.name}は しびれて うごけない！` }); return; }
    if (c.a === 'guard') { ev.push({ t: 'act', u: u.id, s: `${u.name}は 身をまもっている。`, g: 1 }); return; }
    if (c.a === 'flee') { u.gone = 1; ev.push({ t: 'act', u: u.id, s: `${u.name}は にげだした！` }, { t: 'gone', u: u.id }); return; }
    if (c.a === 'skill' && u.skills.includes(c.s)) {
      const s = SKILLS[c.s], m = this.cost(u, s);
      if (u.ail.sil && s.mp) { ev.push({ t: 'msg', s: `${u.name}は ${s.n}を となえたいが 声が 出ない！` }); return; }
      if (u.mp < m) { ev.push({ t: 'msg', s: `${u.name}は MPが たりない！` }); return; }
      u.mp -= m; ev.push({ t: 'act', u: u.id, s: `${u.name}の ${s.n}！`, sk: s.id }, { t: 'mp', u: u.id, mp: u.mp });
      this.cast(u, s, c.t, ev); return;
    }
    if (c.a === 'item' && this.opt.items && ITEMS[c.i]?.u) {
      const [k, v, w] = ITEMS[c.i].u; let t = this.u[+c.t] || u;
      ev.push({ t: 'act', u: u.id, s: `${u.name}は ${itemName(c.i)}を つかった！`, sk: 'item' }, { t: 'use', i: c.i });
      if (k === 'hp') { if (t.hp > 0) this.heal(t, v, ev); else ev.push({ t: 'msg', s: 'しかし こうかが なかった。' }); }
      if (k === 'mp') { t.mp = Math.min(t.max.mp, t.mp + v); ev.push({ t: 'mp', u: t.id, mp: t.mp }); }
      if (k === 'cure') { t.ail = {}; ev.push({ t: 'cure', u: t.id }); }
      if (k === 'rev') { if (t.hp <= 0) { t.hp = Math.ceil(t.max.hp * v); ev.push({ t: 'rev', u: t.id, hp: t.hp }); } }
      if (k === 'tame') { this.lure = Math.max(this.lure || 1, v); ev.push({ t: 'msg', s: 'クッキーを ぽいっと なげた。\nおいしそうに 食べている！' }); }
      if (k === 'st') { if (!(t.hp > 0)) t = this.pick(this.live(1 - u.side)); if (t) this.ail(t, v, w, ev); }
      return;
    }
    if (c.a === 'tame' && this.opt.tame) {
      let t = this.u[+c.t]; if (!t || t.hp <= 0 || t.gone || t.side === u.side) t = this.pick(this.live(1 - u.side)); if (!t) return;
      const it = c.i && ITEMS[c.i]?.u?.[0] === 'tame' ? c.i : null;
      if (it) ev.push({ t: 'use', i: it });
      const r = this.tameRate(t, u, it ? ITEMS[it].u[1] : 1), ok = this.ch(r);
      ev.push({ t: 'act', u: u.id, s: t.sp === 'maou' ? `${u.name}は ほんとうの名前を よんだ！\n「レオン！」` : `${u.name}は ${t.name}に よびかけた！`, sk: 'tame' }, { t: 'tame', u: t.id, ok });
      if (ok) { t.gone = 1; this.caught.push({ sp: t.sp, lv: t.lv, shiny: t.shiny }); ev.push({ t: 'msg', s: `${t.name}は ゆっくりと 顔を あげた。` }); }
      else ev.push({ t: 'msg', s: t.sp === 'maou' && this.opt.truename ? '声は とどいている！ でも、まだ 闇が 深い……\n（もっと 弱らせれば、きっと）' : r ? `${t.name}は こちらを 見ている…` : `${t.name}には とどかない！` });
      return;
    }
    const t = this.targets(u, { t: 'e1' }, c.t)[0]; if (!t) return;
    ev.push({ t: 'act', u: u.id, s: `${u.name}の こうげき！` }); this.hit(u, t, { k: 'phys', p: 1, e: '-' }, ev);
  }
  check(ev) {
    if (this.over) return;
    if (!this.live(0).length) this.over = 'lose'; else if (!this.live(1).length) this.over = 'win';
    if (this.over) ev.push({ t: 'end', r: this.over });
  }
  snap() { return this.u.map(u => ({ hp: u.hp, mp: u.mp, ail: { ...u.ail }, buff: { ...u.buff }, gone: u.gone })); }
}
export function rewards(b) {
  let exp = 0, gold = 0, jexp = 0; const items = [...b.stolen];
  for (const u of b.u) if (u.side === 1 && u.kind === 'foe' && u.hp <= 0) {
    const k = u.boss ? 9 : u.sp === 'pikari' ? 14 : 1;
    exp += (3 + u.lv * 1.6) * k; gold += (4 + u.lv * 2) * (u.boss ? 10 : u.sp === 'pikari' ? 8 : 1); jexp += u.boss ? 10 : u.sp === 'pikari' ? 5 : 1.4;
    if (b.ch(u.boss ? 100 : b.live(0).some(h => b.has(h, 'drop')) ? 24 : 12)) items.push(MONS[u.sp].drop);
  }
  for (const c of b.caught) { exp += (3 + c.lv * 1.6) * .7; jexp += 1.4; }
  const any = t => b.u.some(u => u.side === 0 && b.has(u, t));
  if (any('exp')) exp *= 1.15; if (any('gold')) gold *= 1.3;
  return { exp: Math.ceil(exp), gold: Math.ceil(gold), jexp: Math.ceil(jexp), items };
}
