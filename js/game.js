// ゲーム本体: タイトル、マップ移動、イベント、戦闘の入口
import { JOBS, MONS, ITEMS, EQUIP, SECRETS, itemName, BOSSES } from './data.js';
import { MAPS, SOLID, TOWNS } from './maps.js';
import { tile, person, heroLook, monSprite, objSprite, THEMES, battleBg } from './art.js';
import { Battle, heroUnit, monUnit, foeUnit, rewards } from './battle.js';
import { BattleView } from './battleview.js';
import { party, join, syncParty, G, newState, load, save, hs, healAll, clampVitals, give, take, has, addMon, gain, secret, caughtCount, giveText, BASE_JOBS, CHARS } from './state.js';
import { $, el, btn, say, choose, yes, prompt, toast, page, wait, Pixel, spriteEl, advance, back, modal } from './ui.js';
import { mainMenu, jobPage, boxPage, loadCode, eqText, skillPage } from './menu.js';
import { multiMenu, joinRoom } from './multi.js';
import { SCRIPTS, intro, lockOf, GOAL, TALK } from './story.js';
import { bgm, sfx, unlock, setSound, note } from './audio.js';

let px, busy = 0, keys = new Set(), dir = null, mv = null, faceT = 0, running = false, frame = 0, npcD = {}, stepMs = 165, trail = [];
const DX = [[0, 1], [-1, 0], [1, 0], [0, -1]]; // 下左右上
const map = () => MAPS[G.s.map];
const objAt = (x, y) => { const m = map(), c = m.at[x + ',' + y]; return c ? [m.obj[c], c] : [null, null]; };
const doneKey = c => G.s.map + c;
const BOSSF = { boss1: 'b1', boss2: 'b2', boss3: 'b3' }, BOSSP = { boss1: 'rusuban', boss2: 'bunko', boss3: 'shasho', final: 'nushi', memo: 'memo' };
const goneObj = o => o.un && G.s.f[o.un] || o.if && !G.s.f[o.if] || BOSSF[o.s] && G.s.f[BOSSF[o.s]] || o.s === 'cat' && G.s.f.cat;
const setBgm = id => { G.bgm = id; bgm(id); };

