// 音はすべてその場で合成する。mel: 8分音符ずつ、- はのばす、. は休み
const TR = {
  title: { b: 92, ch: 'C G Am Em F C Dm G', mel: 'e5 - g5 - c6 - b5 g5 d5 - - - g5 - a5 b5 c6 - b5 a5 e5 - - . b4 - e5 - g5 - - - a5 - g5 f5 c5 - f5 - e5 - g5 - c5 - - - f5 e5 d5 e5 f5 - a5 - g5 - - - b4 - - .', d: 0 },
  town: { b: 108, ch: 'F C Dm Bb F C Bb C', mel: 'a5 - c6 a5 f5 - g5 a5 g5 - e5 c5 g5 - - . f5 - a5 f5 d5 - e5 f5 d5 - f5 - bb5 - a5 g5 a5 - c6 a5 f5 - g5 a5 g5 e5 c5 e5 g5 - - . bb5 a5 g5 f5 d5 - f5 - g5 - e5 - c5 - - .', d: 1 },
  field: { b: 124, ch: 'D A Bm G D A G A', mel: 'd5 - f#5 a5 - f#5 a5 - c#6 - a5 e5 - - e5 f#5 d5 - f#5 b5 - a5 f#5 - g5 - b5 d6 - - . . a5 - f#5 d5 - f#5 a5 - a5 b5 c#6 e6 - - c#6 - b5 - a5 g5 f#5 - g5 - a5 - - - e5 - - .', d: 2 },
  cave: { b: 84, ch: 'Am Am F E Am Am Dm E', mel: 'a4 - - c5 - - e5 - d5 - c5 - b4 - - . a4 - - c5 - - f5 - e5 - - - g#4 - - . e5 - - d5 - - c5 - a4 - - - - - . . f5 - e5 - d5 - a4 - b4 - - - e4 - - .', d: 0 },
  night: { b: 76, ch: 'Em C G D Em C Am B', mel: 'b5 - - - g5 - e5 - g5 - - - e5 - - - d5 - g5 - b5 - - - a5 - - - f#5 - - . e5 - g5 - b5 - e6 - d6 - c6 - g5 - - - c6 - b5 - a5 - e5 - f#5 - - - d#5 - - .', d: 0 },
  battle: { b: 152, ch: 'Am G F E Am G F E', mel: 'a5 - e5 a5 c6 - b5 a5 g5 - d5 g5 b5 - a5 g5 f5 - c5 f5 a5 - g5 f5 e5 - g#5 b5 e6 - - . c6 - b5 a5 e6 - - c6 b5 - a5 g5 d6 - - b5 a5 - g5 f5 c6 - a5 - g#5 a5 b5 g#5 e5 - - .', d: 3 },
  boss: { b: 160, ch: 'Dm Bb C A Dm Bb Gm A', mel: 'd5 d5 f5 - d5 d5 a5 - bb5 - a5 f5 d5 - f5 - g5 g5 e5 - c5 - e5 g5 a5 - c#6 - e6 - - - d6 - a5 - f5 - a5 - bb5 - d6 - f6 - d6 - bb5 a5 g5 - d5 - g5 bb5 a5 - g5 - e5 - c#5 -', d: 3 },
  last: { b: 138, ch: 'Em C D B Em C Am B', mel: 'e5 - b5 - - a5 g5 f#5 g5 - e5 - c5 - - - d5 - a5 - - g5 f#5 e5 f#5 - d#5 - b4 - - - g5 - b5 - e6 - d6 b5 c6 - b5 g5 e5 - - - a5 - c6 - e6 - c6 a5 b5 - a5 - f#5 - d#5 -', d: 3 },
};
const N = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const midi = s => { const m = s.match(/^([a-g])(#|b)?(\d)$/); return N[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12; };
const chord = s => { const r = N[s[0].toLowerCase()] + (s[1] === 'b' ? -1 : s[1] === '#' ? 1 : 0); return [r, r + (s.endsWith('m') ? 3 : 4), r + 7]; };
const hz = m => 440 * 2 ** ((m - 69) / 12);
let ac, master, noise, cur, timer, step, next, on = true;
export function unlock() {
  if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); master = ac.createGain(); master.gain.value = on ? .5 : 0; master.connect(ac.destination); noise = ac.createBuffer(1, 8000, 16000); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; if (cur) start(cur); }
  if (ac.state !== 'running') ac.resume();
}
export function setSound(v) { on = v; if (master) master.gain.value = v ? .5 : 0; }
function tone(f, t, len, type, vol, slide) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g).connect(master); o.start(t); o.stop(t + len + .02); }
function hiss(t, len, vol, f = 6000) { if (!ac) return; const s = ac.createBufferSource(), g = ac.createGain(), q = ac.createBiquadFilter(); s.buffer = noise; s.loop = true; q.type = f > 3000 ? 'highpass' : 'lowpass'; q.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(q).connect(g).connect(master); s.start(t); s.stop(t + len); }
export function bgm(id) { if (cur === id) return; cur = id; if (ac) start(id); }
function start(id) {
  clearInterval(timer); if (!TR[id]) return; const T = TR[id]; T.m ||= T.mel.split(/\s+/); T.c ||= T.ch.split(' ').map(chord); step = 0; next = ac.currentTime + .08; const L = 30 / T.b;
  timer = setInterval(() => {
    if (ac.state !== 'running' || document.hidden) { next = ac.currentTime + .1; return; }
    if (next < ac.currentTime - .3) next = ac.currentTime + .05;
    while (next < ac.currentTime + .25) {
      const n = T.m.length, i = step % n, c = T.c[Math.floor(i / 8) % T.c.length], m = T.m[i];
      if (m !== '-' && m !== '.') { let l = 1; while (T.m[i + l] === '-') l++; const f = hz(midi(m)); tone(f, next, L * l * .95 + .05, 'square', .085); tone(f * 1.004, next, L * l * .8, 'triangle', .09); }
      tone(hz(c[[0, 1, 2, 1][i % 4]] + 60), next, L * 1.1, 'square', .022);
      if (T.d === 3 ? true : i % 4 === 0 || (T.d && i % 4 === 3)) tone(hz(c[T.d === 3 && i % 4 === 2 ? 2 : 0] + 36), next, L * (T.d === 3 ? .9 : 2.4), 'triangle', .26);
      if (T.d && i % 4 === 0) tone(110, next, .1, 'sine', .3, 40); if (T.d > 1 && i % 4 === 2) hiss(next, .09, .09, 1800); if (T.d && i % 2) hiss(next, .03, .035);
      next += L; step++;
    }
  }, 60);
}
export function note(m) { if (ac) { tone(hz(m), ac.currentTime, .7, 'triangle', .4); tone(hz(m + 12), ac.currentTime, .4, 'sine', .1); } }
export function sfx(id) {
  if (!ac || !on) return; const t = ac.currentTime; const seq = (ns, l, ty = 'square', v = .12) => ns.forEach((n, i) => tone(hz(n), t + i * l, l * 1.6, ty, v));
  ({
    ok: () => tone(880, t, .06, 'square', .07), back: () => tone(330, t, .08, 'square', .07), text: () => tone(520, t, .025, 'square', .03),
    hit: () => { hiss(t, .14, .4, 1400); tone(200, t, .12, 'square', .15, 60); }, crit: () => { hiss(t, .25, .5, 2400); tone(420, t, .2, 'sawtooth', .2, 50); }, hurt: () => { hiss(t, .16, .4, 700); tone(130, t, .18, 'square', .18, 50); },
    miss: () => tone(700, t, .12, 'sine', .15, 1200), heal: () => seq([72, 76, 79, 84], .06, 'triangle', .2), magic: () => { tone(300, t, .3, 'sawtooth', .08, 1400); hiss(t, .25, .08); }, buff: () => seq([67, 71, 74], .06), debuff: () => seq([64, 60, 56], .07),
    die: () => tone(300, t, .35, 'square', .14, 40), run: () => [0, .07, .14].forEach(d => hiss(t + d, .05, .2, 900)), door: () => { hiss(t, .1, .2, 600); tone(180, t + .06, .12, 'square', .1, 90); },
    enc: () => { for (let i = 0; i < 6; i++) tone(300 + i * 140, t + i * .05, .07, 'square', .12); }, item: () => seq([76, 81, 88], .07), level: () => seq([67, 67, 67, 72, 0, 70, 72], .09), fanfare: () => seq([72, 76, 79, 84, 79, 84], .1), join: () => seq([64, 69, 73, 76, 81], .09, 'triangle', .25),
    call: () => seq([76, 79], .14, 'triangle', .3), ring: () => { for (let k = 0; k < 2; k++) for (let i = 0; i < 10; i++) tone(i % 2 ? 1300 : 1050, t + k * .7 + i * .04, .04, 'square', .07); }, bell: () => { tone(1320, t, .8, 'sine', .25); tone(1760, t, .6, 'sine', .12); tone(1047, t + .4, 1, 'sine', .25); }, win: () => seq([72, 72, 72, 77, 81, 84], .11), lose: () => seq([64, 62, 60, 55], .22, 'triangle', .25),
  }[id] || (() => {}))();
}
