// メニュー画面いろいろ
import { JOBS, SKILLS, TRAITS, MONS, DEX, ITEMS, EQUIP, SLOT, STATS, ELEM, SECRETS, skillDesc, itemName, needExp, needJexp, MAX_JLV, BOSSES, MAX_LV } from './data.js';
import { monStats, heroStats, NODE_COST, nodeOpen } from './battle.js';
import { G, hs, clampVitals, save, exportCode, importCode, take, give, spLeft, caughtCount, party, jobOpen } from './state.js';
import { el, btn, page, choose, yes, prompt, say, toast, spriteEl, bar } from './ui.js';
import { monSprite, person, heroLook } from './art.js';
import { sfx, setSound } from './audio.js';
import { MAPS } from './maps.js';
const monName = m => m.nick || MONS[m.sp].n;
const statGrid = st => el('div', 'stats', null, ...Object.keys(STATS).map(k => el('span', '', STATS[k], el('b', '', st[k]))));
const heroSpr = (px, h = G.s.hero) => spriteEl(person(heroLook(h.job, JOBS, h.c)), px);
let who = 0; // いま選んでいる仲間
const tabs = (b, p, on) => { if (who >= party().length) who = 0; b.append(el('div', 'tabs', null, ...party().map((h, i) => { const t = btn('', () => { who = i; sfx('ok'); on?.(); p.redraw(); }, i === who ? 'on' : ''); t.append(heroSpr(32, h), el('span', '', h.name)); return t; }))); return party()[who]; };
const spOf = h => Object.keys(h.jobs).reduce((a, j) => a + spLeft(j, h), 0);
// まんたん: 覚えている回復の技で みんなを回復する
function fillUp() {
  const all = [...party().map(o => ({ o, x: heroStats(o) })), ...G.s.mons.map(o => ({ o, x: monStats(o) }))]; let n = 0;
  for (let k = 0; k < 60; k++) {
    const t = all.filter(a => a.o.hp < a.x.st.hp).sort((a, b) => a.o.hp / a.x.st.hp - b.o.hp / b.x.st.hp)[0]; if (!t) break; let best = null;
    for (const c of all) for (const id of c.x.skills) { const s = SKILLS[id]; if (s.k !== 'heal' || !['a1', 'aa'].includes(s.t)) continue; const mp = Math.ceil(s.mp * (c.x.traits.includes('save') ? .75 : 1)); if (c.o.mp >= mp && (!best || s.p / mp > best.r)) best = { c, s, mp, r: s.p / mp }; }
    if (!best) break; best.c.o.mp -= best.mp; const v = Math.round((best.c.x.st.mag * best.s.p + 8) * (best.c.x.traits.includes('healup') ? 1.25 : 1)); for (const a of best.s.t === 'aa' ? all : [t]) a.o.hp = Math.min(a.x.st.hp, a.o.hp + v); n++;
  }
  sfx(n ? 'heal' : 'back'); toast(n ? 'みんなの HPを 回復した' : all.every(a => a.o.hp >= a.x.st.hp) ? 'みんな 元気です' : '回復の技か MPが 足りません'); save();
}
const row = (icon, n, d, r, f, off) => { const b = btn('', () => { sfx('ok'); f(); }); if (icon) b.append(icon); b.append(el('span', '', n, ...(d ? [el('small', '', d)] : []))); if (r) b.append(el('em', '', r)); b.disabled = !!off; return b; };

