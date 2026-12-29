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
  // 草原
  poyon: 'e 15.5 21 12 9 c;r 4 21 24 7 c;e 15.5 27 12 3 c;l 15 13 16 8 d;e 12 7 4 2 g;e 20 6 4 2 g;!;e 9 17 2 1.5 w;p w 12,14 24,22' + eyes(10, 19, 19) + cheek(7, 22, 23) + smile(14, 23),
  piyo: 'r 12 27 2 3 o;r 18 27 2 3 o;e 15.5 18 10 10 y;e 5 18 3 5 o;e 26 18 3 5 o;t 13 9 15 3 17 9 o;t 16 9 20 4 19 10 o;!;e 15.5 23 6 4 w;t 13 18 18 18 15.5 22 o' + eyes(9, 20, 14) + cheek(7, 22, 19),
  chuta: 'l 24 26 30 20 m;l 30 20 28 15 m;e 7 8 5 5 a;e 22 8 5 5 a;!;e 7 8 3 3 m;e 22 8 3 3 m;?;e 14.5 20 10 9 a;e 9 29 3 1.6 m;e 20 29 3 1.6 m;!;e 14.5 24 6 4 h;e 14.5 18 1.5 1 m;l 3 18 8 19 q;l 21 19 26 18 q;r 13 21 2 2 w;r 15 21 2 2 w' + eyes(9, 18, 14),
  kinoko: 'r 10 17 12 11 s;e 15.5 28 7 2.5 s;e 15.5 12 13 9 r;r 3 12 25 5 r;!;e 9 9 3 2.5 w;e 20 6 3.5 2.5 w;e 24 14 2 2 w;e 14 14 2 1.5 w' + eyes(11, 18, 20) + cheek(10, 20, 24) + smile(14, 24),
  buzz: 'e 9 8 5 7 h;e 22 8 5 7 h;e 15.5 18 10 8 y;t 13 25 18 25 15.5 31 q;!;r 7 20 18 2 k;r 9 24 13 1 k;?;l 12 10 9 4 k;l 19 10 22 4 k;!;p r 9,3 22,3' + eyes(10, 19, 14) + ';t 13 18 18 18 15.5 20 o',
  tsuno: 'e 9 8 3 8 w;e 22 8 3 8 w;!;e 9 8 1 5 m;e 22 8 1 5 m;?;t 13 13 18 13 15.5 2 y;e 15.5 21 10 9 w;e 9 29 4 2 w;e 22 29 4 2 w;e 27 25 3 3 w' + eyes(10, 19, 17) + ';p m 15,21 16,21 15,22' + cheek(7, 22, 21) + ';p k 14,23 17,23',
  denden: 'e 19 16 10 10 o;!;e 19 16 7 7 t;e 19 16 5 5 o;e 20 17 3 3 t;e 20 17 1 1 o;?;e 15 28 13 3 i;e 6 22 4 6 i;l 4 17 2 11 i;l 8 17 9 11 i;e 2 10 1.6 1.6 w;e 9.5 10 1.6 1.6 w;!;p k 2,10 9,10;p k 4,23 5,24 6,24 7,23;p m 3,22 8,22',
  // 洞くつ
  koumori: 't 0 7 12 13 11 23 n;t 0 7 3 20 11 23 n;t 31 7 19 13 20 23 n;t 31 7 28 20 20 23 n;t 9 4 9 12 15 10 p;t 22 4 22 12 16 10 p;e 15.5 16 7 8 p;!;l 2 9 9 17 b;l 29 9 22 17 b;t 12 20 14 20 13 23 w;t 17 20 19 20 18 23 w' + wide(10, 17, 13),
  kumo: 'l 9 18 1 11 k;l 1 11 0 18 k;l 9 20 1 19 k;l 1 19 1 26 k;l 10 22 4 26 k;l 4 26 4 31 k;l 22 18 30 11 k;l 30 11 31 18 k;l 22 20 30 19 k;l 30 19 30 26 k;l 21 22 27 26 k;l 27 26 27 31 k;e 15.5 13 8 7 p;e 15.5 22 7 6 q;!;p y 13,9 17,9 12,11 15,11 18,11 13,13 17,13;r 11 19 3 3 r;r 17 19 3 3 r;p k 12,20 18,20;p k 14,20 16,20;t 12 25 14 25 13 28 w;t 17 25 19 25 18 28 w',
  goro: 'e 4 20 3 4 q;e 27 20 3 4 q;e 15.5 18 11 11 a;t 6 12 12 5 14 12 a;t 17 9 23 6 25 14 a;!;l 9 24 13 27 q;l 22 11 25 15 q;l 7 16 9 18 q;e 11 9 3 1 g;p g 9,10 14,10;r 9 14 5 2 q;r 18 14 5 2 q;r 10 16 3 3 y;r 18 16 3 3 y;p k 11,17 19,17;r 13 23 6 1 k',
  // 砂漠
  sasori: 'l 16 18 24 12 r;l 24 12 25 5 r;l 17 18 25 12 r;l 25 12 26 5 r;l 25 5 20 3 r;t 20 1 21 6 16 5 y;e 15 21 9 6 r;e 4 14 4 4 o;e 13 12 3 3 o;!;x 2 11 2 3;x 11 10 2 2;?;l 5 17 8 20 r;l 9 25 6 30 f;l 13 26 12 31 f;l 18 26 19 31 f;l 22 25 25 30 f;!;l 14 17 13 24 f;l 18 18 18 25 f;l 22 19 22 24 f' + eyes(7, 11, 19),
  toge: 'e 15.5 18 7 12 g;r 9 18 14 10 g;e 4 14 2.5 5 g;r 3 17 7 4 g;e 27 11 2.5 5 g;r 21 14 7 4 g;e 15.5 6 4 2.5 m;e 15.5 5 1.5 1.5 y;!;p h 11,10 19,10 10,24 20,25 15,27 4,11 27,8 9,14 22,20 13,30;l 13 9 13 11 d;l 18 9 18 11 d' + eyes(11, 18, 16) + ';r 14 21 4 3 f;r 14 21 4 1 k',
  hebi: 'e 15.5 26 12 4 t;e 16 21 9 4 t;e 13 16 5 4 t;l 25 25 30 20 t;e 12 9 7 6 t;!;l 6 26 25 27 o;l 9 22 23 22 o;p u 9,25 14,25 19,25 24,25 12,20 17,20;e 12 13 4 1.5 s;p r 11,15 11,16 11,17 10,18 12,18' + wide(6, 13, 6) + ';r 6 5 4 1 u;r 13 5 4 1 u',
  hineko: 'l 24 24 29 17 r;l 25 24 30 17 r;e 28 13 3 4 o;e 28 11 1.5 2.5 y;e 16 23 9 7 r;r 9 26 3 5 r;r 20 26 3 5 r;t 3 11 5 2 11 7 r;t 21 11 19 2 13 7 r;e 12 13 9 7 r;!;p y 6,5 18,5;e 12 16 4 2.5 s;p m 12,15;t 10 8 14 8 12 4 y;l 1 14 5 15 h;l 19 15 23 14 h' + eyes(7, 15, 11) + ';p k 10,17 11,18 12,17 13,18 14,17',
  condor: 't 0 4 13 12 12 22 u;t 0 4 2 18 12 22 u;t 31 4 18 12 19 22 u;t 31 4 29 18 19 22 u;e 15.5 19 7 8 u;t 11 25 20 25 15.5 31 t;r 12 27 2 4 y;r 18 27 2 4 y;e 15.5 14 5 2.5 w;e 15.5 9 5 5 e;!;l 2 8 8 13 t;l 29 8 23 13 t;t 13 10 18 10 15.5 15 y;r 11 7 3 1 k;r 17 7 3 1 k;p k 12,8 13,8 18,8 17,8',
  iwagame: 'e 5 27 3 3 g;e 24 28 3 3 g;e 27 19 4.5 4 g;e 14 19 12 8 t;r 2 19 25 5 t;!;l 8 13 11 18 u;l 11 18 7 24 u;l 11 18 18 18 u;l 18 18 21 13 u;l 18 18 22 24 u;l 2 22 26 22 u;e 14 11 3 1.5 g;r 27 17 2 3 k;p w 27,17;p k 28,22 29,22 30,21',
  // 塔
  goosto: 'e 15.5 13 10 10 w;r 5 13 21 11 w;t 5 24 11 24 7 30 w;t 11 24 19 24 15 30 w;t 19 24 26 24 24 30 w;e 3 17 3 2 w;e 28 17 3 2 w;!;e 11 13 2 3 k;e 20 13 2 3 k;p w 11,12 20,12;e 15.5 20 3 3 f;r 14 21 4 3 m' + cheek(6, 23, 17),
  mimikku: 'r 4 17 24 12 t;e 15.5 9 12 7 t;r 4 9 24 4 t;!;r 4 13 24 5 k;r 4 11 24 2 y;r 4 18 24 2 y;t 5 13 9 13 7 17 w;t 11 13 15 13 13 17 w;t 17 13 21 13 19 17 w;t 23 13 27 13 25 17 w;t 8 18 12 18 10 15 w;t 20 18 24 18 22 15 w;e 16 21 4 5 m;l 16 18 16 24 f;?;!;e 10 7 2.5 2.5 y;e 21 7 2.5 2.5 y;r 10 6 1 3 k;r 21 6 1 3 k;r 4 25 24 1 u',
  gargo: 't 0 4 10 12 10 22 q;t 0 4 2 17 10 22 q;t 31 4 21 12 21 22 q;t 31 4 29 17 21 22 q;t 8 9 8 1 13 7 h;t 23 9 23 1 18 7 h;e 15.5 21 7 8 a;e 15.5 12 7 6 a;r 8 27 5 4 a;r 18 27 5 4 a;!;r 10 10 4 2 k;r 17 10 4 2 k;p r 12,11 18,11;l 12 16 19 16 k;p w 13,17 18,17;l 12 22 19 22 q;l 13 25 18 25 q',
  hitodama: 'e 15.5 20 10 9 b;t 6 17 14 14 6 4 b;t 11 14 22 14 17 0 b;t 18 14 25 18 26 6 b;!;e 15.5 22 7 6 c;t 11 18 20 18 16 9 c;e 15.5 24 4 3 w' + eyes(10, 19, 19) + ';e 15.5 25 1.5 1.5 k;p c 3,12 28,14 2,24',
  // 森
  ookami: 't 22 22 31 13 28 26 q;e 16 23 10 6 q;r 8 25 3 6 q;r 13 26 3 5 q;r 22 25 3 6 q;t 3 12 4 1 10 7 q;t 20 12 19 1 13 7 q;e 11.5 12 8.5 7 q;!;e 11.5 16 5 3.5 h;r 10 13 4 2 k;t 7 18 9 18 8 21 w;t 14 18 16 18 15 21 w;l 8 18 15 18 k;r 5 9 4 2 y;r 14 9 4 2 y;p k 7,10 15,10;p m 5,5 18,5;e 12 23 3 3 h',
  fukuro: 't 5 9 5 1 12 6 u;t 26 9 26 1 19 6 u;e 15.5 17 11 12 u;e 4 19 3 7 t;e 27 19 3 7 t;r 10 28 4 2 y;r 17 28 4 2 y;!;e 10.5 11 4.5 4.5 s;e 20.5 11 4.5 4.5 s;e 10.5 11 2.5 2.5 y;e 20.5 11 2.5 2.5 y;r 10 10 2 3 k;r 20 10 2 3 k;t 14 13 17 13 15.5 17 o;e 15.5 23 6 4 s;p t 12,21 15,21 18,21 13,24 17,24 15,26',
  treant: 'r 9 11 14 16 u;t 9 26 3 31 13 28 u;t 22 26 29 31 18 28 u;l 9 17 2 13 u;l 9 18 2 14 u;l 22 17 29 12 u;l 22 18 29 13 u;e 8 8 7 5 d;e 23 8 7 5 d;e 15.5 5 8 5 g;e 2 12 2.5 2 g;e 29 11 2.5 2 g;!;p r 7,7 21,5 26,9 13,4;t 11 15 14 17 11 19 k;t 20 15 17 17 20 19 k;p y 12,17 19,17;e 15.5 23 3 2 k;l 11 26 12 21 t',
  yousei: 'e 7 11 6 7 c;e 24 11 6 7 c;e 8 21 4 5 l;e 23 21 4 5 l;t 10 28 21 28 15.5 15 g;l 13 28 13 31 s;l 18 28 18 31 s;e 15.5 9 6 6 y;!;r 11 9 9 6 s;r 11 8 3 1 s;r 12 10 2 3 k;r 17 10 2 3 k;p w 12,10 17,10;p m 11,13 19,13;p k 15,13 16,13;p w 5,8 26,8 8,19;r 14 3 4 1 m;p m 13,2 18,2;p y 27,26 28,25 29,26 28,27',
  kuma: 'e 7 6 4 4 u;e 24 6 4 4 u;e 15.5 21 12 10 u;e 15.5 11 10 8 u;e 3 20 3.5 5 u;e 28 20 3.5 5 u;!;e 7 6 2 2 t;e 24 6 2 2 t;e 15.5 14 4.5 3.5 s;r 14 12 4 2 k;l 14 16 17 16 k;t 11 21 20 21 15.5 26 w;p h 1,24 3,25 5,24 26,24 28,25 30,24;l 18 5 22 10 f' + eyes(9, 20, 9),
  // 魔王城
  gaikotsu: 'r 13 20 6 7 h;l 13 27 10 31 h;l 18 27 21 31 h;l 10 19 4 24 h;l 21 19 27 15 h;l 28 18 28 2 a;l 27 17 27 3 h;r 25 16 6 2 y;e 15.5 10 9 8 h;r 10 15 11 4 h;!;e 11 10 2.5 3 k;e 20 10 2.5 3 k;p r 11,10 20,10;p k 15,14 16,14;l 12 17 12 18 k;l 14 17 14 18 k;l 17 17 17 18 k;l 19 17 19 18 k;l 12 22 19 22 k;l 12 24 19 24 k',
  yoroi: 'e 15.5 20 9 8 b;r 9 26 5 5 b;r 17 26 5 5 b;e 5 17 4 4 b;e 26 17 4 4 b;e 15.5 9 7 7 a;r 9 9 14 5 a;t 14 3 17 3 21 0 r;t 12 3 17 3 23 6 r;l 27 19 27 1 h;l 28 19 28 2 a;r 25 18 6 2 y;e 5 22 4 5 a;!;r 10 9 12 3 k;p r 12,10 13,10 18,10 19,10;l 15 12 15 15 q;r 14 18 4 4 y;e 5 22 2 3 r',
  kodora: 't 1 6 10 14 9 21 f;t 30 6 21 14 22 21 f;l 22 26 29 23 r;t 27 20 31 24 27 27 y;e 15.5 22 8 8 r;e 9 29 4 2 r;e 22 29 4 2 r;t 7 8 5 1 12 6 y;t 24 8 26 1 19 6 y;e 15.5 11 9 7 r;!;e 15.5 24 5 5 s;l 11 23 20 23 e;l 11 26 20 26 e;p f 13,14 18,14;t 12 17 14 17 13 19 w;t 17 17 19 17 18 19 w' + eyes(9, 20, 9) + cheek(7, 22, 13),
  akuma: 't 0 9 9 14 9 21 k;t 31 9 22 14 22 21 k;l 22 26 28 27 p;l 28 27 29 22 p;t 26 23 31 23 28 19 p;e 15.5 23 6 6 p;r 11 27 3 4 p;r 18 27 3 4 p;t 7 9 4 0 12 6 y;t 24 9 27 0 19 6 y;e 15.5 12 9 8 p;t 5 11 1 8 6 16 p;t 26 11 30 8 25 16 p;!;t 8 9 13 12 8 13 y;t 23 9 18 12 23 13 y;p k 11,12 20,12;l 11 17 20 17 k;t 12 17 14 17 13 19 w;t 17 17 19 17 18 19 w;l 2 25 2 31 q;l 0 25 4 25 q;p q 0,23 2,23 4,23 0,24 2,24 4,24',
  // めずらしい
  pikari: 'l 22 23 29 27 y;l 22 22 30 25 y;e 15 20 9 6 y;e 8 12 7 6 y;l 9 25 7 30 y;l 14 26 13 30 y;l 20 25 22 30 y;t 11 13 15 8 17 14 o;t 15 15 19 10 21 16 o;t 20 17 24 13 24 20 o;!;e 6 9 2 1 w;e 14 18 3 1.2 w;p w 25,8 26,7 27,8 26,9 2,22 30,14' + eyes(4, 10, 11) + smile(6, 15),
  yuniko: 'e 25 20 4 7 p;e 25 24 3 5 m;e 17 21 9 6 w;r 10 24 3 7 w;r 15 25 3 6 w;r 21 24 3 7 w;t 7 6 13 6 16 20 w;e 9 10 7 5.5 w;t 9 4 12 5 8 -4 y;e 15 9 2.5 6 p;e 16 14 2 4 m;t 12 6 14 1 16 7 w;!;r 10 30 3 1 y;r 21 30 3 1 y;r 7 8 2 3 k;p w 7,8;p m 5,12 6,12;p k 3,11',
  griffon: 't 13 10 24 1 27 14 o;t 17 12 31 4 26 18 o;l 24 24 30 18 t;e 30 16 2 2 u;e 18 21 9 6 t;r 11 24 3 7 y;r 21 25 3 6 t;r 25 24 3 6 t;e 11 17 6 6 w;e 9 10 7 6 w;t 1 10 5 9 4 15 y;t 9 5 15 1 13 8 w;!;t 1 11 5 10 3 15 y;r 6 8 4 1 u;r 7 9 2 2 k;p w 7,9;l 18 6 24 9 y;l 20 11 27 12 y;p y 10,31 12,31 14,31',
  hoshinoko: 't 15.5 1 9 13 22 13 y;t 0 12 15 10 11 21 y;t 31 12 16 10 20 21 y;t 5 30 9 15 18 23 y;t 26 30 22 15 13 23 y;e 15.5 16 8 7 y;!;p w 15,5 14,7 4,13 27,13;p c 3,3 28,4 1,24 30,22' + eyes(10, 19, 14) + cheek(8, 21, 18) + smile(14, 18),
  // ボス 48x48
  gamadanna: 'e 24 32 21 14 g;e 9 41 8 5 g;e 39 41 8 5 g;e 14 14 8 8 g;e 34 14 8 8 g;e 24 24 18 11 g;t 18 8 20 0 23 6 y;t 21 7 24 -1 27 7 y;t 25 6 28 0 30 8 y;r 18 6 12 3 y;!;e 14 14 5 5 y;e 34 14 5 5 y;r 10 13 9 3 k;r 30 13 9 3 k;l 8 27 40 27 d;l 8 28 40 28 k;e 24 38 13 7 s;p d 6,22 9,34 41,24 38,34 43,30 5,30;e 24 31 3 2 r;l 24 32 24 36 r;p r 24,8 24,7;l 17 38 31 38 e;l 18 41 30 41 e',
  goldom: 'r 13 14 22 22 t;e 7 20 6 6 t;e 41 20 6 6 t;r 2 22 9 15 t;r 37 22 9 15 t;r 1 34 11 8 u;r 36 34 11 8 u;r 13 35 9 11 t;r 26 35 9 11 t;r 11 43 12 4 u;r 25 43 12 4 u;r 16 2 16 13 t;!;r 18 7 12 3 k;r 20 7 3 3 y;r 26 7 3 3 y;l 16 12 31 12 u;e 24 24 5 5 u;e 24 24 3 3 c;p w 23,23;l 14 18 20 21 u;l 30 19 34 16 u;l 28 30 34 33 u;l 15 31 19 34 u;p g 14,14 15,14 16,15 33,14 34,15 3,22 4,22 5,23 40,20 41,20;l 5 26 7 31 u;l 41 27 43 32 u',
  valdo: 't 12 18 36 18 44 47 f;t 12 18 4 47 44 47 f;r 15 20 18 18 q;r 15 37 7 10 q;r 26 37 7 10 q;e 11 21 6 5 q;e 37 21 6 5 q;t 6 19 3 11 13 18 a;t 42 19 45 11 35 18 a;r 7 25 6 11 q;r 35 25 6 11 q;e 24 11 8 9 q;r 16 11 16 7 q;t 16 9 9 0 19 4 a;t 31 9 38 0 28 4 a;l 41 44 41 6 p;l 42 44 42 5 l;l 43 44 43 7 p;r 38 33 9 2 y;!;r 18 11 12 3 k;p r 20,12 21,12 26,12 27,12;l 24 5 24 10 y;l 19 22 28 22 y;t 20 25 27 25 24 32 p;r 14 36 20 2 y;l 20 16 20 19 k;l 24 16 24 19 k;l 28 16 28 19 k',
  maou: 't 24 14 2 47 46 47 n;t 12 18 0 8 4 34 k;t 36 18 48 8 44 34 k;e 24 28 12 12 n;e 11 22 6 5 p;e 37 22 6 5 p;t 6 21 2 12 13 18 y;t 42 21 46 12 35 18 y;t 15 9 5 -2 20 4 y;t 33 9 43 -2 28 4 y;t 5 0 2 4 12 6 y;t 43 0 46 4 36 6 y;e 24 11 9 9 l;t 17 14 31 14 24 24 h;!;t 17 9 22 12 17 13 r;t 31 9 26 12 31 13 r;p y 20,11 28,11;l 20 16 28 16 k;t 21 16 23 16 22 18 w;t 26 16 28 16 27 18 w;t 19 4 29 4 24 9 n;e 24 30 4 4 r;e 24 30 2 2 y;p w 23,29;l 14 40 12 47 y;l 34 40 36 47 y;?;e 7 34 4 4 s;e 41 34 4 4 s;!;p r 4,37 6,38 8,38 40,38 42,38 44,37',
  kujira: 'e 22 26 20 14 n;t 34 24 47 10 45 24 n;t 34 26 47 34 45 20 n;e 14 40 5 4 n;!;e 18 34 14 6 l;l 6 34 30 36 p;l 8 37 28 39 p;?;!;e 10 25 2.5 3 y;r 10 24 2 3 k;l 3 31 18 31 k;p w 5,32 8,32 11,32 14,32 17,32;p y 20,18 26,16 30,22 24,23 34,26 16,16 29,29 37,21;p w 22,14 33,19 18,21 27,19 42,16;p c 21,12 21,9 19,7 23,7 17,5 25,5 21,5',
  kachou: 't 0 6 20 16 18 30 r;t 0 6 4 26 18 30 o;t 47 6 27 16 29 30 r;t 47 6 43 26 29 30 o;t 18 32 29 32 12 47 o;t 18 32 29 32 24 47 r;t 18 32 29 32 36 47 o;e 23.5 25 8 10 r;e 23.5 12 7 7 r;t 18 7 14 0 23 5 y;t 22 6 24 -2 27 6 y;t 25 6 33 0 29 8 y;!;e 23.5 27 5 6 y;t 20 13 27 13 23.5 20 y;r 17 9 5 1 k;r 25 9 5 1 k;r 19 10 2 2 w;r 26 10 2 2 w;p k 20,11 26,11;l 4 10 14 18 y;l 43 10 33 18 y;l 5 16 14 23 y;l 42 16 33 23 y;p y 2,2 45,2 8,36 39,37 14,42',
  oodako: 'e 5 34 4 8 r;e 7 43 5 3 r;e 13 38 4 8 r;e 14 45 5 2.5 r;e 24 40 4 7 r;e 35 38 4 8 r;e 34 45 5 2.5 r;e 43 34 4 8 r;e 41 43 5 3 r;e 24 17 16 16 r;r 12 24 25 10 r;!;e 17 21 4 4 y;e 31 21 4 4 y;r 15 20 5 3 k;r 29 20 5 3 k;l 12 14 20 18 f;l 36 14 28 18 f;e 24 29 4 3 f;e 24 29 2 1.5 k;p s 5,30 4,34 5,38 13,36 12,40 24,38 24,42 35,36 36,40 43,30 44,34 43,38;e 17 7 4 2 m',
  yukikyojin: 'e 24 30 18 15 h;e 7 28 7 10 h;e 41 28 7 10 h;e 6 38 6 5 h;e 42 38 6 5 h;e 14 44 8 3 h;e 34 44 8 3 h;e 24 14 13 11 h;t 13 7 8 0 19 3 c;t 35 7 40 0 29 3 c;!;e 24 17 9 7 c;t 16 11 23 15 16 14 n;t 32 11 25 15 32 14 n;r 18 15 4 3 w;r 27 15 4 3 w;p n 20,16 28,16;r 19 20 11 3 n;p w 20,20 22,20 24,20 26,20 28,20 21,22 25,22;p c 18,30 28,33 22,37 32,28 14,36 36,36;p c 2,41 5,43 8,42 40,42 43,43 46,41',
};
const BIG = new Set(['gamadanna', 'goldom', 'valdo', 'maou', 'kujira', 'kachou', 'oodako', 'yukikyojin']);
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
const HAIR = { mina: 'o', gard: 'k', lize: 'l' };
export const heroLook = (job, JOBS, c) => ({ cloth: JOBS[job].c, hat: JOBS[job].hat, hair: Object.hasOwn(HAIR, c || '') ? HAIR[c] : 'u', skin: job === 'lost' ? 'l' : c === 'gard' ? 'e' : 's', pants: c === 'mina' ? 'f' : 'n' });

