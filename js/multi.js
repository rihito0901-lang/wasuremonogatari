// 対戦と協力討伐
import { MONS, RAIDS, JOBS, itemName } from './data.js';
import { Battle, teamUnits, foeUnit, cleanParty } from './battle.js';
import { BattleView } from './battleview.js';
import { Net } from './net.js';
import { G, give, gain, save } from './state.js';
import { $, el, btn, say, choose, prompt, page, toast, spriteEl, wait } from './ui.js';
import { monSprite, person, heroLook } from './art.js';
import { bgm, sfx } from './audio.js';
const PVPLV = 30, LIMIT = 60;
const GUEST = { hero: { name: 'おためし', lv: 14, job: 'sword', jobs: { sword: { lv: 8, nodes: [0, 1, 2, 4, 3] }, heal: { lv: 4, nodes: [0, 1] } }, eq: { w: 'bat', a: 'jersey' } }, allies: [{ c: 'suzu', name: 'スズ', lv: 14, job: 'heal', jobs: { heal: { lv: 7, nodes: [0, 1, 2, 4] } }, eq: { a: 'hanten' } }, { c: 'gen', name: 'ゲン', lv: 14, job: 'fist', jobs: { fist: { lv: 7, nodes: [0, 1, 2, 4] } }, eq: { w: 'brella', a: 'hanten' } }, { c: 'shino', name: 'シノ', lv: 14, job: 'mage', jobs: { mage: { lv: 7, nodes: [0, 1, 2, 3] } }, eq: { w: 'wand', a: 'hanten' } }], mons: [{ sp: 'nurucha', lv: 14 }] };
const human = h => ({ c: h.c, name: h.name, lv: h.lv, job: h.job, jobs: Object.fromEntries(Object.entries(h.jobs).map(([k, v]) => [k, { lv: v.lv, nodes: v.nodes }])), eq: h.eq });
const myParty = () => G.s ? { hero: human(G.s.hero), allies: G.s.allies.map(human), mons: G.s.mons.map(m => ({ sp: m.sp, lv: m.lv, shiny: m.shiny, plus: m.plus, nick: m.nick })) } : GUEST;

function raidUnits(parties, r) {
  const n = parties.length, k = n === 1 ? 5 : n === 2 ? 4 : 2, us = parties.flatMap((p, i) => teamUnits(p, 0, i, k));
  us.push(foeUnit(r.sp, r.lv, { hpMul: .75 + .35 * n, acts: n > 2 ? 3 : 2 })); return us;
}
const themeOf = sp => ({ sodai: 'desert', tsumi: 'library', oosouji: 'blank' })[sp] || 'meadow';

async function reward(sp) {
  if (!G.s) return say('', 'おためし参加は ここまで！\n自分の物語を はじめると、ごほうびも もらえます。');
  const r = RAIDS.find(q => q.sp === sp); if (!r) return; const first = !G.s.raid[sp]; G.s.raid[sp] = (G.s.raid[sp] || 0) + 1;
  const ex = Math.round((3 + r.lv * 1.6) * 14), g = r.lv * 40; G.s.gold += g; const up = gain(ex, 12); give('goldtag'); if (first) give(r.rew);
  sfx('fanfare'); await say('', [`討伐成功！\n経験値${ex}と ${g}Gを 手に入れた！`, `「${itemName('goldtag')}」を もらった！` + (first ? `\nはじめての ごほうび「${itemName(r.rew)}」も もらった！` : ''), ...up]); save();
}

