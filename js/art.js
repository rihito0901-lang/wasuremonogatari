// ドット絵。小さな命令文から絵を描き、影とふちどりを自動でつける
export const PAL = {
  k: '#1a1423', w: '#fff8e8', r: '#e0483e', o: '#f08a3c', y: '#f8d048', g: '#58b858', d: '#2c7048', b: '#4878d8',
  c: '#68c8e8', n: '#283868', p: '#8858c8', m: '#f080a8', s: '#f8d0a0', t: '#c08850', u: '#704828', a: '#a0a0b0',
  q: '#585868', l: '#c8b8e8', i: '#38a098', h: '#e4e4f0', f: '#b02840', e: '#e8b888',
};
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
function hueShift([r, g, b]) { return [Math.round(g * .55 + b * .45), Math.round(b * .5 + r * .5), Math.round(r * .75 + g * .25)]; }

// 命令: e だ円 / r 四角 / l 線 / t 三角 / p 点 / m 左右コピー / x 消す四角 / !以降は影をつけない
export function paint(ops, size = 32, o = {}) {
  const W = size, H = o.h || size;
  const g = new Array(W * H).fill(null), flat = new Uint8Array(W * H);
  let noshade = 0;
  const set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) { g[y * W + x] = c; flat[y * W + x] = noshade; } };
  for (const raw of ops.split(';')) {
    const a = raw.trim().split(/\s+/); if (!a[0]) continue;
    const n = a.slice(1).map(Number);
    switch (a[0]) {
      case '!': noshade = 1; break;
      case '?': noshade = 0; break;
      case 'e': { const [cx, cy, rx, ry] = n; for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x - cx) / (rx + .3)) ** 2 + ((y - cy) / (ry + .3)) ** 2 <= 1) set(x, y, a[5]); break; }
      case 'r': for (let y = 0; y < n[3]; y++) for (let x = 0; x < n[2]; x++) set(n[0] + x, n[1] + y, a[5]); break;
      case 'x': for (let y = 0; y < n[3]; y++) for (let x = 0; x < n[2]; x++) set(n[0] + x, n[1] + y, null); break;
      case 'l': { const [x1, y1, x2, y2] = n, k = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1); for (let i = 0; i <= k; i++) set(x1 + (x2 - x1) * i / k, y1 + (y2 - y1) * i / k, a[5]); break; }
      case 't': { const [x1, y1, x2, y2, x3, y3] = n; const s = (ax, ay, bx, by, px, py) => (bx - ax) * (py - ay) - (by - ay) * (px - ax);
        for (let y = Math.min(y1, y2, y3); y <= Math.max(y1, y2, y3); y++) for (let x = Math.min(x1, x2, x3); x <= Math.max(x1, x2, x3); x++) { const A = s(x1, y1, x2, y2, x, y), B = s(x2, y2, x3, y3, x, y), C = s(x3, y3, x1, y1, x, y); if ((A >= 0 && B >= 0 && C >= 0) || (A <= 0 && B <= 0 && C <= 0)) set(x, y, a[7]); } break; }
      case 'p': for (const q of a.slice(2)) { const [x, y] = q.split(',').map(Number); set(x, y, a[1]); } break;
      case 'm': for (let y = 0; y < H; y++) for (let x = 0; x < W / 2; x++) { const v = g[y * W + x]; if (v) { g[y * W + W - 1 - x] = v; flat[y * W + W - 1 - x] = flat[y * W + x]; } } break;
    }
  }
  const px = new Uint8ClampedArray(W * H * 4);
  const at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? null : g[y * W + x];
  const dark = hex('#2a1840'), light = hex('#fffbe0');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = at(x, y), i = (y * W + x) * 4;
    if (c) {
      let v = hex((o.pal && o.pal[c]) || PAL[c]);
      if (o.shiny && c !== 'k' && c !== 'w') v = hueShift(v);
      if (!flat[y * W + x]) {
        const br = !at(x + 1, y) || !at(x, y + 1) || !at(x + 1, y + 1), br2 = !at(x + 2, y + 1) || !at(x + 1, y + 2);
        const tl = !at(x - 1, y) || !at(x, y - 1), tl2 = !at(x - 2, y - 1) || !at(x - 1, y - 2);
        if (br) v = mix(v, dark, .38); else if (br2 && (x + y) % 2 === 0) v = mix(v, dark, .22); else if (tl) v = mix(v, light, .35); else if (tl2 && (x + y) % 2) v = mix(v, light, .2);
      }
      if (o.tint) v = mix(v, hex(o.tint), .4);
      px.set([...v, 255], i);
    } else if (!o.noline && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) px.set([26, 20, 35, 255], i);
  }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  cv.getContext('2d').putImageData(new ImageData(px, W, H), 0, 0);
  return cv;
}

// 目: eye(x,y) は2x3の黒目に光を入れる
const eyes = (x1, x2, y) => `;!;r ${x1} ${y} 2 3 k;r ${x2} ${y} 2 3 k;p w ${x1},${y} ${x2},${y}`;
const sleepy = (x1, x2, y) => `;!;r ${x1} ${y} 3 1 k;r ${x2} ${y} 3 1 k`;
const wide = (x1, x2, y) => `;!;r ${x1} ${y} 4 4 w;r ${x2} ${y} 4 4 w;r ${x1 + 1} ${y + 1} 2 2 k;r ${x2 + 1} ${y + 1} 2 2 k`;
const smile = (x, y) => `;p k ${x},${y} ${x + 1},${y + 1} ${x + 2},${y + 1} ${x + 3},${y}`;
const mouth = (x, y) => `;r ${x} ${y} 3 2 f`;
const cheek = (x1, x2, y) => `;r ${x1} ${y} 2 1 m;r ${x2} ${y} 2 1 m`;
const legs = (x1, x2, y, c) => `r ${x1} ${y} 2 4 ${c};r ${x1 - 1} ${y + 3} 3 2 ${c};r ${x2} ${y} 2 4 ${c};r ${x2} ${y + 3} 3 2 ${c};`;