export const OBJ_ART = {
  chest: 'r 2 6 12 9 t;r 2 6 12 3 u;!;r 7 8 2 3 y', chestO: 'r 2 8 12 7 t;!;r 3 6 10 3 k;?;r 2 2 12 4 u',
  sign: 'r 7 9 2 6 u;r 2 3 12 7 t;!;l 4 5 11 5 u;l 4 7 9 7 u', post: 'r 7 11 2 4 q;r 3 1 10 11 r;!;r 5 4 6 1 k;r 6 7 4 3 w',
  altar: 'r 2 11 12 4 a;r 4 8 8 3 q;!;t 5 7 10 7 7 0 q;t 5 7 10 7 8 0 a;l 3 13 12 13 q', altarL: 'r 2 11 12 4 a;r 4 8 8 3 q;!;t 5 7 10 7 7 0 c;t 5 7 10 7 8 0 c;l 7 1 6 6 w;p w 2,3 13,5 3,8 12,1;l 3 13 12 13 y',
  board: 'r 2 5 2 10 u;r 12 5 2 10 u;r 1 2 14 9 t;!;r 3 4 4 5 w;r 9 3 4 3 y;r 9 7 3 3 c;l 4 5 5 5 q;l 4 7 5 7 q', well: 'r 1 0 14 3 r;r 2 3 1 6 u;r 13 3 1 6 u;r 1 8 14 7 a;!;r 3 8 10 2 b;l 7 3 7 6 q;r 6 6 3 2 t;l 2 12 13 12 q',
  tablet: 'r 3 1 10 13 a;r 1 13 14 2 q;!;l 5 4 10 4 c;l 5 6 9 6 c;l 5 8 10 8 c;l 5 10 8 10 c',
  stairs: '!;r 1 1 14 14 k;r 3 3 10 2 q;r 3 6 10 2 a;r 3 9 10 2 h;r 3 12 10 2 w', gate: '!;r 2 1 12 14 k;r 4 3 8 12 n;p y 6,6 9,5 7,9 10,10',
  lamp: 'r 7 5 2 10 q;e 7.5 3 3 3 y', harp: 'l 3 1 3 14 y;l 4 1 4 14 y;l 4 1 9 4 y;l 9 4 13 1 y;l 13 2 5 14 y;l 14 2 6 14 y;r 2 13 6 2 o;!;l 6 4 6 11 h;l 8 5 8 9 h;l 10 5 10 6 h', bell: 'r 7 10 2 5 q;e 7.5 6 4 4 y',
  stargate: '!;e 7.5 8 7 7 a;e 7.5 8 5.5 5.5 n;e 7.5 8 3.5 3.5 b;p w 5,6 10,9 8,4;p y 7,8 8,8 7,7 8,7 6,11;r 2 14 12 2 q', bed: 'r 2 2 12 13 b;r 3 2 10 4 w', stone: 'r 4 12 8 3 a;t 7 0 1 8 14 8 y;t 7 13 1 6 14 6 y;!;p w 6,4 7,3 5,6',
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
  castle: { g: ['#4a4460', '#443e58', '#544e6c'], path: ['#8a2c40', '#7c2638'], solid: 'brick', leaf: ['#2c2840', '#443e60', '#1a1628'], water: ['#a83020', '#f08a3c'], sky: ['#1a1030', '#582848'] },
  snow: { g: ['#e8f0fa', '#dce8f6', '#ffffff'], path: ['#c8d8ec', '#bccfe6'], solid: 'tree', leaf: ['#507898', '#88b0cc', '#34546c'], water: ['#90c0e0', '#c0e0f0'], sky: ['#8cb4e0', '#e8f4ff'] },
  sea: { g: ['#ecd8a0', '#e0ca90', '#f8e8b8'], path: ['#c8a868', '#b89858'], solid: 'rock', leaf: ['#3078c0', '#58a0e0', '#205090'], water: ['#3888d0', '#78c0f0'], sky: ['#58b0f0', '#d0f0ff'] },
  blank: { g: ['#e4ecfa', '#d8e4f6', '#f6faff'], path: ['#f0e4b8', '#e6d8a4'], solid: 'cloud', leaf: ['#b8c8ec', '#d4def6', '#94a6d4'], water: ['#88b0e8', '#b8d4f8'], sky: ['#3c4c98', '#c0b8ec'] },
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
    const base = () => theme === 'library' ? plank() : ground();
    if (ch === '.') base();
    else if (ch === ',') { base(); if (theme === 'cave' || theme === 'castle' || theme === 'library') { R(4, 6, 3, 2, T.g[2]); R(10, 11, 2, 1, T.g[1]); } else { const cs = theme === 'desert' ? ['#c89850'] : theme === 'night' ? ['#90a8f0', '#c890e0'] : theme === 'blank' ? ['#f8d868', '#a8b8f0'] : ['#f8f0f0', '#f8a0b8', '#f8e060']; for (const [a, b] of [[3, 4], [10, 7], [5, 12]]) { const q = cs[(v + a) % cs.length]; R(a - 1, b, 3, 1, q); R(a, b - 1, 1, 3, q); R(a, b, 1, 1, '#f8c830'); } } }
    else if (ch === '=' || ch === ':') { if (ch === ':') { R(0, 0, 16, 16, '#a87848'); for (let i = 0; i < 16; i += 4) R(i, 0, 1, 16, '#785030'); R(0, 0, 16, 1, '#604020'); R(0, 15, 16, 1, '#604020'); } else ground(T.path); }
    else if (ch === '_') { R(0, 0, 16, 16, '#d8c8b0'); R(0, 0, 8, 8, '#cdbca2'); R(8, 8, 8, 8, '#cdbca2'); }
    else if (ch === '"') { base(); R(0, 3, 16, 12, T.leaf[2]); R(0, 2, 16, 10, T.leaf[0]); for (let i = 0; i < 8; i++) R(rnd() * 15 | 0, 2 + rnd() * 9 | 0, 2, 1, T.leaf[1]); const fc = theme === 'night' ? ['#c8b8ff', '#90d8f8'] : ['#f880a0', '#f8e060', '#ffffff']; for (let i = 0; i < 3; i++) { const a = 2 + i * 5, b = 4 + rnd() * 6 | 0, q = fc[(v + i) % fc.length]; R(a - 1, b, 3, 1, q); R(a, b - 1, 1, 3, q); } }
    else if (ch === '~') { R(0, 0, 16, 16, T.water[0]); for (let i = 0; i < 4; i++) { const a = (i * 7 + v * 3 + fr * 2) % 16; R(a, i * 4 + 1, 4, 1, T.water[1]); } }
    else if (ch === 'H') { R(0, 0, 16, 16, T.roof[0]); for (let y = 3; y < 16; y += 4) { R(0, y, 16, 1, T.roof[1]); for (let i = (y % 8 === 3 ? 0 : 4); i < 16; i += 8) R(i, y - 3, 1, 3, T.roof[1]); } if (below !== 'H') R(0, 14, 16, 2, T.roof[1]); }
    else if (ch === 'h' || ch === 'w') { R(0, 0, 16, 16, T.wall[0]); R(0, 14, 16, 2, T.wall[1]); R(0, 0, 16, 2, T.wall[1]); if (ch === 'w') { R(3, 4, 10, 8, '#684830'); R(4, 5, 8, 6, theme === 'night' ? '#f8e080' : '#90d0f0'); R(7, 5, 1, 6, '#684830'); } }
    else if (ch === '|') { base(); R(0, 6, 16, 2, '#a87848'); R(0, 10, 16, 2, '#a87848'); R(3, 3, 3, 11, '#c09058'); R(11, 3, 3, 11, '#c09058'); }
    else { // # %
      const L = T.leaf;
      if (T.solid === 'tree') { base(); R(6, 11, 4, 5, '#604028'); const blob = (cx, cy, r, col) => { for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy <= r * r + 1) R(cx + xx, cy + yy, 1, 1, col); }; blob(8, 7, 7, L[2]); blob(8, 6, 6, L[0]); blob(6, 4, 3, L[1]); R(10, 8, 2, 1, L[1]); R(4, 9, 2, 1, L[2]); R(11, 5, 1, 1, L[1]); }
      else if (T.solid === 'shelf') { R(0, 0, 16, 16, L[2]); R(0, 0, 16, 2, L[1]); const cs = ['#c84848', '#4878b8', '#50a060', '#d8b048', '#8858a8', '#d8d0c0']; for (const y of [3, 10]) { for (let i = 1; i < 15; i += 2) { const h = 3 + (rnd() * 3 | 0); R(i, y + 5 - h, 2, h, cs[rnd() * 6 | 0]); R(i + 1, y + 5 - h, 1, h, 'rgba(0,0,0,.25)'); } R(0, y + 5, 16, 1, L[1]); } }
      else if (T.solid === 'brick') { const top = below === '#' || below === ''; R(0, 0, 16, 16, top ? L[2] : L[0]); if (top) { R(0, 0, 16, 1, '#241e34'); R((v * 3) % 14, 5, 2, 1, '#241e34'); } else { for (let y = 0; y < 16; y += 4) { R(0, y + 3, 16, 1, L[2]); for (let i = y % 8 ? 0 : 4; i < 16; i += 8) R(i, y, 1, 3, L[2]); R((v * 3 + y) % 13, y, 3, 1, L[1]); } if (v === 2) { R(6, 4, 4, 1, '#705030'); R(7, 5, 2, 5, '#503820'); R(6, 1, 4, 3, '#f08a3c'); R(7, 0, 2, 3, '#f8e060'); } } }
      else if (T.solid === 'cloud') { const sk = '#5868b4'; R(0, 0, 16, 16, sk); if (rnd() < .5) R(rnd() * 14 | 0, rnd() * 14 | 0, 1, 1, '#fff8d0'); for (const [a, b, q] of [[3, 12, 3], [10, 13, 4]]) { R(a - q, b, q * 2, 3, L[0]); R(a - q + 1, b - 2, q * 2 - 2, 2, L[1]); } }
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
    else if (theme === 'castle') { x.fillStyle = T.leaf[0]; x.fillRect(0, hz - 60, W, 60); for (let y = hz - 60; y < hz; y += 6) { x.fillStyle = T.leaf[2]; x.fillRect(0, y, W, 1); for (let i = (y / 6 | 0) % 2 * 8; i < W; i += 16) x.fillRect(i, y, 1, 6); } for (let i = 12; i < W; i += 52) { x.fillStyle = T.leaf[2]; x.fillRect(i - 2, hz - 50, 20, 34); x.fillStyle = '#3a2050'; x.fillRect(i, hz - 48, 16, 32); x.fillStyle = '#f8d8a0'; x.fillRect(i + 9, hz - 42, 4, 4); x.fillStyle = '#8a2c40'; x.fillRect(i + 28, hz - 52, 10, 28); x.fillStyle = '#f8d048'; x.fillRect(i + 32, hz - 42, 2, 6); x.fillRect(i + 30, hz - 40, 6, 2); } }
    else { if (theme === 'night' || theme === 'blank') { x.fillStyle = '#fff8d0'; for (let i = 0; i < 30; i++) x.fillRect(rnd() * W | 0, rnd() * hz * .7 | 0, 1, 1); if (theme === 'night') { x.beginPath(); x.arc(W * .8, hz * .3, 9, 0, 7); x.fill(); } } hill(18, 7, .04, T.leaf[1]); hill(9, 5, .07, T.leaf[0]); }
    for (let y = hz; y < H; y += 16) for (let i = 0; i < W; i += 16) x.drawImage(tile(theme, '.', (i * 7 + y) % 5), i, y);
    x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, hz, W, 1);
    return c;
  });
}