// 物語へ渡す操作セット
const g = {
  get s() { return G.s; }, get f() { return G.s.f; },
  say: (n, t) => say(n, t), choose: (t, o, q) => choose(t, o, q?.sprites ? { ...q, icon: i => spriteEl(monSprite(q.sprites[i]), 56) } : q), yes, sfx, note, has, take, iname: itemName,
  give: (i, n = 1) => { give(i, n); toast(`${giveText(i, n)}を 手に入れた`); }, heal: healAll, addMon: m => { const p = addMon(m); if (!p) toast('待合室へ 行きました'); save(); },
  join: async c => { join(c); sfx('fanfare'); await say('', `${CHARS[c].name}が 旅の仲間に くわわった！\n職業は「${JOBS[CHARS[c].job].n}」だ。`); }, inParty: c => G.s.allies.some(a => a.c === c),
  anyMon: sp => [...G.s.mons, ...G.s.box].some(m => m.sp === sp), caughtCount, monDesc: sp => `${MONS[sp].n}\n${MONS[sp].d}`, showMon: async () => {},
  secret: id => { const n = secret(id); if (n) toast(`ひみつを 発見！「${n}」`, 3200); }, unlockJob: j => { if (!G.s.unlocked.includes(j)) G.s.unlocked.push(j); },
  black: async on => { $('#black').hidden = !on; await wait(on ? 400 : 100); },
  tip: t => page('あそびかた', (b, p) => b.append(el('p', '', t), btn('スキルツリーを ひらく', async () => { await skillPage(); p.end(); }, 'main'), btn('あとで', () => p.end()))),
  nameInput: async () => {
    G.s.hero.name = await prompt('おなまえは？（8文字まで）', '', { noBack: 1 }) || 'ナナシ';
    const i = await choose('とくいなことは？\n（あとで いつでも 転職できます）', BASE_JOBS.map(j => ({ n: JOBS[j].n, d: JOBS[j].d })), { noBack: 1, icon: i => spriteEl(person(heroLook(BASE_JOBS[i], JOBS)), 40) });
    const j = BASE_JOBS[i]; G.s.hero.job = j; G.s.hero.jobs = { [j]: { lv: 1, exp: 0, nodes: [] } }; G.s.hero.hp = G.s.hero.mp = undefined; healAll();
  },
  boss: async (sp, lv, o = {}) => { await wait(100); const r = await fight([foeUnit(sp, lv, { acts: 2 })], { kind: 'boss', ...o, bgm: o.bgm || 'boss' }); return r === 'win' ? true : r === 'friend' ? r : false; },
  credits: async t => { const e = el('div', 'credits', null, el('h2', '', t), el('p', '', 'ワスレモノガタリ'), el('p', '', `旅人　${G.s.hero.name}`), el('p', '', `なかま　${G.s.allies.map(a => a.name).join('・')}`), el('p', '', G.s.mons.length ? `おとも　${G.s.mons.map(m => m.nick || MONS[m.sp].n).join('・')}` : ''), el('p', 'note', 'あなたの さいごの忘れ物は なんですか？')); $('#game').append(e); sfx('fanfare'); await wait(1500); await new Promise(r => e.addEventListener('click', r, { once: true })); e.remove(); },
};
// マップ共通の人たち
const SHOPS = { town1: ['candy', 'medicine', 'tag', 'drink', 'ticket'], town2: ['candy', 'herb', 'medicine', 'drink', 'tag', 'needle', 'whistle', 'ticket'], town3: ['herb', 'pudding', 'drink', 'medicine', 'tag', 'goldtag', 'needle', 'whistle', 'ticket'] };
const EQS = { town1: ['twig', 'ruler', 'apron', 'raincoat', 'button', 'band'], town2: ['brella', 'wand', 'bat', 'fpen', 'hanten', 'jersey', 'mitten'], town3: ['clockh', 'baton', 'punchr', 'moonp', 'futon', 'uniform', 'glass'] };
async function shop(ids, title) {
  await page(title, (b, p) => {
    b.append(el('p', '', `所持金 ${G.s.gold}G`), el('div', 'list', null, ...ids.map(i => { const it = ITEMS[i] || EQUIP[i], b = btn('', async () => {
      if (G.s.gold < it.p) return; let n = 1; if (ITEMS[i]) { const o = [1, 5, 10].filter(k => k * it.p <= G.s.gold); const c = await choose(`${it.n}を いくつ 買う？`, o.map(k => ({ n: k + 'こ', r: k * it.p + 'G' }))); if (c < 0) return; n = o[c]; } else if (!await yes(`${it.n}（${eqText(i)}）\n${it.p}Gで 買いますか？`)) return;
      G.s.gold -= it.p * n; give(i, n); sfx('item'); const hs1 = EQUIP[i] ? await choose('だれが そうび しますか？', party().map(h => ({ n: h.name, d: `いま: ${h.eq[EQUIP[i].s] ? itemName(h.eq[EQUIP[i].s]) : 'なし'}` }))) : -1; if (hs1 >= 0) { const h = party()[hs1], s = EQUIP[i].s; if (h.eq[s]) give(h.eq[s]); h.eq[s] = i; take(i); clampVitals(); } save(); p.redraw();
    }); const cnt = G.s.items[i] || G.s.eqs[i] || 0; b.append(el('span', '', it.n + (cnt ? `（${cnt}）` : ''), el('small', '', it.d || eqText(i))), el('em', '', it.p + 'G')); b.disabled = G.s.gold < it.p; return b; })),
      btn('うる', async () => { for (;;) { const own = [...Object.keys(G.s.items).filter(i => !ITEMS[i].key), ...Object.keys(G.s.eqs)]; const c = await choose(own.length ? `なにを 売る？（${G.s.gold}G）` : '売れるものが ない。', own.map(i => ({ n: `${itemName(i)} ×${G.s.items[i] || G.s.eqs[i]}`, r: Math.floor((ITEMS[i] || EQUIP[i]).p / 2) + 'G' }))); if (c < 0) break; take(own[c]); G.s.gold += Math.floor((ITEMS[own[c]] || EQUIP[own[c]]).p / 2); sfx('item'); } save(); p.redraw(); }));
  });
}
const COMMON = {
  shop: async () => { await say('道具屋', 'いらっしゃい！ 忘れ物の 新古品だよ。'); await shop(SHOPS[G.s.map], '道具屋'); }, equip: async () => { await say('装備屋', '持ち主が 来ないから、売っちゃうのさ。'); await shop(EQS[G.s.map], '装備屋'); },
  inn: async () => { const p = 4 + G.s.hero.lv * 2; await say('やどや', 'ベンチと 毛布しか ありませんが、\nよく 眠れますよ。'); if (await yes(`${p}Gで 休みますか？`)) { if (G.s.gold < p) await say('やどや', 'お代は…… 思い出したときで いいですよ。'); else G.s.gold -= p; await g.black(true); healAll(); sfx('heal'); await wait(700); await g.black(false); G.s.last = G.s.map; save(); await say('やどや', 'おはようございます。\n今日の あなたも、あなたですね。'); } },
  jobs: async () => { await say('案内所', 'ようこそ、しごと案内所へ。\nなりたい自分は 思い出せましたか？'); await jobPage({}); }, box: async () => { await say('待合室の係', '待合室です。 旅に出ない みなさんは\nここで お茶を 飲んでいますよ。'); await boxPage(); }, multi: () => multiMenu(),
  travel: async () => { const ts = Object.keys(G.s.towns).filter(t => t !== G.s.map); if (!ts.length) return say('', '「回送」と 書かれた 電車だ。\nほかの町に 着いたら、乗れるように なるらしい。'); const c = await choose('どこへ 行く？', ts.map(t => MAPS[t].n)); if (c >= 0) { sfx('bell'); await go(ts[c], TOWNS[ts[c]], true); } },
};