export const MON_ART = {
  katappo: 'r 9 3 11 17 r;e 14 22 6 5 r;e 21 23 7 5 r;r 9 3 11 4 w;r 9 9 11 2 w;r 9 13 11 2 w;e 25 23 3 4 y;p y 9,24 10,25 11,26' + eyes(12, 17, 16) + cheek(10, 19, 20) + smile(13, 20) + ';p o 22,15 23,14 24,15 23,16',
  nariyama: legs(10, 19, 24, 'k') + 'r 6 14 20 11 q;e 16 15 9 5 q;e 16 18 5 5 h;e 16 18 2 2 q;r 5 5 22 4 q;e 6 8 3 3 q;e 25 8 3 3 q;r 11 9 2 3 a;r 19 9 2 3 a;!;p y 1,3 2,5 0,6 30,3 29,5 31,6;p k 13,16 19,16 13,17 19,17 15,20 16,20 17,20',
  ameagari: 'l 16 27 16 31 t;t 2 10 29 10 16 28 b;t 9 10 22 10 16 28 c;e 15.5 10 13 3 c;e 15.5 10 10 1.5 h;e 21 6 4 2 o;t 24 6 27 3 27 9 o;!;p k 19,5;?;p b 16,2 15,3 16,3 17,3 16,4 9,5 9,6' + eyes(11, 18, 15) + smile(13, 20),
  mimi: 'r 5 6 22 21 t;e 8 7 4 4 t;e 23 7 4 4 t;x 10 12 12 10;!;r 9 11 14 1 s;r 9 12 1 11 s;r 22 12 1 11 s;r 9 22 14 1 s' + eyes(10, 20, 7) + ';r 14 9 4 1 k;?;r 8 27 4 3 t;r 20 27 4 3 t;p g 15,16 16,15',
  keshi: 'e 16 19 10 9 l;e 8 14 4 4 h;e 24 13 5 4 m;e 7 23 4 3 m;e 25 23 4 4 h;e 15 9 5 4 h;e 13 27 4 3 l;!;l 11 11 14 11 q;l 21 9 23 9 q;l 24 24 26 24 q' + wide(10, 18, 15) + mouth(14, 21),
  denchi: legs(11, 18, 25, 'q') + 'r 13 2 6 3 a;r 8 5 16 21 g;r 8 5 16 14 q;r 8 5 16 2 a;l 7 14 3 18 q;l 24 14 28 18 q;!;r 10 22 12 2 r' + sleepy(10, 18, 13) + ';p k 14,17 15,16 16,16 17,17;p c 22,11 22,12 23,12;p y 15,8 14,9 15,9 16,9 15,10',
  pino: legs(8, 21, 23, 'n') + 'r 3 7 26 17 i;r 5 9 22 5 w;t 8 24 23 24 21 19 n;r 9 20 14 4 n;e 10 17 3.5 3.5 h;e 21 17 3.5 3.5 h;!;r 9 16 3 3 k;r 20 16 3 3 k;p w 9,16 20,16;l 7 11 20 11 r;r 14 18 4 1 k;p y 29,3 30,4 29,5 27,4',
  nobi: 'e 8 24 6 4 y;e 14 21 6 4 y;e 20 24 6 4 y;e 25 20 4 4 y;e 24 14 4 4 y;e 19 11 4 4 y;e 13 9 7 6 y;!;l 5 24 11 24 u;l 11 21 17 21 u;l 17 24 23 24 u;l 23 20 27 20 u;l 22 14 26 14 u' + eyes(9, 15, 7) + ';l 11 12 13 12 k;p r 12,13 12,14 11,15 13,15',
  mugon: legs(11, 19, 23, 'q') + 'e 16 13 13 10 h;t 20 20 27 20 27 28 h;!;e 16 13 10 7 w' + wide(9, 18, 10) + ';p k 14,18 16,18 18,18',
  natsu: legs(9, 20, 26, 'e') + 'r 6 5 20 22 o;r 6 5 3 22 b;r 9 5 17 6 y;e 23 7 4 4 r;!;l 11 8 17 8 k;r 11 12 13 13 w;l 12 23 22 23 l' + eyes(13, 20, 14) + cheek(11, 22, 18) + ';p k 16,19 17,18 18,19',
  tokei: 'e 8 7 5 4 y;e 23 7 5 4 y;l 9 27 7 30 q;l 22 27 24 30 q;e 15.5 18 11 11 r;e 15.5 18 8 8 w;r 14 2 4 5 a;!;l 15 18 15 13 k;l 15 18 19 20 k' + sleepy(9, 18, 16) + ';p c 9,18 9,19 21,18 21,19 21,20;r 13 22 5 1 k;?;r 23 9 5 3 s;l 25 8 27 13 s',
  atode: 'r 3 9 4 18 u;r 25 9 4 18 u;t 7 11 7 25 16 18 c;t 24 11 24 25 15 18 c;!;t 8 20 8 24 13 21 y;t 23 14 23 24 17 20 y;l 3 12 6 12 t;l 25 12 28 12 t' + sleepy(18, 22, 15) + ';r 20 18 2 1 k;?;l 8 27 7 30 u;l 23 27 24 30 u;!;p h 27,4 28,4 28,5 27,6 28,6 24,2 25,2',
  nurucha: legs(10, 19, 25, 'i') + 'r 6 10 20 13 i;e 16 21 10 6 i;e 16 10 10 3 w;!;e 16 10 8 2 g;?;r 15 2 2 8 t;p g 14,3 18,4' + eyes(10, 19, 15) + cheek(8, 21, 19) + smile(14, 19) + ';!;l 7 24 24 24 h',
  otsuri: legs(12, 18, 25, 'u') + 'e 15.5 16 11 11 t;e 15.5 16 8 8 o;!;r 14 7 3 2 u;p u 12,24 14,24 16,24 18,24' + wide(9, 18, 12) + mouth(14, 19) + ';?;l 4 16 1 12 t;l 27 16 30 12 t',
  shiorin: 'e 16 10 9 8 m;r 7 10 19 5 m;t 8 15 11 15 6 29 r;t 13 15 16 15 15 31 m;t 19 15 22 15 25 29 r;e 16 3 2 2 y;!;l 9 6 13 4 w' + eyes(11, 19, 9) + smile(14, 12),
  yomisashi: 't 0 8 14 11 14 24 w;t 0 8 2 23 14 24 w;t 31 8 17 11 17 24 w;t 31 8 29 23 17 24 w;r 14 10 4 16 f;l 0 7 14 10 f;l 31 7 17 10 f;!;l 4 13 10 14 a;l 4 16 9 17 a;l 21 14 27 13 a;l 22 17 27 16 a;l 5 19 10 20 a' + wide(10, 18, 14) + ';?;t 13 26 16 31 18 26 r;t 12 8 14 11 10 11 f;t 19 8 17 11 21 11 f',
  ink: 'e 16 25 14 5 n;e 15 19 9 8 n;e 17 13 5 5 n;l 17 12 26 1 h;t 22 6 28 0 26 8 h;e 4 20 2 2 n;e 28 18 1.5 2 n' + wide(9, 17, 17) + ';!;r 13 23 5 2 p;p c 10,13 11,12',
  goji: 'r 4 5 24 4 k;r 14 2 4 26 k;r 6 13 20 3 k;t 13 16 5 28 9 28 k;t 18 16 27 28 23 28 k;r 22 9 3 9 k;p k 3,18 4,19 28,20 29,21;!;r 9 18 14 7 w;r 10 19 4 4 r;r 18 19 4 4 r;r 11 20 2 2 k;r 19 20 2 2 k;l 14 24 17 24 k',
  reizo: 'r 6 1 20 27 h;r 8 28 4 2 q;r 20 28 4 2 q;!;l 6 11 25 11 q;r 22 5 2 4 a;r 22 14 2 6 a;r 9 4 4 3 y;r 14 3 3 4 m' + sleepy(9, 17, 16) + cheek(8, 20, 18) + ';e 14 21 2 2 k;p c 2,9 3,8 1,14 2,13 29,9 28,8 30,14',
  ramen: legs(11, 19, 26, 's') + 't 5 12 26 12 23 28 r;t 5 12 8 28 23 28 r;e 15.5 12 11 3 w;!;e 15.5 12 9 1.8 y;?;e 11 5 4 3 h;e 17 3 4 3 h;e 21 7 3 3 h;!;p k 13,4 17,4 15,6;r 6 17 19 1 y;l 21 11 28 5 t;l 23 12 30 7 t' + eyes(11, 18, 19) + smile(13, 23),
  neochi: 'r 9 2 15 25 q;!;r 10 4 13 19 n;e 16 8 4 1 c;?;e 15.5 24 13 6 p;!;p l 6,23 11,26 17,22 23,26 26,22 14,28' + ';?;!;r 11 13 3 1 c;r 18 13 3 1 c;r 15 16 2 2 c;p w 26,5 27,5 28,5 27,6 26,7 27,7 28,7;r 14 24 4 1 a',
  kagefu: 'e 16 7 5 5 n;t 10 11 21 11 19 24 n;t 10 11 12 24 19 24 n;l 10 13 3 20 n;l 9 13 3 19 n;l 21 13 29 8 n;l 21 14 29 9 n;e 14 27 13 3 n;!;r 12 6 3 2 c;r 18 6 3 2 c;p w 12,6 18,6;l 14 10 18 10 c',
  nuime: 'e 7 6 4 4 t;e 24 6 4 4 t;e 15.5 11 9 8 t;e 15.5 23 7 6 t;e 6 21 3 4 t;e 25 21 3 4 t;e 10 29 3 2 t;e 21 29 3 2 t;!;e 15 14 4 3 s;e 15 24 4 3 m;p k 14,13 15,13 14,14 15,16;e 11 9 2 2 b;p k 11,9;l 18 7 22 11 k;l 22 7 18 11 k;p w 13,22 13,24 13,26 11,23 11,25 15,23 15,25;l 4 3 9 8 w',
  tsurika: 'r 13 0 6 12 a;!;p k 14,3 14,6 17,3 17,6;?;e 15.5 20 11 10 w;!;x 10 19 11 7;e 15.5 21 5.5 4.5 n' + ';r 9 14 3 3 k;r 19 14 3 3 k;p w 9,14 19,14;p c 9,18 8,20 22,18 23,20;p y 14,21 16,20 18,21',
  kippuru: 'e 5 11 5 4 o;e 26 11 5 4 o;x 3 7 3 4;x 26 7 3 4;l 7 14 9 18 o;l 24 14 22 18 o;r 6 15 20 11 s;l 8 26 5 30 o;l 12 26 11 30 o;l 19 26 20 30 o;l 23 26 26 30 o;!;x 6 20 2 2;x 24 20 2 2;l 9 23 22 23 f;l 9 24 17 24 a;r 10 11 1 4 o;r 20 11 1 4 o;r 9 9 3 3 w;r 19 9 3 3 w;p k 10,10 20,10;p k 14,19 15,20 16,20 17,19',
  mado: 'r 3 3 26 24 a;!;r 6 6 20 18 n;l 7 20 11 20 y;l 20 21 24 21 y;p w 8,8 22,9 11,18 24,16;e 15.5 14 6 6 l;e 12.5 13 1.5 2 k;e 18.5 13 1.5 2 k;r 13 18 6 1 k;l 22 6 16 12 c;l 23 6 17 12 c;?;r 8 27 3 3 q;r 21 27 3 3 q',
  amida: 'r 11 3 10 2 u;r 10 4 2 5 u;r 20 4 2 5 u;r 4 8 24 19 u;r 4 8 24 6 t;r 4 13 24 2 f;!;r 7 15 18 7 k;p w 7,15 9,15 11,15 13,15 15,15 17,15 19,15 21,15 23,15 8,21 10,21 12,21 14,21 16,21 18,21 20,21 22,21;p c 12,18 19,19;p y 15,17 22,17;p m 9,18' + ';r 9 9 3 3 y;r 20 9 3 3 y;p k 10,10 21,10;?;r 7 27 4 2 q;r 21 27 4 2 q',
  hesokuri: 'e 25 14 5 9 y;e 22 8 4 4 y;e 13 13 7 6 y;e 14 23 7 6 y;t 7 9 8 3 11 8 y;t 14 8 17 3 18 9 y;!;e 13 24 4 4 w;r 8 19 9 6 s;t 8 19 16 19 12 23 e;p r 12,22' + eyes(9, 15, 11) + ';p k 12,15 13,15;p w 20,5 27,8 5,5',
  hakushi: 't 4 2 24 3 26 29 w;t 4 2 6 30 26 29 w;t 20 3 27 9 20 9 h;!;p h 9,10 14,18 20,22;r 11 13 2 5 h;r 18 13 2 5 h;p a 11,17 12,17 18,17 19,17;l 13 22 17 22 h',
  minus: 'r 3 11 14 5 r;r 21 4 5 22 r;r 18 7 4 4 r;r 17 25 13 4 r;!;r 1 13 4 1 c;r 12 10 6 1 c;r 24 15 5 1 c;r 15 26 6 1 c;r 6 12 3 3 w;r 12 12 3 3 w;p k 7,13 13,13;r 22 11 3 2 y',
  wasurena: 'r 15 17 2 12 d;t 15 27 6 21 9 28 g;t 16 27 25 21 22 28 g;e 16 5 4 4 c;e 9 10 4 4 c;e 23 10 4 4 c;e 11 17 4 4 c;e 21 17 4 4 c;e 16 12 5 5 y' + eyes(13, 18, 10) + smile(14, 14),
  // ボス 48x48
  rusuban: 'r 6 22 36 20 q;r 3 38 42 6 q;r 10 26 13 9 n;e 10 12 5 5 q;e 37 12 5 5 q;r 8 8 32 6 q;r 14 14 3 8 a;r 31 14 3 8 a;t 14 7 18 0 20 7 y;t 20 7 24 0 28 7 y;t 28 7 33 0 34 7 y;r 14 5 20 3 y;e 32 31 5 5 r;!;p r 13,28 14,28 15,28 15,29 15,30 14,30 13,30 13,29 15,31 15,32 14,32 13,32 18,28 19,28 20,28 20,29 20,30 19,30 18,30 18,29 20,31 20,32 19,32 18,32;e 32 31 2 2 o;r 17 16 5 5 w;r 26 16 5 5 w;r 19 18 2 3 k;r 27 18 2 3 k;l 12 40 34 40 k;p g 38,26 38,30;l 2 14 0 26 k;l 0 26 4 38 k',
  bunko: 'r 5 36 38 8 b;r 8 28 34 8 r;r 4 20 36 8 g;!;r 5 38 36 4 w;r 8 30 32 4 w;r 5 22 33 4 w;?;t 2 3 23 9 23 22 w;t 2 3 5 19 23 22 w;t 45 3 24 9 24 22 w;t 45 3 42 19 24 22 w;l 1 2 23 8 f;l 46 2 24 8 f;!;r 10 9 8 7 k;r 29 9 8 7 k;r 13 11 3 3 y;r 32 11 3 3 y;p k 16,18 18,19 20,18 22,19 24,18 26,19 28,18 30,19;l 6 8 9 9 a;l 38 9 41 8 a;?;r 22 44 3 4 y',
  shasho: 'e 24 45 14 3 n;t 13 24 34 24 41 47 n;t 13 24 7 47 41 47 n;l 12 27 4 36 n;l 11 27 4 35 n;l 35 27 43 33 n;l 36 27 43 32 n;e 24 16 9 8 k;r 14 5 20 7 n;e 24 5 10 4 n;r 12 11 24 2 k;!;r 22 3 4 4 y;r 14 9 20 1 r;r 17 15 4 3 y;r 27 15 4 3 y;l 19 21 28 21 a;p y 23,28 23,32 23,36 23,40;r 13 25 5 2 y;r 30 25 5 2 y;?;r 1 35 5 6 a;!;r 2 37 3 3 y;?;e 44 31 2 2 w;l 44 30 46 20 a;r 43 14 5 7 o',
  nushi: 'e 24 27 18 18 n;e 13 12 6 8 n;e 35 12 6 8 n;t 7 38 1 47 14 44 n;t 41 38 47 47 34 44 n;e 24 34 11 9 p;!;e 16 23 4 5 w;e 32 23 4 5 w;r 16 23 3 4 k;r 31 23 3 4 k;p w 16,23 31,23;r 16 33 16 6 k;p w 17,33 20,33 23,33 26,33 29,33 18,38 21,38 24,38 27,38 30,38;r 20 35 8 2 f;p c 6,8 5,20 43,22 41,8 10,41 38,40;p y 24,4 23,5 24,5 25,5 24,6;l 11 9 12 14 l;l 36 9 35 14 l',
  memo: 't 6 5 41 3 43 41 y;t 6 5 4 43 43 41 y;r 18 0 12 7 h;!;l 11 14 24 13 k;l 11 18 18 18 k;e 15 24 5 4 w;e 32 23 5 4 w;r 14 23 3 3 k;r 31 22 3 3 k;l 12 33 34 32 r;l 12 33 15 30 r;l 34 32 31 35 r;l 27 13 36 16 r;l 36 13 27 17 r;p k 10,38 12,37 14,38 16,37 18,38 20,37;?;t 36 41 43 34 43 41 o',
  sodai: 'r 5 26 38 15 t;r 7 19 34 9 e;r 3 22 6 16 t;r 39 22 6 16 t;r 9 41 5 6 u;r 34 41 5 6 u;r 13 3 22 17 q;!;r 15 5 18 12 n;r 17 8 5 5 g;r 26 8 5 5 g;r 19 9 2 3 k;r 27 9 2 3 k;l 19 15 29 15 g;?;l 18 3 13 0 a;l 30 3 35 0 a;!;r 14 30 9 6 w;l 15 32 21 32 r;l 15 34 19 34 q;p k 28,31 30,33 32,31 34,33;?;r 0 16 4 8 b;r 44 16 4 8 r',
  tsumi: 'r 11 40 27 7 b;r 8 34 30 6 r;r 13 28 24 6 g;r 9 22 28 6 y;r 14 16 22 6 p;r 10 9 25 7 o;r 16 4 18 5 c;t 22 4 26 4 30 0 w;!;r 12 42 25 3 w;r 9 36 28 2 w;r 14 30 22 2 w;r 15 18 20 2 w;r 13 10 6 5 w;r 25 10 6 5 w;r 16 11 2 3 k;r 26 11 2 3 k;l 19 25 27 25 k;p k 19,24 27,26;?;e 5 26 4 2 y;e 42 25 4 2 y',
  oosouji: 'e 24 38 13 9 h;t 12 22 35 22 40 40 b;t 12 22 7 40 40 40 b;e 24 15 10 9 s;t 10 11 37 11 24 1 w;t 32 9 43 6 41 13 w;r 14 24 20 14 w;l 42 4 39 46 u;l 43 4 40 46 u;t 35 40 46 40 43 47 y;t 35 40 33 47 43 47 y;e 6 27 4 4 y;r 4 29 4 12 r;!;r 17 14 4 4 k;r 27 14 4 4 k;p r 18,15 28,15;l 16 12 21 13 k;l 31 12 27 13 k;r 20 20 9 2 f;l 18 30 29 30 b;p c 8,8 6,12 11,4 44,20;p w 7,9 10,6',
};
const BIG = new Set(['rusuban', 'bunko', 'shasho', 'nushi', 'memo', 'sodai', 'tsumi', 'oosouji']);
const cache = new Map();
const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
export const monSprite = (id, shiny) => memo(`m${id}${!!shiny}`, () => paint(MON_ART[id], BIG.has(id) ? 48 : 32, { shiny }));

