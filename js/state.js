// セーブデータと成長の処理
import { JOBS, MONS, needExp, needJexp, MAX_LV, MAX_JLV, ITEMS, EQUIP, itemName, SECRETS } from './data.js';
import { heroStats, monStats, NODE_COST } from './battle.js';
export const BASE_JOBS = ['sword', 'fist', 'mage', 'heal', 'thief', 'tamer', 'music', 'picker'];
const KEY = 'wasuremono-save-1';
export const newState = () => ({ v: 1, hero: { name: 'ナナシ', lv: 1, exp: 0, job: 'sword', jobs: { sword: { lv: 1, exp: 0, nodes: [] } }, eq: {} }, mons: [], box: [], gold: 50, items: {}, eqs: {}, map: 'town1', x: 13, y: 3, d: 0, f: {}, dex: {}, opened: {}, secrets: {}, unlocked: [...BASE_JOBS], towns: { town1: 1 }, last: 'town1', opt: { snd: true, spd: 1 }, time: 0, raid: {} });
export const G = { s: null };
export const hs = () => heroStats(G.s.hero);
export function clampVitals() { const h = G.s.hero, m = hs().st; h.hp = Math.min(h.hp ?? m.hp, m.hp); h.mp = Math.min(h.mp ?? m.mp, m.mp); for (const x of G.s.mons) { const t = monStats(x).st; x.hp = Math.min(x.hp ?? t.hp, t.hp); x.mp = Math.min(x.mp ?? t.mp, t.mp); } }
export function healAll() { const h = G.s.hero, m = hs().st; h.hp = m.hp; h.mp = m.mp; for (const x of [...G.s.mons, ...G.s.box]) { const t = monStats(x).st; x.hp = t.hp; x.mp = t.mp; } }
export function save() { try { localStorage.setItem(KEY, JSON.stringify(G.s)); return true; } catch { return false; } }
export function load() { try { return fix(JSON.parse(localStorage.getItem(KEY))); } catch { return null; } }
function fix(s) { if (!s || s.v !== 1 || !s.hero || !JOBS[s.hero.job]) return null; const n = newState(); const r = { ...n, ...s, opt: { ...n.opt, ...s.opt } }; for (const k of ['mons', 'box']) r[k] = (Array.isArray(r[k]) ? r[k] : []).filter(m => MONS[m?.sp]); for (const k in r.items) if (!ITEMS[k]) delete r.items[k]; for (const k in r.eqs) if (!EQUIP[k]) delete r.eqs[k]; return r; }
export function exportCode() { const b = new TextEncoder().encode(JSON.stringify(G.s)); let t = ''; for (const c of b) t += String.fromCharCode(c); return 'WM1' + btoa(t); }
export function importCode(c) { try { c = c.replace(/\s/g, ''); if (!c.startsWith('WM1')) return null; return fix(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(c.slice(3)), x => x.charCodeAt(0))))); } catch { return null; } }
export function give(id, n = 1) { const t = EQUIP[id] ? G.s.eqs : G.s.items; t[id] = Math.min(99, (t[id] || 0) + n); }
export function take(id, n = 1) { const t = EQUIP[id] ? G.s.eqs : G.s.items; t[id] = (t[id] || 0) - n; if (t[id] <= 0) delete t[id]; }
export const has = id => !!(G.s.items[id] || G.s.eqs[id]);
export const spLeft = j => { const q = G.s.hero.jobs[j]; return q ? q.lv - q.nodes.reduce((a, i) => a + NODE_COST[i], 0) : 0; };
export const caughtCount = () => Object.values(G.s.dex).filter(v => v === 2).length;
export function addMon(m) { const t = monStats(m).st, x = { sp: m.sp, lv: m.lv, exp: 0, shiny: !!m.shiny, hp: t.hp, mp: t.mp }; G.s.dex[m.sp] = 2; if (G.s.mons.length < 3) { G.s.mons.push(x); return true; } G.s.box.push(x); return false; }
export function checkJobs() {
  const out = []; for (const j in JOBS) { const r = JOBS[j].req; if (!r || r.secret || G.s.unlocked.includes(j)) continue; if (Object.entries(r).every(([k, l]) => (G.s.hero.jobs[k]?.lv || 0) >= l)) { G.s.unlocked.push(j); out.push(j); } } return out;
}
export function secret(id) { if (G.s.secrets[id]) return null; G.s.secrets[id] = 1; return SECRETS[id][0]; }
// 経験値を配り、知らせる文を返す
export function gain(exp, jexp) {
  const h = G.s.hero, o = [], a = hs().st; h.exp += exp;
  while (h.lv < MAX_LV && h.exp >= needExp(h.lv)) { h.exp -= needExp(h.lv); h.lv++; const b = hs().st; o.push(`${h.name}は レベル${h.lv}に 上がった！\nHP+${b.hp - a.hp}　こうげき+${b.atk - a.atk}　ぼうぎょ+${b.def - a.def}`); h.hp = (h.hp || 0) + b.hp - a.hp; h.mp = (h.mp || 0) + b.mp - a.mp; Object.assign(a, b); }
  const q = h.jobs[h.job]; q.exp += jexp;
  while (q.lv < MAX_JLV && q.exp >= needJexp(q.lv)) { q.exp -= needJexp(q.lv); q.lv++; o.push(`職業「${JOBS[h.job].n}」が レベル${q.lv}に なった！\nスキルポイントを 1 もらった。`); }
  if (q.lv >= MAX_JLV) q.exp = 0;
  for (const j of checkJobs()) o.push(`新しい職業「${JOBS[j].n}」に\nなれるように なった！`);
  for (const m of G.s.mons) { m.exp = (m.exp || 0) + exp; let up = 0; const ks = monStats(m).skills.length; while (m.lv < MAX_LV && m.exp >= needExp(m.lv)) { m.exp -= needExp(m.lv); m.lv++; up = 1; } if (up) { const s = monStats(m).skills; o.push(`${m.nick || MONS[m.sp].n}は レベル${m.lv}に 上がった！` + (s.length > ks ? '\n新しい とくぎを おぼえた！' : '')); } }
  return o;
}
export const giveText = (id, n = 1) => `「${itemName(id)}」${n > 1 ? `×${n}` : ''}`;
export { ITEMS };