export async function fight(foes, o) {
  const s = G.s, th = o.theme || map().th; for (const f of foes) if (!s.dex[f.sp]) s.dex[f.sp] = 1; clampVitals();
  const hu = party(), us = [...hu.map(h => heroUnit(h, 0, 0)), ...s.mons.map(m => monUnit(m, 0, 0))];
  const b = new Battle([...us, ...foes], { kind: 'wild', items: true, run: o.kind !== 'boss', ...o, tame: !!o.tame });
  $('#battle').classList.remove('on'); bgm(o.bgm || 'battle'); sfx('enc'); await flash();
  const v = new BattleView({ units: b.u, theme: th, speed: s.opt.spd, seen: s.dex, count: s.items }); v.onuse = i => take(i);
  v.log(foes.length > 1 ? 'わすれものたちが あらわれた！' : `${foes[0].name}が あらわれた！`); if (foes.some(f => f.shiny)) { v.log('色あいの ちがう 子が いる！'); g.secret('shiny'); } await v.pause(800);
  while (!b.over) { const c = await v.command({ items: true, tame: b.opt.tame, run: b.opt.run, boss: o.kind === 'boss', rate: (t, u, m) => b.tameRate(b.u[t], b.u[u], m) }); const ev = b.step(c || []); await v.play(ev); v.sync(b.snap()); }
  [...hu, ...s.mons].forEach((m, i) => { m.hp = Math.max(1, us[i].hp); m.mp = us[i].mp; });
  let r = b.over;
  if (r === 'win') {
    if (b.caught.some(c => c.sp === 'nushi')) r = 'friend';
    bgm(''); sfx('win'); const w = rewards(b); s.gold += w.gold; const up = gain(w.exp, w.jexp); for (const i of w.items) give(i);
    if (foes.some(f => f.sp === 'hesokuri')) g.secret('hesokuri');
    const cs = []; for (const c of b.caught) if (c.sp !== 'nushi') { const first = s.dex[c.sp] !== 2, inP = addMon(c); cs.push(`${MONS[c.sp].n}が なかまに なった！` + (inP ? '' : '\n（待合室へ 行きました）')); if (first) cs.push(MONS[c.sp].d); } else s.dex.nushi = 2;
    await wait(250); await say('', [`経験値${w.exp}と ${w.gold}Gを 手に入れた！` + (w.items.length ? `\n${w.items.map(i => giveText(i)).join('、')}を 拾った！` : ''), ...cs]); for (const t of up) { sfx('level'); await say('', t); }
    const up1 = o.kind !== 'boss' && b.riser(false);
    if (up1) {
      const u = v.u[up1.id], d = MONS[up1.sp]; u.hp = 1; u.gone = 0; sfx('call'); await wait(500); await say('', `なんと ${up1.name}が 起き上がった！\nもじもじしながら、こちらを 見ている。`);
      if (await yes(`${d.n}の 名前を よんで、\nおともに しますか？`, '名前を よぶ', 'そっとしておく')) { const first = s.dex[up1.sp] !== 2, inP = addMon({ sp: up1.sp, lv: up1.lv, shiny: up1.shiny }); v.burst(u, 'tame', 30); sfx('join'); await say('', [`${d.n}は うれしそうに 返事をした！\n${d.n}が おともに なった！` + (inP ? '' : '\n（待合室へ 行きました）'), first ? d.d : '']); }
      else { u.gone = 1; await say('', `${d.n}は ぺこりと おじぎをして、\nどこかへ 帰っていった。`); }
    }
    v.close();
  } else if (r === 'run') { sfx('run'); await wait(300); v.close(); }
  else {
    bgm(''); sfx('lose'); await say('', [`${s.hero.name}たちは 力つきた……`, '「おきゃくさん、おきゃくさん。\n　うなされて いましたよ」']); v.close(); const lost = Math.floor(s.gold * .1); s.gold -= lost; healAll(); await go(s.last, TOWNS[s.last], true); if (lost) toast(`${lost}Gを 落としてしまった`);
  }
  if (r !== 'lose') setBgm(map().bgm); save(); return r;
}
async function flash() { const b = $('#black'); for (let i = 0; i < 2; i++) { b.hidden = false; b.style.animation = 'none'; b.style.background = '#fff8e8'; await wait(60); b.hidden = true; await wait(70); } b.style.background = ''; b.style.animation = ''; }

