// セーブデータと成長の処理
import { JOBS, MONS, needExp, needJexp, MAX_LV, MAX_JLV, ITEMS, EQUIP, itemName, SECRETS } from './data.js';
import { heroStats, monStats, NODE_COST } from './battle.js';
export const BASE_JOBS = ['sword', 'fist', 'mage', 'heal', 'thief', 'tamer', 'music', 'picker'];
const KEY = 'hoshikuzu-save-1';
export const newState = () => ({ v: 1, hero: { name: 'アルト', lv: 1, exp: 0, job: 'sword', jobs: { sword: { lv: 1, exp: 0, nodes: [] } }, eq: {} }, allies: [], mons: [], box: [], gold: 50, items: {}, eqs: {}, map: 'town1', x: 13, y: 3, d: 0, f: {}, dex: {}, opened: {}, secrets: {}, unlocked: [...BASE_JOBS], towns: { town1: 1 }, last: 'town1', opt: { snd: true, spd: 1 }, time: 0, raid: {} });
export const G = { s: null };
export const hs = (h = G.s.hero) => heroStats(h);
export const party = () => [G.s.hero, ...G.s.allies];
// 旅の仲間
export const CHARS = { mina: { name: 'ミーナ', job: 'heal', lv: 1, eq: {}, nodes: [0] }, gard: { name: 'ガルド', job: 'fist', lv: 4, eq: { a: 'apron' }, nodes: [0] }, lize: { name: 'リゼ', job: 'mage', lv: 8, eq: { w: 'ruler', a: 'raincoat' }, nodes: [0, 1] } };
export function join(c) {
  if (G.s.allies.some(a => a.c === c)) return false; const d = CHARS[c], lv = Math.max(d.lv, G.s.hero.lv);
  const a = { c, name: d.name, lv, exp: 0, job: d.job, jobs: { [d.job]: { lv: Math.min(MAX_JLV, 1 + Math.floor(lv / 3)), exp: 0, nodes: [...d.nodes] } }, eq: { ...d.eq } }; const m = heroStats(a).st; a.hp = m.hp; a.mp = m.mp; G.s.allies.push(a); return true;
}
// 前のバージョンのセーブデータに、いるはずの仲間を加える
export function syncParty() { const f = G.s.f, o = []; if (f.start && join('mina')) o.push('ミーナ'); if ((f.call1 || f.call2 || f.call3 || f.b1) && join('gard')) o.push('ガルド'); if (f.ch2 && join('lize')) o.push('リゼ'); while (G.s.mons.length > 1) G.s.box.unshift(G.s.mons.pop()); return o; }
export function clampVitals() { for (const h of party()) { const m = hs(h).st; h.hp = Math.min(h.hp ?? m.hp, m.hp); h.mp = Math.min(h.mp ?? m.mp, m.mp); } for (const x of G.s.mons) { const t = monStats(x).st; x.hp = Math.min(x.hp ?? t.hp, t.hp); x.mp = Math.min(x.mp ?? t.mp, t.mp); } }
export function healAll() { for (const h of party()) { const m = hs(h).st; h.hp = m.hp; h.mp = m.mp; } for (const x of [...G.s.mons, ...G.s.box]) { const t = monStats(x).st; x.hp = t.hp; x.mp = t.mp; } }
export function save() { try { localStorage.setItem(KEY, JSON.stringify(G.s)); return true; } catch { return false; } }
export function load() { try { return fix(JSON.parse(localStorage.getItem(KEY))); } catch { return null; } }
function fix(s) { if (!s || s.v !== 1 || !s.hero || !JOBS[s.hero.job]) return null; const n = newState(); const r = { ...n, ...s, opt: { ...n.opt, ...s.opt } }; for (const k of ['mons', 'box']) r[k] = (Array.isArray(r[k]) ? r[k] : []).filter(m => MONS[m?.sp]); r.allies = (Array.isArray(r.allies) ? r.allies : []).filter(a => CHARS[a?.c] && JOBS[a.job]); for (const k in r.items) if (!ITEMS[k]) delete r.items[k]; for (const k in r.eqs) if (!EQUIP[k]) delete r.eqs[k]; return r; }
export function exportCode() { const b = new TextEncoder().encode(JSON.stringify(G.s)); let t = ''; for (const c of b) t += String.fromCharCode(c); return 'HK1' + btoa(t); }
export function importCode(c) { try { c = c.replace(/\s/g, ''); if (!c.startsWith('HK1')) return null; return fix(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(c.slice(3)), x => x.charCodeAt(0))))); } catch { return null; } }
export function give(id, n = 1) { const t = EQUIP[id] ? G.s.eqs : G.s.items; t[id] = Math.min(99, (t[id] || 0) + n); }
export function take(id, n = 1) { const t = EQUIP[id] ? G.s.eqs : G.s.items; t[id] = (t[id] || 0) - n; if (t[id] <= 0) delete t[id]; }
export const has = id => !!(G.s.items[id] || G.s.eqs[id]);
export const spLeft = (j, h = G.s.hero) => { const q = h.jobs[j]; return q ? q.lv - q.nodes.reduce((a, i) => a + NODE_COST[i], 0) : 0; };
export const caughtCount = () => Object.values(G.s.dex).filter(v => v === 2).length;
export function addMon(m) { const t = monStats(m).st, x = { sp: m.sp, lv: m.lv, exp: 0, shiny: !!m.shiny, hp: t.hp, mp: t.mp }; G.s.dex[m.sp] = 2; if (G.s.mons.length < 1) { G.s.mons.push(x); return true; } G.s.box.push(x); return false; }
export const jobOpen = (h, j) => { const r = JOBS[j].req; return !r || (r.secret ? G.s.unlocked.includes(j) : Object.entries(r).every(([k, l]) => (h.jobs[k]?.lv || 0) >= l)); };
export function secret(id) { if (G.s.secrets[id]) return null; G.s.secrets[id] = 1; return SECRETS[id][0]; }
// 経験値を配り、知らせる文を返す
export function gain(exp, jexp) {
  const lvs = [], jobs = [], news = [];
  for (const h of party()) {
    const a = hs(h).st, l0 = h.lv; h.exp += exp; while (h.lv < MAX_LV && h.exp >= needExp(h.lv)) { h.exp -= needExp(h.lv); h.lv++; }
    if (h.lv > l0) { const b = hs(h).st; h.hp += b.hp - a.hp; h.mp += b.mp - a.mp; lvs.push(`${h.name}は レベル${h.lv}に 上がった！`); }
    const q = h.jobs[h.job], open = Object.keys(JOBS).filter(j => jobOpen(h, j)), q0 = q.lv; q.exp += jexp;
    while (q.lv < MAX_JLV && q.exp >= needJexp(q.lv)) { q.exp -= needJexp(q.lv); q.lv++; } if (q.lv >= MAX_JLV) q.exp = 0;
    if (q.lv > q0) { jobs.push(`${h.name}の ${JOBS[h.job].n}が Lv${q.lv}！ ポイント+${q.lv - q0}`); for (const j in JOBS) if (jobOpen(h, j) && !open.includes(j)) news.push(`${h.name}は 新しい職業「${JOBS[j].n}」に\nなれるように なった！`); }
  }
  for (const m of G.s.mons) { m.exp = (m.exp || 0) + exp; const l0 = m.lv; while (m.lv < MAX_LV && m.exp >= needExp(m.lv)) { m.exp -= needExp(m.lv); m.lv++; } if (m.lv > l0) lvs.push(`${m.nick || MONS[m.sp].n}は レベル${m.lv}に 上がった！`); }
  const pack = a => { const o = []; for (let i = 0; i < a.length; i += 3) o.push(a.slice(i, i + 3).join('\n')); return o; };
  return [...pack(lvs), ...pack(jobs), ...news];
}
export const giveText = (id, n = 1) => `「${itemName(id)}」${n > 1 ? `×${n}` : ''}`;
export { ITEMS };