// 表示つきで戦う。mode: 'host' | 'guest' | 'solo'
async function hostBattle(net, seats, units, opt, sp) {
  const b = new Battle(units, opt); let gone = new Set(), inbox = new Map(), wake = () => {};
  const old = net?.on;
  if (net) {
    net.on = (d, k) => { const i = seats.findIndex(s => s.key === k); if (i < 0) return; if (d.t === 'left') { gone.add(i); toast(`${seats[i].p.hero.name}との 通信が 切れました`); if (opt.kind === 'pvp' && !b.over) { b.quit = 1; view.cancel?.(); } wake(); } if (d.t === 'cmd' && d.n === b.turn && Array.isArray(d.c)) { inbox.set(i, d.c.slice(0, 8)); wake(); } };
    seats.forEach((s, i) => { if (s.key) net.send({ t: 'start', me: i, units: b.u, kind: opt.kind, sp, theme: themeOf(sp) }, s.key); });
  }
  const view = new BattleView({ units: b.u, me: 0, side: 0, theme: themeOf(sp), speed: G.s?.opt.spd || 1, seen: G.s?.dex || {} });
  bgm('boss'); view.log(sp ? `${MONS[sp].n}が あらわれた！` : `${seats[1].p.hero.name}が 勝負を しかけてきた！`); await view.pause(900);
  while (!b.over && !b.quit) {
    const end = Date.now() + LIMIT * 1000; let mine = null, timer;
    if (net) timer = setInterval(() => { const l = Math.max(0, Math.ceil((end - Date.now()) / 1000)); $('#clock').textContent = l < 31 ? `のこり${l}秒` : ''; if (!l) { view.cancel?.(); wake(); } }, 500);
    mine = await view.command({}) || [];
    if (net) {
      if (!b.quit) $('#cmd').replaceChildren(el('p', 'hint', '相手の 入力を まっています…'));
      while (!b.quit && Date.now() < end && seats.some((s, i) => s.key && !gone.has(i) && !inbox.has(i) && b.u.some(u => u.owner === i && u.hp > 0))) { await new Promise(r => { wake = r; setTimeout(r, 1000); }); }
      clearInterval(timer); $('#clock').textContent = '';
    }
    if (b.quit) break;
    const cmds = mine.filter(c => b.u[c.u]?.owner === 0);
    for (const [i, cs] of inbox) for (const c of cs) { const u = c && b.u[+c.u]; if (u && u.owner === i && ['atk', 'skill', 'guard'].includes(c.a)) cmds.push({ u: u.id, a: c.a, s: String(c.s), t: +c.t }); }
    inbox.clear(); const ev = b.step(cmds), snap = b.snap(); net?.send({ t: 'turn', n: b.turn, ev, snap, over: b.over });
    await view.play(ev); view.sync(snap);
  }
  await wait(500); view.close(); if (net) net.on = old; return b.quit ? 'win' : b.over;
}
async function guestBattle(net, d) {
  const units = (Array.isArray(d.units) ? d.units : []).filter(u => u && u.st && u.max && Array.isArray(u.skills) && Array.isArray(u.tr) && (u.kind === 'hero' ? Object.hasOwn(JOBS, u.job) : Object.hasOwn(MONS, u.sp)));
  if (units.length !== d.units?.length) throw new Error('通信データが こわれています。');
  const me = +d.me, side = units.find(u => u.owner === me)?.side || 0; const view = new BattleView({ units, me, side, theme: d.theme, speed: G.s?.opt.spd || 1, seen: G.s?.dex || {} });
  const q = []; let wake = () => {}, lost = false, over = null, n = 0; const old = net.on;
  net.on = m => { if (m.t === 'turn' && Array.isArray(m.ev) && Array.isArray(m.snap)) { q.push(m); view.cancel?.(); wake(); } if (m.t === 'left') { lost = true; view.cancel?.(); wake(); } };
  bgm('boss'); view.log(d.sp ? `${MONS[d.sp]?.n || ''}が あらわれた！` : '勝負が はじまった！'); await view.pause(900);
  while (!over && !(lost && !q.length)) {
    if (!q.length) { const c = await view.command({}); if (c) { net.send({ t: 'cmd', n, c }); if (!q.length) $('#cmd').replaceChildren(el('p', 'hint', 'ほかの人の 入力を まっています…')); } }
    while (!q.length && !lost) await new Promise(r => { wake = r; });
    const m = q.shift(); if (!m) break; await view.play(m.ev); view.sync(m.snap); n = m.n; over = m.over;
  }
  await wait(500); view.close(); net.on = old; if (lost && !over) return 'lost'; return side === 1 && over !== 'run' ? (over === 'win' ? 'lose' : 'win') : over;
}
async function finish(r, sp) {
  bgm(G.bgm || 'title');
  if (r === 'lost') return say('', '通信が 切れてしまいました。');
  if (sp) { if (r === 'win') return reward(sp); sfx('lose'); return say('', '討伐失敗……\n作戦を かえて もう一度！'); }
  sfx(r === 'win' ? 'win' : 'lose'); if (G.s && r === 'win') { G.s.pvpWin = (G.s.pvpWin || 0) + 1; G.s.gold += 100; save(); }
  return say('', r === 'win' ? 'あなたの 勝ち！！\n（100Gを もらった）' : 'まけてしまった……\nでも いい勝負だった！');
}