// 人 16x20。d: 0下 1左 2右 3上 / f: 歩き
export function person(look, d = 0, f = 0) {
  const { hair = 'u', cloth = 'r', skin = 's', hat, pants = 'n', kind } = look;
  return memo(`p${hair}${cloth}${skin}${hat}${pants}${kind}${d}${f}`, () => {
    let s = '';
    const lx = f === 1 ? -1 : 0, rx = f === 2 ? -1 : 0;
    s += `r 5 ${16} 2 ${3 + lx} ${pants};r 9 16 2 ${3 + rx} ${pants};`;
    s += `r 4 11 8 6 ${cloth};`;
    if (d === 0 || d === 3) s += `r 3 ${11 + (f === 1 ? 1 : 0)} 1 4 ${cloth};r 12 ${11 + (f === 2 ? 1 : 0)} 1 4 ${cloth};p ${skin} 3,15 12,15;`;
    else s += `r ${7 + (f === 1 ? -1 : f === 2 ? 1 : 0)} 12 2 4 ${skin};`;
    s += `e 7.5 6 5 4.5 ${hair};`;
    if (d === 0) s += `r 4 6 8 5 ${skin};r 4 5 3 1 ${skin};r 9 5 2 1 ${skin};!;r 5 7 1 2 k;r 10 7 1 2 k;p m 4,9 11,9;?;`;
    if (d === 1) s += `r 3 6 6 5 ${skin};!;r 4 7 1 2 k;p m 4,9;?;`;
    if (d === 2) s += `r 7 6 6 5 ${skin};!;r 11 7 1 2 k;p m 11,9;?;`;
    const hc = look.hc || 'y';
    if (hat === 'band') s += `!;r 3 4 10 1 ${cloth};${d === 3 ? `r 7 5 2 4 ${cloth};` : ''}`;
    if (hat === 'wiz') s += `t 7 -1 2 4 13 4 ${cloth};r 1 4 14 1 ${cloth};!;p y 7,2;`;
    if (hat === 'hood') s += `r 3 1 10 4 ${cloth};r 2 3 2 7 ${cloth};r 12 3 2 7 ${cloth};${d === 3 ? `r 3 3 10 8 ${cloth};` : ''}`;
    if (hat === 'cap') s += `r 3 1 10 4 ${cloth};${d === 3 ? '' : `r ${d === 1 ? 0 : d === 2 ? 9 : 3} 4 ${d ? 7 : 10} 1 q;`}`;
    if (hat === 'helm') s += `r 3 1 10 4 a;r 2 3 2 6 a;r 12 3 2 6 a;r 7 0 2 3 r;`;
    if (hat === 'top') s += `r 4 -1 8 5 k;r 2 4 12 1 k;!;r 4 3 8 1 r;`;
    if (hat === 'glass') s += d === 0 ? '!;l 4 7 11 7 h;p c 5,7 5,8 10,7 10,8;p k 4,8 6,8 9,8 11,8;' : '';
    if (hat === 'crown') s += '!;r 4 2 8 2 y;p y 4,1 7,0 8,0 11,1;p r 7,2 8,2;';
    if (hat === 'conductor') s += `r 3 0 10 4 n;r 2 4 12 1 k;!;r 3 3 10 1 y;p y 7,1 8,1;`;
    if (hat === 'ghost') s += '!;p c 1,3 14,2 2,12 13,13;';
    if (hat === 'bun') s += `e 7.5 1 2.5 2 ${hair};`;
    if (hat === 'long') s += `r 2 5 2 8 ${hair};r 12 5 2 8 ${hair};`;
    return paint(s, 16, { h: 20, pal: { h: '#eceaf6' } });
  });
}
const HAIR = { suzu: 'm', gen: 'k', shino: 'a' };
export const heroLook = (job, JOBS, c) => ({ cloth: JOBS[job].c, hat: JOBS[job].hat, hair: Object.hasOwn(HAIR, c || '') ? HAIR[c] : 'u', skin: job === 'lost' ? 'l' : c === 'gen' ? 'e' : 's', pants: c === 'suzu' ? 'f' : 'n' });