async function go(id, at, inside) {
  const m = MAPS[id]; busy++; $('#black').hidden = false; sfx('door'); await wait(260); mv = null;
  const s = G.s; s.map = id; let [x, y] = typeof at === 'string' ? m.pos[at] : at;
  if (inside) { const k = DX.find(([a, b]) => free(x + a, y + b)); if (k) { x += k[0]; y += k[1]; } } // 人や電車の前に立つ
  s.x = x; s.y = y; trail = []; if (m.town) { s.towns[id] = 1; s.last = id; } npcD = {}; setBgm(m.bgm); showPlace(); save(); $('#black').hidden = true; busy--;
}
function showPlace() { const p = $('#place'); p.textContent = map().n; p.classList.add('on'); clearTimeout(showPlace.t); showPlace.t = setTimeout(() => p.classList.remove('on'), 2400); $('#goal').textContent = '目的：' + GOAL(G.s.f); }
function free(x, y) {
  const m = map(); if (x < 0 || y < 0 || x >= m.w || y >= m.h) return false; const [o] = objAt(x, y);
  if (o && !goneObj(o)) { if (['npc', 'art'].includes(o.k) || o.k === 'chest') return false; if (o.k === 'exit') return true; }
  if (o && BOSSF[o.s]) return true; return !SOLID.has(m.t[y][x]);
}
async function ev(f) { busy++; dir = null; keys.clear(); try { await f(); } catch (e) { console.error(e); toast('エラーが おきました。セーブは のこっています'); $('#talk').hidden = true; } busy--; if (G.s) { $('#goal').textContent = '目的：' + GOAL(G.s.f); save(); } }
async function act() {
  if (busy || mv || !G.s) return; const s = G.s, [a, b] = DX[s.d]; let [o, c] = objAt(s.x + a, s.y + b); let X = s.x + a, Y = s.y + b;
  if (!o || goneObj(o) || o.k === 'exit') { const [o2, c2] = objAt(s.x, s.y); if (o2?.k === 'hid') { o = o2; c = c2; X = s.x; Y = s.y; } }
  if (!o || goneObj(o)) return ev(() => say('', 'しかし なにも 見つからなかった。'));
  const k = doneKey(c);
  if (o.k === 'npc' || o.k === 'art') { if (o.k === 'npc') npcD[c] = 3 - s.d; return ev(async () => { if (o.t) await say('かんばん', o.t); else await (SCRIPTS[o.s] || COMMON[o.s])(g); }); }
  if (o.k === 'chest' || o.k === 'hid') return ev(async () => { if (s.opened[k]) return say('', o.k === 'chest' ? 'からっぽだ。' : 'しかし なにも 見つからなかった。'); s.opened[k] = 1; give(o.i, o.n); sfx('fanfare'); if (o.sec) g.secret(o.sec); await say('', (o.k === 'hid' ? '足もとに 何か 落ちている！\n' : '') + `${giveText(o.i, o.n)}を 手に入れた！` + (EQUIP[o.i] ? '\nメニューの「そうび」で つけられます。' : '')); });
  if (o.k === 'exit') return enter(o);
}
function enter(o) { return ev(async () => { if (o.lock) { const t = lockOf(g, o.lock); if (t) { await say(t[0], t.slice(1)); const s = G.s, [a, b] = DX[3 - s.d]; if (free(s.x + a, s.y + b)) { s.x += a; s.y += b; } return; } } if (o.sec) g.secret(o.sec); await go(o.to, o.a); if (G.s.map === 'town3' && !G.s.f.camp) await SCRIPTS.camp(g); if (G.s.map === 'town2' || G.s.map === 'town3') toast('電車で いつでも もどれるように なった', 2600); }); }
let grace = 6;
async function arrived() {
  const s = G.s, m = map(), [o] = objAt(s.x, s.y);
  if (o && BOSSF[o.s] && goneObj(o)) { if (o.then) return ev(() => go(o.then[0], o.then[1])); return; }
  if (o?.k === 'exit') return enter(o);
  if (m.enc && --grace <= 0) {
    const quiet = party().some(h => hs(h).traits.includes('quiet')); if (Math.random() < (quiet ? .06 : .11)) {
      grace = 5; const r = Math.random(), n = s.hero.lv <= 2 && s.map === 'field1' ? 1 + (r > .5) : 1 + (r > .2) + (r > .55) + (s.hero.lv > 9 && r > .8), lv = () => m.lv[0] + Math.floor(Math.random() * (m.lv[1] - m.lv[0] + 1)), near = s.map === 'field1' && s.y < 8 ? 2 : 99;
      const cap = Math.min(n, party().length);
      const list = m.lv[0] > 7 && Math.random() < .05 ? [foeUnit('hesokuri', lv())] : Array.from({ length: cap }, () => foeUnit(m.enc[Math.random() * m.enc.length | 0], Math.min(near, lv()), { shiny: Math.random() < 1 / 80 }));
      return ev(() => fight(list, {}));
    }
  }
}
function step(d) {
  const s = G.s, [a, b] = DX[d], x = s.x + a, y = s.y + b; s.d = d; if (!free(x, y)) { const [o] = objAt(x, y); return; } mv = { fx: s.x, fy: s.y, t: 0 }; trail = [[s.x, s.y], ...trail].slice(0, 4); s.x = x; s.y = y;
}
function loop(now) {
  requestAnimationFrame(loop); if (!running || $('#field').hidden || !px.w) return; const dt = Math.min(50, now - (loop.l || now)); loop.l = now; frame += dt; G.s.time += dt / 1000;
  if (mv) { mv.t += dt / stepMs; if (mv.t >= 1) { mv = null; arrived(); } }
  if (!mv && !busy && !modal() && dir != null) { if (G.s.d !== dir) { G.s.d = dir; faceT = now + 55; } else if (now >= faceT) step(dir); }
  draw(now);
}
function draw(now) {
  const x = px.x, m = map(), s = G.s, W = px.w, H = px.h, t = mv ? 1 - mv.t : 0; const hx = (s.x + (mv ? (mv.fx - s.x) * t : 0)) * 16, hy = (s.y + (mv ? (mv.fy - s.y) * t : 0)) * 16;
  const cam = (h, v, mx) => mx * 16 <= v ? (mx * 16 - v) / 2 : Math.max(0, Math.min(mx * 16 - v, h + 8 - v / 2)); const cx = Math.round(cam(hx, W, m.w)), cy = Math.round(cam(hy, H, m.h)), fr = (now / 600 | 0) % 4;
  const x0 = Math.floor(cx / 16), y0 = Math.floor(cy / 16), solid = m.th === 'train' ? '~' : '#';
  for (let j = y0; j <= y0 + H / 16 + 1; j++) for (let i = x0; i <= x0 + W / 16 + 1; i++) { const c = m.t[j]?.[i] ?? solid, b = m.t[j + 1]?.[i] ?? solid; x.drawImage(tile(m.th, c === '%' ? '#' : c, (i * 7 + j * 13) % 6, 'H#%'.includes(b) ? b.replace('%', '#') : '.', c === '~' ? fr : 0), i * 16 - cx, j * 16 - cy); if (c === '%' && (now / 900 | 0) % 5 === 0 && (now % 900) < 120) { x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(i * 16 - cx + 7, j * 16 - cy + 7, 2, 2); } }
  const L = [], sense = hs2(); for (const c in m.pos) {
    const o = m.obj[c], [i, j] = m.pos[c]; if (goneObj(o)) { if (o.then) { x.drawImage(objSprite('gate'), i * 16 - cx, j * 16 - cy); } continue; } const X = i * 16 - cx, Y = j * 16 - cy; if (X < -48 || Y < -48 || X > W + 48 || Y > H + 48) continue;
    if (o.k === 'npc') L.push([Y, () => x.drawImage(person(o.look, npcD[c] ?? 0, 0), X, Y - 5 + ((now / 500 + i | 0) % 2 ? 0 : 0))]);
    else if (o.k === 'art' && BOSSP[o.s]) { const q = monSprite(BOSSP[o.s]); L.push([Y, () => x.drawImage(q, X + 8 - q.width / 2, Y + 16 - q.height + Math.round(Math.sin(now / 500)))]); }
    else if (o.k === 'art') L.push([Y, () => { x.drawImage(objSprite(o.a), X, Y - (o.a === 'phone' && o.s.startsWith('call') && !G.s.f[o.s] && (now / 80 | 0) % 14 < 6 ? (now / 80 | 0) % 2 : 0)); }]);
    else if (o.k === 'chest') L.push([Y, () => x.drawImage(objSprite(G.s.opened[doneKey(c)] ? 'chestO' : 'chest'), X, Y)]);
    else if (o.k === 'exit' && (m.th === 'library' || m.obj[c].lock || o.to === 'cave')) x.drawImage(objSprite('gate'), X, Y);
    else if (o.k === 'hid' && sense && !G.s.opened[doneKey(c)] && now % 1200 < 350) { x.fillStyle = '#fff8c0'; x.fillRect(X + 7, Y + 5, 2, 6); x.fillRect(X + 5, Y + 7, 6, 2); }
  }
  const f = mv ? [1, 0, 2, 0][(frame / 90 | 0) % 4] : 0; L.push([hy - cy + .1, () => { x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(Math.round(hx) - cx + 3, Math.round(hy) - cy + 13, 10, 3); x.drawImage(person(heroLook(s.hero.job, JOBS), s.d, f), Math.round(hx) - cx, Math.round(hy) - cy - 5); }]);
  // 仲間が後ろを1列で歩く
  s.allies.forEach((a, i) => { const p = trail[i]; if (!p) return; const q = mv && trail[i + 1] || p, X = Math.round((p[0] + (q[0] - p[0]) * t) * 16) - cx, Y = Math.round((p[1] + (q[1] - p[1]) * t) * 16) - cy, n = i ? trail[i - 1] : [s.x, s.y], g2 = q !== p ? [p[0] - q[0], p[1] - q[1]] : [n[0] - p[0], n[1] - p[1]], d = Math.max(0, DX.findIndex(([u, v]) => u === g2[0] && v === g2[1])); L.push([Y - .01 * i, () => { x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(X + 3, Y + 13, 10, 3); x.drawImage(person(heroLook(a.job, JOBS, a.c), d, f), X, Y - 5); }]); });
  L.sort((a, b) => a[0] - b[0]).forEach(l => l[1]()); px.flush();
}
let hsC = 0, hsV = false; function hs2() { if (frame - hsC > 1000 || !hsC) { hsC = frame || 1; hsV = party().some(h => hs(h).traits.includes('sense')); } return hsV; }