export async function mainMenu(ctx) {
  await page('メニュー', (b, p) => {
    clampVitals(); const go = f => async () => { sfx('ok'); await f(ctx, p); if (b.isConnected) p.redraw(); };
    b.append(el('div', 'list', null, ...party().map((h, i) => { const st = hs(h).st, r = row(heroSpr(44, h), `${h.name}　Lv${h.lv}`, `${JOBS[h.job].n} Lv${h.jobs[h.job].lv}　HP ${h.hp}/${st.hp}　MP ${h.mp}/${st.mp}`, spOf(h) ? `P${spOf(h)}` : '', async () => { who = i; await statusPage(); p.redraw(); }); return r; })));
    const sp = party().reduce((a, h) => a + spOf(h), 0);
    b.append(el('div', 'tiles', null, btn('仲間と はなす', go(ctx.talk), 'main'), btn('まんたん', () => { fillUp(); p.redraw(); }), btn(sp ? `スキルツリー（${sp}）` : 'スキルツリー', go(skillPage)), btn('そうび', go(equipPage)), btn('どうぐ', go(itemPage)), btn('つうしん', go(ctx.multi)), btn('おとも', go(partyPage)), btn('遺失物台帳', go(dexPage)), btn('ひみつ帳', go(secretPage)), btn('せってい', go(optPage)), btn('セーブ', () => { toast(save() ? 'セーブしました' : 'この端末には 保存できません。設定の「ひっこしコード」を つかってください'); sfx('item'); })), el('p', '', `${G.s.gold}G`));
    b.append(el('p', 'note', `${MAPS[G.s.map].n}　プレイ時間 ${Math.floor(G.s.time / 3600)}時間${Math.floor(G.s.time / 60) % 60}分`));
  });
}
const statusPage = () => page('つよさ', (b, p) => {
  const h = tabs(b, p), x = hs(h), q = h.jobs[h.job];
  b.append(el('div', 'who', null, heroSpr(80, h), el('div', '', null, el('p', '', h.name), el('p', 'note', `Lv${h.lv}　つぎのレベルまで ${h.lv < MAX_LV ? needExp(h.lv) - h.exp : 0}\n${JOBS[h.job].n} Lv${q.lv}　${q.lv < MAX_JLV ? `つぎまで ${needJexp(q.lv) - q.exp}` : 'マスター！'}`))), statGrid(x.st), el('h3', '', '特性'), el('div', 'list', null, ...(x.traits.length ? x.traits.map(t => el('p', '', TRAITS[t][0], el('small', '', TRAITS[t][1]))) : [el('p', 'note', 'まだありません')])), el('h3', '', 'おぼえた とくぎ'), el('div', 'list', null, ...(x.skills.length ? x.skills.map(s => el('p', '', `${SKILLS[s].n}　MP${SKILLS[s].mp}`, el('small', '', skillDesc(SKILLS[s])))) : [el('p', 'note', 'スキルツリーで おぼえられます')])));
});
const nodeInfo = n => { const [t, v] = n.split(':'); if (t === 's') return [SKILLS[v].n, 'とくぎ', skillDesc(SKILLS[v]) + `（MP${SKILLS[v].mp}）`]; if (t === 't') return [TRAITS[v][0], '特性', TRAITS[v][1]]; const [k, a] = v.split('+'); return [`${STATS[k]}+${a}%`, '能力', `${STATS[k]}が ずっと${a}% 上がる`]; };
export async function skillPage() {
  let cur = null;
  await page('スキルツリー', (b, p) => {
    const h = tabs(b, p, () => { cur = null; }); cur ||= h.job; const J = JOBS[cur], q = h.jobs[cur], left = spLeft(cur, h);
    b.append(btn(`${J.n} Lv${q.lv}　（職業を きりかえ）`, async () => { const js = Object.keys(h.jobs), i = await choose('どの職業の ツリーを 見る？', js.map(j => ({ n: `${JOBS[j].n} Lv${h.jobs[j].lv}`, r: spLeft(j, h) ? `P${spLeft(j, h)}` : '' }))); if (i >= 0) { cur = js[i]; p.redraw(); } }));
    b.append(el('p', '', `のこりスキルポイント: ${left}`), el('p', 'note', 'おぼえた技や特性は、転職しても ずっと使えます。'));
    const t = el('div', 'tree'), nodes = [];
    J.tree.forEach((n, i) => { const [a, k] = nodeInfo(n), got = q.nodes.includes(i), open = nodeOpen(q.nodes, i); const e = btn(a, () => pick(i), 'node' + (i === 0 || i === 7 ? ' wide' : '') + (got ? ' got' : open ? ' open' : '')); e.append(el('small', '', got ? `${k}・おぼえた` : `${k}・${NODE_COST[i]}P`)); nodes.push(e); t.append(e); });
    b.append(el('p', 'note', `左: ${J.br[0]}のみち　／　右: ${J.br[1]}のみち`), t);
    requestAnimationFrame(() => { const o = t.getBoundingClientRect(), s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); for (const [f, g] of [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 6], [5, 7], [6, 7]]) { const A = nodes[f].getBoundingClientRect(), B = nodes[g].getBoundingClientRect(), l = document.createElementNS('http://www.w3.org/2000/svg', 'line'); const v = { x1: A.x + A.width / 2 - o.x, y1: A.bottom - o.y, x2: B.x + B.width / 2 - o.x, y2: B.y - o.y, 'stroke-width': 4, stroke: q.nodes.includes(f) ? '#e8603c' : '#5b519a' }; for (const k in v) l.setAttribute(k, v[k]); s.append(l); } t.prepend(s); });
    async function pick(i) {
      const [a, k, d] = nodeInfo(J.tree[i]); if (q.nodes.includes(i)) return say(a, d); if (!nodeOpen(q.nodes, i)) return say(a, d + '\n（まだ 道が つながっていません）'); if (left < NODE_COST[i]) return say(a, d + `\n（スキルポイントが ${NODE_COST[i]} 必要です）`);
      if (await yes(`${a}（${k}）\n${d}\n\n${NODE_COST[i]}ポイントで おぼえる？`, 'おぼえる', 'やめる')) { q.nodes.push(i); sfx('level'); toast(`${a}を おぼえた！`); clampVitals(); save(); p.redraw(); }
    }
  });
}
export async function jobPage(ctx) {
  await page('しごと案内所', (b, p) => {
    const h = tabs(b, p); b.append(el('p', 'note', 'いつでも 転職できます。 レベルも 技も そのまま。\n2つの職業を きたえると、進化職が ひらきます。'));
    const l = el('div', 'list'); b.append(l);
    for (const j in JOBS) {
      const J = JOBS[j], ok = jobOpen(h, j), sec = J.req?.secret, q = h.jobs[j];
      const need = !ok && (sec ? `？？？「${sec}」` : Object.entries(J.req).map(([k, v]) => `${JOBS[k].n}Lv${v}（いま${h.jobs[k]?.lv || 0}）`).join(' ＋ '));
      l.append(row(spriteEl(person(ok ? heroLook(j, JOBS, h.c) : { hair: 'q', cloth: 'q', skin: 'q', pants: 'q' }), 40), ok || !sec ? J.n : '？？？', ok ? J.d : need, h.job === j ? 'いまの職業' : q ? `Lv${q.lv}` : '', async () => {
        if (h.job === j) return; const m = ['HP', 'MP', '攻', '守', '魔', '速'].map((n, i) => `${n}${J.mul[i]}`).join('　');
        if (await yes(`${J.n}に 転職しますか？\n${J.d}\n${m}（100が ふつう）`, '転職する', 'やめる')) { h.job = j; h.jobs[j] ||= { lv: 1, exp: 0, nodes: [] }; clampVitals(); sfx('fanfare'); toast(`${h.name}は ${J.n}に なった！`); save(); ctx.redrawHero?.(); p.redraw(); }
      }, !ok));
    }
  });
}
function monPage(m, where) {
  return page(monName(m), (b, p) => {
    const x = monStats(m), d = MONS[m.sp]; const act = el('div', 'tiles');
    b.append(el('div', 'who', null, spriteEl(monSprite(m.sp, m.shiny), 128), el('div', '', null, el('p', '', `Lv${m.lv}　${ELEM[d.e]}属性` + (m.plus ? `　+${m.plus}` : '') + (m.shiny ? '　★' : '')), el('p', 'note', `HP ${m.hp}/${x.st.hp}　MP ${m.mp}/${x.st.mp}\nつぎのレベルまで ${needExp(m.lv) - (m.exp || 0)}`))), el('p', 'note', d.d), statGrid(x.st), el('p', '', `特性: ${TRAITS[d.tr][0]}`, el('small', 'note', '　' + TRAITS[d.tr][1])), el('h3', '', 'とくぎ'), el('div', 'list', null, ...d.sk.map(([l, s]) => el('p', l > m.lv ? 'note' : '', l > m.lv ? `Lv${l}で おぼえる` : `${SKILLS[s].n}　MP${SKILLS[s].mp}`, ...(l > m.lv ? [] : [el('small', 'note', '　' + skillDesc(SKILLS[s]))])))), act);
    act.append(btn('名前をつける', async () => { const n = await prompt('あたらしい名前', m.nick || d.n); if (n) { m.nick = n; p.title(n); save(); p.redraw(); } }));
    if (where === 'party') { act.append(btn('待合室で 休ませる', () => { G.s.mons.splice(G.s.mons.indexOf(m), 1); G.s.box.push(m); save(); p.end(); })); }
    if (where === 'box') {
      act.append(btn('つれていく', async () => { G.s.box.splice(G.s.box.indexOf(m), 1); G.s.box.push(...G.s.mons.splice(0, 1)); G.s.mons.push(m); save(); p.end(); }));
      const same = [...G.s.mons, ...G.s.box].filter(q => q !== m && q.sp === m.sp && (q.plus || 0) < 10);
      act.append(btn('思い出を ゆずる', async () => { if (!same.length) return say('', '同じ種類の 仲間が いると、\n思い出を ゆずって 強くできます。（最大+10）'); const i = await choose('だれに ゆずる？\n（この子は 旅立ちます）', same.map(q => `${monName(q)} Lv${q.lv} +${q.plus || 0}`)); if (i < 0) return; same[i].plus = Math.min(10, (same[i].plus || 0) + 1 + (m.plus || 0)); if (m.shiny) same[i].shiny = true; G.s.box.splice(G.s.box.indexOf(m), 1); clampVitals(); sfx('level'); toast(`${monName(same[i])}が +${same[i].plus}に なった！`); save(); p.end(); }));
    }
  });
}
const monRow = (m, f) => row(spriteEl(monSprite(m.sp, m.shiny), 48), monName(m) + (m.plus ? ` +${m.plus}` : ''), `Lv${m.lv}　HP ${m.hp}/${monStats(m).st.hp}`, ELEM[MONS[m.sp].e], f);
const partyPage = () => page('おとも', (b, p) => { b.append(el('div', 'list', null, ...G.s.mons.map(m => monRow(m, async () => { await monPage(m, 'party'); p.redraw(); }))), el('p', 'note', `戦ったモンスターが 起き上がって、ついて来てくれることが あります。\nつれて歩けるのは 1匹だけ。 入れかえは 町の 待合室で できます。（待合室に ${G.s.box.length}匹）`)); });
export const boxPage = () => page('待合室', (b, p) => { b.append(el('h3', '', 'つれている おとも'), el('div', 'list', null, ...G.s.mons.map(m => monRow(m, async () => { await monPage(m, 'party'); p.redraw(); }))), el('h3', '', `休んでいる仲間（${G.s.box.length}匹）`), el('div', 'list', null, ...(G.s.box.length ? G.s.box.map(m => monRow(m, async () => { await monPage(m, 'box'); p.redraw(); })) : [el('p', 'note', 'からっぽです')]))); });