export const OBJ_ART = {
  chest: 'r 2 6 12 9 t;r 2 6 12 3 u;!;r 7 8 2 3 y', chestO: 'r 2 8 12 7 t;!;r 3 6 10 3 k;?;r 2 2 12 4 u',
  sign: 'r 7 9 2 6 u;r 2 3 12 7 t;!;l 4 5 11 5 u;l 4 7 9 7 u', post: 'r 7 11 2 4 q;r 3 1 10 11 r;!;r 5 4 6 1 k;r 6 7 4 3 w',
  phone: 'r 2 0 12 15 g;!;r 4 2 8 8 c;r 6 4 3 5 k;l 4 12 11 12 w', vend: 'r 2 0 12 15 r;!;r 4 2 8 5 c;p y 5,4 8,4;p w 6,4 10,4;r 10 9 2 1 k;r 4 11 7 2 k',
  stairs: '!;r 1 1 14 14 k;r 3 3 10 2 q;r 3 6 10 2 a;r 3 9 10 2 h;r 3 12 10 2 w', gate: '!;r 2 1 12 14 k;r 4 3 8 12 n;p y 6,6 9,5 7,9 10,10',
  lamp: 'r 7 5 2 10 q;e 7.5 3 3 3 y', piano: 'r 1 2 14 9 k;r 2 11 2 4 k;r 12 11 2 4 k;!;r 2 8 12 2 w;p k 4,8 6,8 9,8 11,8', bell: 'r 7 10 2 5 q;e 7.5 6 4 4 y',
  train: 'r 0 1 16 14 r;!;r 0 8 16 2 w;r 2 3 5 4 c;r 9 3 5 4 c', bed: 'r 2 2 12 13 b;r 3 2 10 4 w', stone: 'e 7.5 9 6 5 a;!;r 5 7 5 1 q;r 5 9 5 1 q',
  boss: 'e 7.5 8 6 6 n;!;r 4 6 3 3 y;r 9 6 3 3 y;p k 5,7 10,7', cat: 'e 8 11 5 3 q;e 4 7 3 3 q;t 1 5 2 2 4 4 q;t 5 4 7 2 7 5 q;l 13 10 14 5 q;!;p y 3,7 5,7',
  flower: 'r 7 8 2 7 g;e 7.5 4 3 3 c;!;p y 7,4 8,4 7,5', switch: 'r 4 9 8 6 q;r 7 3 2 6 r',
};
export const objSprite = id => memo('o' + id, () => paint(OBJ_ART[id], 16));