function start() { $('#title').hidden = true; $('#field').hidden = false; px ||= new Pixel($('#cv'), 184); px.fit(); setSound(G.s.opt.snd); running = true; const came = syncParty(); if (came.length) toast(`旅の仲間 ${came.join('・')}が 合流しました`, 4000); clampVitals(); setBgm(map().bgm); showPlace(); }
async function openMenu() { if (busy || mv || !running) return; sfx('ok'); const ctx = { multi: multiMenu, talk: () => TALK(g), reload: () => location.reload(), closeAll: () => { for (let i = 0; i < 6; i++) back(); } }; await ev(() => mainMenu(ctx)); if (ctx.warp) ev(() => go(ctx.warp, TOWNS[ctx.warp], true)); }

// ---- 入力 ----
const dp = $('#dpad'); let pid = null;
const aim = e => { const r = dp.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; if (Math.hypot(x, y) < 14) return; dir = Math.abs(x) > Math.abs(y) ? (x < 0 ? 1 : 2) : (y < 0 ? 3 : 0); lit(); };
const lit = () => ['d', 'l', 'r', 'u'].forEach((k, i) => dp.querySelector('.' + k).classList.toggle('on', dir === i));
dp.addEventListener('pointerdown', e => { e.preventDefault(); pid = e.pointerId; try { dp.setPointerCapture(pid); } catch { } aim(e); }); dp.addEventListener('pointermove', e => { if (e.pointerId === pid) aim(e); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) dp.addEventListener(t, e => { if (e.pointerId === pid) { pid = null; dir = null; lit(); } });
$('#b-act').addEventListener('click', act); $('#b-menu').addEventListener('click', openMenu); $('#talk').addEventListener('click', advance);
$('#stage').addEventListener('click', act);
document.addEventListener('pointerdown', unlock, true); document.addEventListener('touchend', unlock, true); document.addEventListener('contextmenu', e => { if (!/INPUT|TEXTAREA/.test(e.target.tagName)) e.preventDefault(); });
document.addEventListener('dblclick', e => e.preventDefault());
const K = { ArrowDown: 0, ArrowLeft: 1, ArrowRight: 2, ArrowUp: 3, s: 0, a: 1, d: 2, w: 3 }; let konami = [];
addEventListener('keydown', e => {
  if (/INPUT|TEXTAREA/.test(e.target.tagName)) { if (e.key === 'Escape') back(); return; } unlock(); const talk = !$('#talk').hidden;
  if (['Enter', ' ', 'z'].includes(e.key)) { if (talk) { e.preventDefault(); if (!e.repeat) advance(); } else if (e.key !== 'z' && document.activeElement?.tagName === 'BUTTON' && modalish()) return; else if (e.key === 'z' && modalish()) document.activeElement?.click?.(); else if (!e.repeat) { e.preventDefault(); act(); } return; }
  if (['Escape', 'x', 'Backspace'].includes(e.key)) { e.preventDefault(); if (talk) advance(); else if (modalish()) back(); else openMenu(); return; }
  if (e.key in K) { e.preventDefault(); if (modalish()) { const bs = [...document.querySelectorAll('#game button:not(:disabled)')].filter(b => b.offsetParent && b.closest([...document.querySelectorAll('.shade,.page,#cmd,#title-menu')].filter(q => q.offsetParent).at(-1)?.matches('.shade,.page') ? '.shade:last-child,.page:last-child' : '#cmd,#title-menu')); const i = bs.indexOf(document.activeElement), k = K[e.key]; bs[(i + (k === 0 || k === 2 ? 1 : -1) + bs.length) % bs.length]?.focus(); } else { keys.add(e.key); dir = K[e.key]; lit(); } if (!G.s) spell(K[e.key]); }
});
addEventListener('keyup', e => { keys.delete(e.key); if (e.key in K) { const l = [...keys].filter(k => k in K).at(-1); dir = l ? K[l] : null; lit(); } });
const modalish = () => modal() || !$('#battle').hidden || !$('#title').hidden;
addEventListener('blur', () => { keys.clear(); dir = null; lit(); }); addEventListener('pagehide', () => { if (running) save(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && running) save(); });

// ---- タイトル ----
let bonus = false;
function spell(d) { konami.push(d); konami = konami.slice(-8); if (konami.join('') === '33001212' && !bonus) { bonus = true; sfx('fanfare'); toast('なつかしい おまじないが きこえた！'); } }
function title() {
  const p = new Pixel($('#tcv'), 176), cast = ['katappo', 'nariyama', 'ameagari', 'nuime', 'tokei', 'nurucha', 'kippuru', 'ramen', 'shiorin']; bgm('title');
  const f = t => { if ($('#title').hidden) return; requestAnimationFrame(f); if (!p.w) return; const x = p.x, W = p.w, H = p.h; x.drawImage(battleBg('night', W, H), 0, 0); const y = Math.round(H * .62); for (let i = 0; i <= W / 16 + 1; i++) { x.drawImage(tile('night', '"', i % 5), i * 16, y); x.drawImage(tile('night', '=', i % 5), i * 16, y + 16); }
    const X = Math.round(((t / 22) % (W + 420)) - 210); x.fillStyle = '#1a1423'; x.fillRect(X - 1, y - 40, 202, 47); for (let c = 0; c < 3; c++) { const a = X + c * 67; x.fillStyle = '#b84838'; x.fillRect(a, y - 39, 65, 42); x.fillStyle = '#f0e0c0'; x.fillRect(a, y - 12, 65, 4); x.fillStyle = '#6a2c28'; x.fillRect(a, y - 39, 65, 3); x.fillStyle = '#f8e080'; for (const q of [4, 36]) { x.fillRect(a + q, y - 33, 25, 19); } x.save(); x.beginPath(); x.rect(a + 4, y - 33, 25, 19); x.rect(a + 36, y - 33, 25, 19); x.clip(); x.drawImage(monSprite(cast[c * 2]), a, y - 34 + Math.round(Math.sin(t / 300 + c))); x.drawImage(monSprite(cast[c * 2 + 1]), a + 32, y - 34 + Math.round(Math.sin(t / 340 + c * 2))); x.restore(); x.fillStyle = '#1a1423'; for (const q of [8, 18, 44, 54]) x.fillRect(a + q, y + 1, 6, 6); }
    x.drawImage(person({ hair: 'u', cloth: 'r', skin: 's', hat: 'band' }, 3, 0), W / 2 - 8 | 0, y + 14); p.flush(); }; requestAnimationFrame(f);
  const sv = load(), m = $('#title-menu'), room = new URLSearchParams(location.search).get('room');
  const cont = () => { G.s = sv; start(); };
  if (room && /^\d{5}$/.test(room)) m.append(btn(`部屋 ${room} に 参加する`, async () => { unlock(); if (sv) G.s = sv; await joinRoom(room); G.s = null; }, 'main'));
  if (sv) m.append(btn(`つづきから（${sv.hero.name} Lv${sv.hero.lv}）`, cont, room ? '' : 'main'));
  m.append(btn('はじめから', async () => { if (sv && !await yes('いまの セーブデータは 消えます。\nはじめから 遊びますか？', 'はじめから', 'やめる')) return; G.s = newState(); start(); await ev(async () => { await intro(g); if (bonus) { G.s.gold += 500; g.give('goldtag', 1); g.secret('konami'); } }); }, sv || room ? '' : 'main'));
  m.append(btn('データの ひっこし', async () => { if (await loadCode()) start(); }, 'ghost'));
  let sw = null; $('#title').addEventListener('pointerdown', e => { sw = [e.clientX, e.clientY]; }); $('#title').addEventListener('pointerup', e => { if (!sw) return; const a = e.clientX - sw[0], b = e.clientY - sw[1]; sw = null; if (Math.hypot(a, b) > 30) spell(Math.abs(a) > Math.abs(b) ? (a < 0 ? 1 : 2) : (b < 0 ? 3 : 0)); });
}
title(); requestAnimationFrame(loop);
if (location.hostname === 'localhost') window.__wm = { set stepMs(v) { stepMs = v; }, G, join, syncParty, go, fight, foeUnit, ev, g, SCRIPTS, intro, start, newState, addMon, healAll, MAPS, get busy() { return busy; }, act, step, free };