function seatList(seats) {
  const w = el('div', 'list'); seats.forEach(s => { const h = s.p?.hero || s; const j = Object.hasOwn(JOBS, h.job) ? h.job : 'sword'; w.append(el('div', 'who', null, spriteEl(person(heroLook(j, JOBS)), 44), el('div', '', null, el('p', '', String(h.name).slice(0, 8)), el('p', 'note', `Lv${+h.lv}　${JOBS[j].n}`)))); }); return w;
}
async function pickRaid() {
  const i = await choose('どの大物を 討伐する？', RAIDS.map(r => ({ n: MONS[r.sp].n, d: `めやす Lv${r.lv + 3}〜`, r: G.s?.raid[r.sp] ? `${G.s.raid[r.sp]}回討伐` : '' })), { icon: i => spriteEl(monSprite(RAIDS[i].sp), 60) }); return i < 0 ? null : RAIDS[i];
}
async function solo() { const r = await pickRaid(); if (!r) return; const p = cleanParty(myParty()); await finish(await hostBattle(null, [{ p }], raidUnits([p], r), { kind: 'raid' }, r.sp), r.sp); }

async function hostRoom(mode) {
  let raid = null, level = true; if (mode === 'raid' && !(raid = await pickRaid())) return;
  const net = new Net(); toast('部屋を つくっています…'); let code; try { code = await net.host(); } catch (e) { net.close(); return say('', e.message); }
  const seats = [{ p: cleanParty(myParty()), key: null }], max = mode === 'raid' ? 4 : 2; let pg, busy = false;
  const lobby = () => ({ t: 'lobby', mode, sp: raid?.sp, level, seats: seats.map(s => ({ name: s.p.hero.name, lv: s.p.hero.lv, job: s.p.hero.job })) });
  const sync = () => { net.send(lobby()); pg?.redraw(); };
  net.on = (d, k) => { if (d.t === 'join' && !seats.some(s => s.key === k)) { if (seats.length >= max || busy) return net.send({ t: 'full' }, k); seats.push({ p: cleanParty(d.p), key: k }); sfx('join'); sync(); } if (d.t === 'left') { const i = seats.findIndex(s => s.key === k); if (i > 0) { seats.splice(i, 1); sync(); } } };
  const url = location.origin + location.pathname + '?room=' + code;
  await page(mode === 'raid' ? '協力討伐の部屋' : '対戦の部屋', (b, p) => {
    pg = p; b.append(el('p', 'note', '友だちに この番号か URLを おしえてください'), el('p', 'code', code),
      btn('招待URLを おくる', async () => { try { if (navigator.share) await navigator.share({ title: 'ワスレモノガタリ', text: `部屋番号 ${code}`, url }); else { await navigator.clipboard.writeText(url); toast('URLを コピーしました'); } } catch { } }, 'main'),
      el('h3', '', raid ? `相手: ${MONS[raid.sp].n}` : '1対1の 勝負'), seatList(seats), el('p', 'note', `${seats.length}/${max}人　この画面を 開いたまま まってください`));
    if (raid) b.append(btn('相手を かえる', async () => { const r = await pickRaid(); if (r) { raid = r; sync(); } })); else b.append(btn(level ? `レベル: 全員Lv${PVPLV}に そろえる` : 'レベル: そのまま', () => { level = !level; sync(); }));
    const go = btn(raid ? (seats.length > 1 ? 'みんなで 出発！' : 'ひとりで 出発') : '勝負 開始！', async () => {
      if (busy) return; busy = true; if (G.s) seats[0].p = cleanParty(myParty()); let us; const opt = { kind: raid ? 'raid' : 'pvp' };
      const now = seats.slice(); if (raid) us = raidUnits(now.map(s => s.p), raid); else us = now.flatMap((s, i) => { const q = cleanParty(s.p, level ? PVPLV : 0); return teamUnits(q, i, i, 4); });
      const r = await hostBattle(net, now, us, opt, raid?.sp); for (let i = seats.length - 1; i > 0; i--) if (!net.conns.has(seats[i].key)) seats.splice(i, 1); await finish(r, raid?.sp); busy = false; sync();
    }, 'main'); go.disabled = !raid && seats.length < 2; b.append(go);
  });
  net.close();
}
export async function joinRoom(code) {
  if (!code) code = await prompt('部屋番号（5けた）を 入れてください', '', { max: 5, num: 1 }); if (!code) return;
  code = code.replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)); if (!/^\d{5}$/.test(code)) return say('', '部屋番号は 5けたの 数字です。');
  const net = new Net(); toast('部屋を さがしています…'); try { await net.join(code); } catch (e) { net.close(); return say('', e.message); }
  let lob = null, pg, msg = '', busy = false;
  await page('部屋に 参加中', (b, p) => {
    if (!pg) { pg = p; net.on = async d => {
      if (d.t === 'lobby') { lob = d; if (!busy) p.redraw(); } if (d.t === 'full') { msg = 'この部屋は いっぱいか、戦闘中です。'; p.redraw(); } if (d.t === 'left') { msg = '部屋が 閉じられました。'; if (!busy) p.redraw(); }
      if (d.t === 'start' && !busy) { busy = true; try { const sp = Object.hasOwn(MONS, d.sp || '') ? d.sp : null; await finish(await guestBattle(net, d), sp); } catch (e) { await say('', e.message || '通信エラーが おきました。'); } busy = false; p.redraw(); }
    }; net.send({ t: 'join', p: myParty() }); }
    b.append(el('p', 'code', code)); if (msg) b.append(el('p', '', msg)); else if (!lob) b.append(el('p', 'note', 'つながりました。 部屋の 情報を まっています…'));
    else b.append(el('h3', '', lob.mode === 'raid' ? `協力討伐: ${MONS[lob.sp]?.n || ''}` : `対戦（${lob.level ? `全員Lv${PVPLV}` : 'レベルそのまま'}）`), seatList((Array.isArray(lob.seats) ? lob.seats : []).slice(0, 4)), el('p', 'note', '部屋を つくった人が はじめるのを まっています…' + (G.s ? '' : '\nセーブデータが ないので「おためし」キャラで 参加しています。')));
  });
  net.close();
}
export async function multiMenu() {
  await page('つうしん', (b, p) => {
    b.append(el('p', 'note', 'はなれた友だちと、番号を おしえあって 遊べます。'), el('div', 'list', null, ...[
      ['協力討伐の 部屋をつくる', '最大4人で 大物を たおす', () => hostRoom('raid')], ['対戦の 部屋をつくる', '1対1で 勝負する', () => hostRoom('pvp')], ['部屋に 入る', '5けたの番号で 参加する', () => joinRoom()], ['ひとりで 討伐', '通信なしで 大物に いどむ', solo],
    ].map(([n, d, f]) => { const x = btn('', async () => { sfx('ok'); await f(); }); x.append(el('span', '', n, el('small', '', d))); return x; })));
    if (G.s) b.append(el('p', 'note', `対戦の 勝利: ${G.s.pvpWin || 0}回`));
  });
}