// ---- タイル ----
export const THEMES = {
  town: { g: ['#78c060', '#68b054', '#90d070'], path: ['#e0c890', '#d0b478'], solid: 'tree', leaf: ['#2f8048', '#48a058', '#1f5c3c'], water: ['#4890d8', '#78b8f0'], roof: ['#d85848', '#b04038'], wall: ['#f0e0c0', '#d0b890'], sky: ['#78c0f0', '#c8ecf8'] },
  meadow: { g: ['#80c850', '#70b848', '#a0dc68'], path: ['#dcc888', '#c8b070'], solid: 'tree', leaf: ['#2f8840', '#50a850', '#20603a'], water: ['#4890d8', '#78b8f0'], sky: ['#80c8f8', '#d8f4ff'] },
  cave: { g: ['#585070', '#4e4664', '#665e80'], path: ['#706890', '#625a80'], solid: 'rock', leaf: ['#342c50', '#5c5080', '#221c38'], water: ['#285088', '#4080b8'], sky: ['#1c1830', '#443c68'] },
  desert: { g: ['#ecd088', '#e0c278', '#f8e0a0'], path: ['#c8a868', '#b89858'], solid: 'rock', leaf: ['#b07848', '#d8a060', '#805030'], water: ['#38a8c0', '#70d0e0'], roof: ['#4878b8', '#38609a'], wall: ['#f8e8c8', '#d8c098'], sky: ['#f8b878', '#fce8b0'] },
  library: { g: ['#a87850', '#9c6e48', '#b4845c'], path: ['#a83848', '#983040'], solid: 'shelf', leaf: ['#603820', '#885030', '#402414'], water: ['#283048', '#404868'], sky: ['#382030', '#785040'] },
  night: { g: ['#2c5068', '#28485e', '#386078'], path: ['#58708c', '#4c6480'], solid: 'tree', leaf: ['#1c3050', '#2c4870', '#121e38'], water: ['#1c3468', '#4070b0'], roof: ['#584890', '#443874'], wall: ['#a098c0', '#807aa4'], sky: ['#101838', '#384078'] },
  train: { g: ['#8a6a5a', '#80624f', '#947462'], path: ['#6e5046', '#64483e'], solid: 'seat', leaf: ['#386858', '#4c8870', '#24483c'], water: ['#101020', '#282848'], sky: ['#0c1028', '#2c2c58'] },
  blank: { g: ['#f0eef4', '#ebe8f0', '#f8f6fc'], path: ['#dcd8e4', '#d4cfdf'], solid: 'rock', leaf: ['#c4bed0', '#e0dce8', '#a8a0b8'], water: ['#c8d8e8', '#e0ecf8'], sky: ['#d8d4e4', '#ffffff'] },
};
function rngOf(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
export function tile(theme, ch, v = 0, below = '', fr = 0) {
  const T = THEMES[theme];
  return memo(`t${theme}${ch}${v}${below}${fr}`, () => {
    const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d');
    const R = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
    const rnd = rngOf(v * 977 + ch.charCodeAt(0) * 31 + 7);
    const ground = (p = T.g) => { R(0, 0, 16, 16, p[0]); for (let i = 0; i < 9; i++) R(rnd() * 16 | 0, rnd() * 16 | 0, rnd() > .5 ? 2 : 1, 1, p[1 + (rnd() * (p.length - 1) | 0)]); };
    const plank = () => { R(0, 0, 16, 16, T.g[0]); for (let y = 0; y < 16; y += 4) { R(0, y + 3, 16, 1, T.g[1]); R((v * 5 + y * 3) % 16, y, 1, 3, T.g[1]); } };
    const base = () => theme === 'library' || theme === 'train' ? plank() : ground();
    if (ch === '.') base();
    else if (ch === ',') { base(); if (theme === 'cave' || theme === 'train' || theme === 'library') { R(4, 6, 3, 2, T.g[2]); R(10, 11, 2, 1, T.g[1]); } else { const cs = theme === 'desert' ? ['#c89850'] : theme === 'night' ? ['#90a8f0', '#c890e0'] : theme === 'blank' ? ['#d8d0e4'] : ['#f8f0f0', '#f8a0b8', '#f8e060']; for (const [a, b] of [[3, 4], [10, 7], [5, 12]]) { const q = cs[(v + a) % cs.length]; R(a - 1, b, 3, 1, q); R(a, b - 1, 1, 3, q); R(a, b, 1, 1, '#f8c830'); } } }
    else if (ch === '=' || ch === ':') { if (ch === ':') { R(0, 0, 16, 16, '#a87848'); for (let i = 0; i < 16; i += 4) R(i, 0, 1, 16, '#785030'); R(0, 0, 16, 1, '#604020'); R(0, 15, 16, 1, '#604020'); } else ground(T.path); }
    else if (ch === '_') { R(0, 0, 16, 16, '#d8c8b0'); R(0, 0, 8, 8, '#cdbca2'); R(8, 8, 8, 8, '#cdbca2'); }
    else if (ch === '"') { ground(T.path); for (let i = 1; i < 16; i += 5) R(i, 2, 3, 12, '#805838'); R(0, 4, 16, 2, '#a8a8b8'); R(0, 10, 16, 2, '#a8a8b8'); R(0, 6, 16, 1, '#585868'); R(0, 12, 16, 1, '#585868'); }
    else if (ch === '~') { R(0, 0, 16, 16, T.water[0]); for (let i = 0; i < 4; i++) { const a = (i * 7 + v * 3 + fr * 2) % 16; R(a, i * 4 + 1, 4, 1, T.water[1]); } }
    else if (ch === 'H') { R(0, 0, 16, 16, T.roof[0]); for (let y = 3; y < 16; y += 4) { R(0, y, 16, 1, T.roof[1]); for (let i = (y % 8 === 3 ? 0 : 4); i < 16; i += 8) R(i, y - 3, 1, 3, T.roof[1]); } if (below !== 'H') R(0, 14, 16, 2, T.roof[1]); }
    else if (ch === 'h' || ch === 'w') { R(0, 0, 16, 16, T.wall[0]); R(0, 14, 16, 2, T.wall[1]); R(0, 0, 16, 2, T.wall[1]); if (ch === 'w') { R(3, 4, 10, 8, '#684830'); R(4, 5, 8, 6, theme === 'night' ? '#f8e080' : '#90d0f0'); R(7, 5, 1, 6, '#684830'); } }
    else if (ch === '|') { base(); R(0, 6, 16, 2, '#a87848'); R(0, 10, 16, 2, '#a87848'); R(3, 3, 3, 11, '#c09058'); R(11, 3, 3, 11, '#c09058'); }
    else { // # %
      const L = T.leaf;
      if (T.solid === 'tree') { base(); R(6, 11, 4, 5, '#604028'); const blob = (cx, cy, r, col) => { for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy <= r * r + 1) R(cx + xx, cy + yy, 1, 1, col); }; blob(8, 7, 7, L[2]); blob(8, 6, 6, L[0]); blob(6, 4, 3, L[1]); R(10, 8, 2, 1, L[1]); R(4, 9, 2, 1, L[2]); R(11, 5, 1, 1, L[1]); }
      else if (T.solid === 'shelf') { R(0, 0, 16, 16, L[2]); R(0, 0, 16, 2, L[1]); const cs = ['#c84848', '#4878b8', '#50a060', '#d8b048', '#8858a8', '#d8d0c0']; for (const y of [3, 10]) { for (let i = 1; i < 15; i += 2) { const h = 3 + (rnd() * 3 | 0); R(i, y + 5 - h, 2, h, cs[rnd() * 6 | 0]); R(i + 1, y + 5 - h, 1, h, 'rgba(0,0,0,.25)'); } R(0, y + 5, 16, 1, L[1]); } }
      else if (T.solid === 'seat') { if (below === '#' || below === '') { R(0, 0, 16, 16, L[0]); R(0, 0, 16, 2, L[1]); R(0, 8, 16, 1, L[2]); R(7, 2, 1, 14, L[2]); } else { R(0, 0, 16, 16, L[0]); R(0, 0, 16, 3, L[1]); R(0, 11, 16, 5, L[2]); R(2, 5, 12, 4, '#141838'); R(3, 6, 2, 1, '#f8e080'); } }
      else { R(0, 0, 16, 16, L[0]); for (let i = 0; i < 6; i++) R(rnd() * 14 | 0, rnd() * 14 | 0, 3, 1, L[1]); R(0, 0, 16, 1, L[1]); if (below !== '#' && below !== '%') { R(0, 7, 16, 9, L[2]); for (let i = 1; i < 16; i += 4) R(i, 8 + (i * 3 + v) % 4, 1, 5, L[0]); R(0, 7, 16, 1, L[1]); } }
    }
    return c;
  });
}