const itemPage = ctx => page('どうぐ', (b, p) => {
  const ids = Object.keys(ITEMS).filter(i => G.s.items[i]), use = ids.filter(i => !ITEMS[i].key), key = ids.filter(i => ITEMS[i].key);
  b.append(el('div', 'list', null, ...(use.length ? use.map(i => row(null, ITEMS[i].n, ITEMS[i].d, '×' + G.s.items[i], () => useItem(i))) : [el('p', 'note', 'なにも 持っていません')])));
  if (key.length) b.append(el('h3', '', 'だいじなもの'), ...key.map(i => el('p', '', ITEMS[i].n, el('small', 'note', '　' + ITEMS[i].d))));
  async function useItem(i) {
    const u = ITEMS[i].u; if (!u || ['st', 'tame', 'cure'].includes(u[0])) return say('', 'いまは 使えません。'); if (u[0] === 'exit') { if (MAPS[G.s.map].town) return say('', 'もう 町に います。'); if (await yes('最後に よった町へ もどりますか？')) { take(i); p.end(); ctx.warp = G.s.last; ctx.closeAll?.(); } return; }
    const us = [...party().map(h => ({ o: h, n: h.name, st: heroStats(h).st })), ...G.s.mons.map(m => ({ o: m, n: monName(m), st: monStats(m).st }))]; const c = await choose(`${ITEMS[i].n}を だれに？`, us.map(x => ({ n: x.n, d: `HP ${x.o.hp}/${x.st.hp}　MP ${x.o.mp}/${x.st.mp}` }))); if (c < 0) return; const x = us[c];
    if (u[0] === 'hp') { if (x.o.hp >= x.st.hp) return say('', 'HPは まんたんです。'); x.o.hp = Math.min(x.st.hp, x.o.hp + u[1]); } else if (u[0] === 'mp') { if (x.o.mp >= x.st.mp) return say('', 'MPは まんたんです。'); x.o.mp = Math.min(x.st.mp, x.o.mp + u[1]); } else return say('', '戦闘中に 使う 道具です。');
    take(i); sfx('heal'); p.redraw();
  }
});
export const eqText = id => { const e = EQUIP[id]; return Object.entries(e.b).map(([k, v]) => `${STATS[k]}${v > 0 ? '+' : ''}${v}`).join(' ') + (e.tr ? `　特性「${TRAITS[e.tr][0]}」` : ''); };
export const equipPage = () => page('そうび', (b, p) => {
  const h = tabs(b, p); b.append(statGrid(hs(h).st));
  b.append(el('div', 'list', null, ...Object.keys(SLOT).map(s => row(null, `${SLOT[s]}：${h.eq[s] ? EQUIP[h.eq[s]].n : 'なし'}`, h.eq[s] ? eqText(h.eq[s]) : '', '', async () => {
    const ids = Object.keys(G.s.eqs).filter(i => EQUIP[i].s === s); const c = await choose(`${SLOT[s]}を えらぶ`, [...ids.map(i => ({ n: EQUIP[i].n, d: eqText(i) })), ...(h.eq[s] ? ['はずす'] : [])]); if (c < 0) return; if (h.eq[s]) give(h.eq[s]); if (c < ids.length) { h.eq[s] = ids[c]; take(ids[c]); } else delete h.eq[s]; clampVitals(); sfx('item'); save(); p.redraw();
  }))));
});
const dexPage = () => page('遺失物台帳', b => {
  b.append(el('p', 'note', `返せた名前 ${caughtCount()}　見つけた数 ${Object.keys(G.s.dex).length}／${DEX.length}`));
  b.append(el('div', 'dex', null, ...DEX.map(id => { const v = G.s.dex[id]; const e = btn('', () => v ? say(MONS[id].n + (v === 2 ? ' ★' : ''), [MONS[id].d, `${ELEM[MONS[id].e]}属性　特性「${TRAITS[MONS[id].tr][0]}」\n${BOSSES.includes(id) ? '仲間に できない 大物' : `すみか: ${Object.values(MAPS).filter(m => m.enc?.includes(id)).map(m => m.n).join('、') || '？？？'}`}`]) : say('', 'まだ 見つけていません。'), v ? '' : 'un'); if (v !== undefined) e.append(spriteEl(monSprite(id), 48)); else e.append(spriteEl(monSprite(id), 48)); e.append(el('span', '', v ? MONS[id].n : '？？？')); return e; })));
});
const secretPage = () => page('ひみつ帳', b => { b.append(el('p', 'note', `見つけた ひみつ ${Object.keys(G.s.secrets).length}／${Object.keys(SECRETS).length}\n見つけていないものには ヒントが 出ています。`), el('div', 'list', null, ...Object.entries(SECRETS).map(([k, [n, h]]) => el('p', '', G.s.secrets[k] ? `◆ ${n}` : '◇ ？？？', el('small', 'note', '　' + h))))); });
const optPage = ctx => page('せってい', (b, p) => {
  const o = G.s.opt; b.append(btn(`音: ${o.snd ? 'あり' : 'なし'}`, () => { o.snd = !o.snd; setSound(o.snd); save(); p.redraw(); }), btn(`戦闘の速さ: ${['', 'ふつう', 'はやい', 'とてもはやい'][o.spd]}`, () => { o.spd = o.spd % 3 + 1; save(); p.redraw(); }), el('h3', '', 'ひっこしコード'), el('p', 'note', 'セーブデータを 文字にして、ほかの端末へ うつせます。\nメモなどに 保存しておくと 安心です。'), btn('コードを 出す', () => codePage()), btn('コードから 復元する', async () => { if (await loadCode()) { ctx.reload(); } }), btn('タイトルへ もどる', async () => { save(); location.href = location.pathname; }, 'ghost'));
});
const codePage = () => page('ひっこしコード', b => { const c = exportCode(), t = el('textarea'); t.readOnly = true; t.value = c; t.setAttribute('aria-label', 'ひっこしコード'); b.append(t, btn('コピーする', async () => { try { await navigator.clipboard.writeText(c); toast('コピーしました'); } catch { t.focus(); t.select(); toast('長押しで コピーしてください'); } }, 'main')); });
export async function loadCode() {
  let ok = false; await page('コードから 復元', (b, p) => { const t = el('textarea'); t.placeholder = 'WM1… で始まるコードを 貼りつけ'; t.setAttribute('aria-label', 'ひっこしコード'); b.append(t, btn('復元する', async () => { const s = importCode(t.value); if (!s) return say('', 'コードが 正しくないようです。'); if (await yes(`${s.hero.name} Lv${s.hero.lv} の データで\n上書きしますか？`)) { G.s = s; save(); ok = true; p.end(); } }, 'main')); }); return ok;
}
