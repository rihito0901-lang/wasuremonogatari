// PeerJSで端末どうしを直接つなぐ。部屋を作った人（ホスト）が戦闘を計算する
const PRE = 'wasuremonogatari-v1-';
let lib;
const loadLib = () => lib ||= new Promise((ok, ng) => { const s = document.createElement('script'); s.src = 'vendor/peerjs.min.js'; s.onload = () => ok(window.Peer); s.onerror = () => { lib = null; ng(new Error('lib')); }; document.head.append(s); });
const ERR = { 'peer-unavailable': 'その番号の部屋が 見つかりません。', 'unavailable-id': 'busy', network: '通信サーバーに つながりません。', 'browser-incompatible': 'このブラウザは 通信に 対応していません。' };
export class Net {
  constructor() { this.conns = new Map(); this.on = () => {}; this.closed = false; }
  async open(id) {
    const Peer = await loadLib(); this.peer = new Peer(id, { debug: 0 });
    await new Promise((ok, ng) => { const t = setTimeout(() => ng(new Error('通信サーバーから 返事がありません。')), 15000); this.peer.on('open', () => { clearTimeout(t); ok(); }); this.peer.on('error', e => { clearTimeout(t); ng(new Error(ERR[e.type] || '通信エラーが おきました。')); this.fail?.(new Error(ERR[e.type] || '通信エラー')); }); });
    this.peer.on('disconnected', () => { if (!this.closed && !this.peer.destroyed) try { this.peer.reconnect(); } catch { } });
    this.beat = setInterval(() => { const now = Date.now(); for (const [k, c] of this.conns) { if (now - c.seen > 20000) this.drop(k); else this.raw(c, { t: 'ping' }); } }, 4000);
  }
  async host() { for (let i = 0; i < 4; i++) { const code = String(10000 + Math.random() * 90000 | 0); try { await this.open(PRE + code); this.code = code; this.peer.on('connection', c => this.wire(c)); return code; } catch (e) { this.peer?.destroy(); clearInterval(this.beat); if (e.message !== 'busy') throw e; } } throw new Error('部屋を つくれませんでした。'); }
  async join(code) { await this.open(undefined); const c = this.peer.connect(PRE + code, { reliable: true }); await new Promise((ok, ng) => { const t = setTimeout(() => ng(new Error('つながりませんでした。\nWi-Fiを かえると つながることが あります。')), 15000); this.fail = e => { clearTimeout(t); ng(e); }; this.wire(c, () => { clearTimeout(t); ok(); }); }); this.hostId = c.peer; }
  wire(c, opened) {
    c.on('open', () => { if (this.conns.size >= 8) return c.close(); c.seen = Date.now(); this.conns.set(c.peer, c); opened?.(); });
    c.on('data', d => { c.seen = Date.now(); if (!d || typeof d !== 'object' || d.t === 'ping') return; this.on(d, c.peer); });
    c.on('close', () => this.drop(c.peer)); c.on('error', () => this.drop(c.peer));
  }
  drop(k) { const c = this.conns.get(k); if (!c) return; this.conns.delete(k); try { c.close(); } catch { } if (!this.closed) this.on({ t: 'left' }, k); }
  raw(c, d) { try { if (c.open) c.send(d); } catch { } }
  send(d, to) { d = JSON.parse(JSON.stringify(d)); for (const [k, c] of this.conns) if (!to || k === to) this.raw(c, d); }
  close() { this.closed = true; clearInterval(this.beat); for (const c of this.conns.values()) try { c.close(); } catch { } setTimeout(() => this.peer?.destroy(), 300); }
}