export function battleBg(theme, W, H) {
  return memo(`bg${theme}${W}x${H}`, () => {
    const T = THEMES[theme], c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const a = hex(T.sky[0]), b = hex(T.sky[1]), hz = Math.floor(H * .55), rnd = rngOf(77);
    const bands = 7;
    for (let y = 0; y < hz; y++) for (let i = 0; i < W; i += 2) { const t = y / hz * bands, k = Math.floor(t) + ((t % 1) > (((i / 2 + y) % 2) ? .72 : .4) ? 1 : 0); x.fillStyle = `rgb(${mix(a, b, Math.min(1, k / bands))})`; x.fillRect(i, y, 2, 1); }
    const hill = (base, amp, f, col) => { x.fillStyle = col; for (let i = 0; i < W; i++) { const h = base + Math.round(Math.sin(i * f) * amp + Math.sin(i * f * 2.7 + 1) * amp * .4); x.fillRect(i, hz - h, 1, h); } };
    if (theme === 'library') for (let i = 0; i < W; i += 16) for (let y = hz - 48; y < hz; y += 16) x.drawImage(tile('library', '#', (i + y) % 7 + 7 & 7), i, y);
    else if (theme === 'train') { for (let i = 4; i < W; i += 44) { x.fillStyle = '#6a5046'; x.fillRect(i - 3, hz - 42, 40, 34); x.fillStyle = '#101838'; x.fillRect(i, hz - 39, 34, 28); x.fillStyle = '#f8e080'; for (let k = 0; k < 4; k++) x.fillRect(i + 3 + (rnd() * 28 | 0), hz - 34 + (rnd() * 20 | 0), 2, 1); } x.fillStyle = T.leaf[0]; x.fillRect(0, hz - 8, W, 8); }
    else { if (theme === 'night' || theme === 'blank') { x.fillStyle = theme === 'night' ? '#fff8d0' : '#c8c0d8'; for (let i = 0; i < 30; i++) x.fillRect(rnd() * W | 0, rnd() * hz * .7 | 0, 1, 1); if (theme === 'night') { x.beginPath(); x.arc(W * .8, hz * .3, 9, 0, 7); x.fill(); } } hill(18, 7, .04, T.leaf[1]); hill(9, 5, .07, T.leaf[0]); }
    for (let y = hz; y < H; y += 16) for (let i = 0; i < W; i += 16) x.drawImage(tile(theme, '.', (i * 7 + y) % 5), i, y);
    x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, hz, W, 1);
    return c;
  });
}
