// ゲームのデータ定義（属性・スキル・特性・職業・モンスター・道具・装備）
export const ELEM = { h: '熱', w: '水', s: '音', p: '紙', d: '影', '-': '無' };
// 熱→紙→影→音→水→熱 の順に強い
const BEATS = { h: 'p', p: 'd', d: 's', s: 'w', w: 'h' };
export const elemMul = (a, t) => a === '-' || t === '-' ? 1 : BEATS[a] === t ? 1.5 : BEATS[t] === a ? 0.67 : 1;
export const STATS = { hp: 'HP', mp: 'MP', atk: 'こうげき', def: 'ぼうぎょ', mag: 'まりょく', spd: 'すばやさ' };
export const STATUS = { slp: 'ねむり', psn: 'どく', par: 'まひ', sil: 'どわすれ' };

const BASE = { hp: [25, 5], mp: [8, 2.2], atk: [7, 2], def: [5.5, 1.7], mag: [6, 1.9], spd: [6.5, 1.5] };
export const statAt = (k, lv, pct) => Math.max(1, Math.floor((BASE[k][0] + BASE[k][1] * lv) * pct / 100));
export const needExp = lv => Math.floor(10 + 5.2 * Math.pow(lv, 1.55));
export const needJexp = jl => Math.floor(3 + jl * 1.5);
export const MAX_LV = 60, MAX_JLV = 15;

// id|名前|MP|対象|種類|威力|属性|追加効果
// 対象 e1=敵1体 ea=敵全体 er=敵ランダム a1=味方1人 aa=味方全体 self=自分
const SK = `
slash|なぎはらい|4|ea|phys|0.75|-|
cross|十文字ぎり|5|e1|phys|1.7|-|
helm|かぶとわり|4|e1|phys|1.2|-|def-1:100
focus|きあいだめ|3|self|buff|0|-|atk+2
gouha|ごうはざん|12|e1|phys|2.7|-|
combo|れんだ|4|e1|phys|0.6|-|hits3
quake|じならし|6|ea|phys|0.8|-|spd-1:40
chi|しんこきゅう|3|self|heal|1.1|-|
hundred|ひゃくれつ拳|13|er|phys|0.62|-|hits7
poka|ポカポカ|3|e1|mag|1.3|h|
atsu|アツアツ|8|ea|mag|1.1|h|
gutsu|グツグツ|16|ea|mag|1.8|h|
shito|シトシト|3|e1|mag|1.3|w|
zaa|ザアザア|8|ea|mag|1.1|w|
kin|キンキン|3|e1|mag|1.3|s|
jan|ジャンジャン|8|ea|mag|1.1|s|
finale|グランドフィナーレ|15|ea|mag|1.8|s|
pera|ペラペラ|3|e1|mag|1.3|p|
basa|バサバサ|8|ea|mag|1.1|p|
moya|モヤモヤ|3|e1|mag|1.3|d|
zoku|ゾクゾク|8|ea|mag|1.1|d|
nade|ナデナデ|3|a1|heal|1.4|-|
gyu|ギュッ|8|a1|heal|3.2|-|
yoshi|ヨシヨシ|10|aa|heal|1.2|-|
muku|ムクムク|14|a1|revive|0.5|-|
sukkiri|スッキリ|3|a1|cure|0|-|
ikeike|イケイケ|6|aa|buff|0|-|atk+1
kachi|カチカチ|6|aa|buff|0|-|def+1
kibi|キビキビ|6|aa|buff|0|-|spd+1
pikan|ピカーン|6|aa|buff|0|-|mag+1
uto|ウトウト|5|ea|status|0|-|slp:45
biri|ビリビリ|4|e1|mag|0.8|s|par:55
chiku|チクチク|3|e1|phys|0.9|-|psn:75
eeto|エートエート|5|ea|status|0|-|sil:50
steal|ぬすむ|2|e1|steal|0.7|-|
sneak|ふいうち|4|e1|phys|1.35|-|pri
dash|はやあし|3|self|buff|0|-|spd+2
cheer|がんばれコール|4|a1|buff|0|-|atk+1 def+1
allout|いっせいコール|9|er|phys|0.6|-|hits5
bond|きずなのわ|12|aa|heal|0.9|-|atk+1
coin|こぜにシャワー|5|ea|phys|0.85|-|
scan|みさだめ|1|e1|scan|0|-|
hsword|ねっけつ剣|6|e1|phys|1.8|h|
wsword|しずく剣|6|e1|phys|1.8|w|
ssword|ひびき剣|6|e1|phys|1.8|s|
magic5|ごしき剣|15|er|phys|0.75|h|hits5 rainbow
guardall|みんなの盾|8|aa|buff|0|-|def+2
light|ひかりの剣|9|e1|phys|2|-|drain30
prayer|おもいやり|14|aa|heal|1.8|-|cure
nui|かげぬい|6|e1|phys|1.4|d|par:45
clone|かげぶんしん|6|self|buff|0|-|atk+1 spd+2
yami|やみうち|13|e1|phys|2.6|d|pri
recall|おもいだす|0|self|mp|0.25|-|
dance|うずまきの舞|7|ea|phys|0.95|-|spd-1:40
hdance|ほのおの舞|12|ea|phys|1.35|h|
snatch|よこどり|4|e1|phys|1.3|-|drain50
jackpot|おおもうけ斬り|13|e1|phys|2.4|-|crit30
roar|おおごうれい|14|er|phys|0.68|-|hits7
acid|とけるくすり|7|ea|mag|0.8|w|def-1:70
bomb|ばくはつフラスコ|12|ea|mag|1.6|h|
elixir|ひみつのくすり|14|aa|heal|1.5|-|mag+1
namesword|なまえのつるぎ|20|e1|phys|3.6|-|
memory|おもいでの光|20|aa|heal|2.6|-|cure atk+1
stoptime|じかんよとまれ|14|ea|status|0|-|par:60
rewind|まきもどし|16|a1|revive|1|-|
comet|ながれぼし|18|er|mag|0.95|-|hits6
forget|わすれたふり|10|self|heal|4|-|cure
blank|まっしろ|16|e1|mag|3|d|sil:60
depart|しゅっぱつしんこう|18|ea|phys|1.9|-|
timetable|ダイヤかいせい|8|aa|buff|0|-|spd+2 atk+1
warmkick|ぬくもりキック|2|e1|phys|1.3|h|
ring|なりつづける|3|ea|mag|0.75|s|
splash|みずたまり|2|e1|mag|1.15|w|
crust|かたいミミ|3|self|buff|0|-|def+2
rub|ごしごし|2|e1|phys|1.2|p|atk-1:35
drainbat|じゅうでん|3|e1|mag|0.8|s|drain60
beep|ピーおん|4|e1|mag|1.2|s|sil:40
wrap|からまる|3|e1|phys|1|d|spd-1:80
silence|ちんもく|4|ea|status|0|d|sil:45
sunburn|ひやけビーム|5|e1|mag|1.6|h|
snooze|あと5ふん|4|ea|status|0|-|slp:50
later|あとまわし|3|e1|phys|1|-|spd-2:60
tea|ちゃばしら|5|aa|heal|0.8|w|
jingle|チャリン|2|e1|phys|1.3|d|crit20
ribbon|リボンしばり|5|e1|phys|1.2|p|par:35
bite|ページかみ|4|e1|phys|1.6|p|
ink|まっくろインク|6|ea|mag|0.95|d|atk-1:30
typo|ごじょう|5|e1|mag|1.5|p|def-1:40
hum|ブーン|6|ea|mag|1|w|slp:15
noodle|アツアツの汁|6|e1|mag|1.8|h|
notify|ピコン！|5|e1|mag|1.6|s|pri
shadow|かげふみ|5|e1|phys|1.6|d|spd-1:50
stitch|つぎはぎ|7|a1|heal|2.2|-|
swing|ゆらゆら|6|ea|phys|0.9|s|
punch|パチン！|5|e1|phys|1.8|p|
reflect|うつりこみ|7|ea|mag|1.15|d|
drop|アミダナおとし|8|e1|phys|2.1|h|
msg999|999けんの伝言|8|ea|mag|0.9|s|
rusu|ただいま留守に…|6|ea|status|0|s|slp:35
tsuzuku|つづく。|6|self|heal|1.6|-|
chapter|だいさんしょう|9|ea|mag|1.05|p|
inspect|切符をはいけん|8|e1|phys|1.7|-|par:30
lastcall|しゅうでんアナウンス|10|ea|mag|1.15|s|spd-1:40
eatname|なまえをたべる|8|e1|mag|1.6|d|sil:50
nobody|だれだっけ？|10|ea|mag|1.2|d|
flower|わすれないで|6|aa|heal|1.3|-|cure
minus|マイナス1|5|e1|mag|1.7|-|atk-1:50 mag-1:50
godmemo|てんちの走り書き|12|ea|mag|1.5|p|
erase|てんのけしゴム|12|e1|mag|2.2|p|
trash|そだいなげ|8|ea|phys|1.1|-|
pile|つみくずし|9|ea|mag|1.1|p|
sweep|おおそうじ|9|ea|phys|1.15|w|spd-1:40
`;
export const SKILLS = {};
for (const line of SK.trim().split('\n')) {
  const [id, n, mp, t, k, p, e, x] = line.split('|');
  const s = { id, n, mp: +mp, t, k, p: +p, e, hits: 1, st: [], buff: [] };
  for (const w of (x || '').split(' ').filter(Boolean)) {
    let m;
    if ((m = w.match(/^hits(\d)/))) s.hits = +m[1];
    else if ((m = w.match(/^drain(\d+)/))) s.drain = +m[1] / 100;
    else if ((m = w.match(/^crit(\d+)/))) s.crit = +m[1];
    else if ((m = w.match(/^(slp|psn|par|sil):(\d+)/))) s.st.push([m[1], +m[2]]);
    else if ((m = w.match(/^(atk|def|mag|spd)([+-]\d)(?::(\d+))?/))) s.buff.push([m[1], +m[2], +(m[3] || 100)]);
    else s[w] = true; // pri cure rainbow
  }
  SKILLS[id] = s;
}
const TGT = { e1: '敵1体', ea: '敵全体', er: '敵ランダム', a1: '味方1人', aa: '味方全体', self: '自分' };
export function skillDesc(s) {
  const o = [];
  const to = TGT[s.t];
  if (s.k === 'phys' || s.k === 'mag') o.push(`${to}に${s.e !== '-' ? ELEM[s.e] + '属性の' : ''}${s.k === 'phys' ? '物理' : '魔法'}攻撃${s.hits > 1 ? s.hits + '回' : ''}（威力${Math.round(s.p * 100)}）`);
  if (s.k === 'heal') o.push(`${to}のHPを${s.p >= 2.5 ? 'とても大きく' : s.p >= 1.5 ? '大きく' : ''}回復`);
  if (s.k === 'revive') o.push(`たおれた味方をHP${s.p * 100}%で復活`);
  if (s.k === 'cure') o.push(`${to}の状態異常を治す`);
  if (s.k === 'steal') o.push('攻撃しながら道具をぬすむ');
  if (s.k === 'scan') o.push('敵のHP・弱点・落とす物を見ぬく');
  if (s.k === 'mp') o.push(`自分のMPを${s.p * 100}%回復`);
  if (s.st.length) o.push(s.st.map(([a, c]) => `${c}%で${STATUS[a]}`).join('、') + (s.k === 'status' ? `（${to}）` : ''));
  if (s.buff.length) o.push((s.k === 'buff' ? to + 'の' : '') + s.buff.map(([a, v, c]) => `${STATS[a]}${v > 0 ? 'アップ' : 'ダウン'}${Math.abs(v) > 1 ? '大' : ''}${c < 100 ? `(${c}%)` : ''}`).join('・'));
  if (s.drain) o.push('与えたダメージでHP回復');
  if (s.cure && s.k !== 'cure') o.push('状態異常も治す');
  if (s.pri) o.push('先に動ける');
  if (s.crit) o.push('かいしんが出やすい');
  if (s.rainbow) o.push('属性は毎回かわる');
  return o.join('。');
}

export const TRAITS = {
  crit: ['するどい目', 'かいしんの確率+10%'], eva: ['ひらり', '8%で攻撃をよける'],
  regen: ['じわじわ回復', '毎ターンHPが5%回復'], mpregen: ['ひらめき', '毎ターンMPが4%回復'],
  counter: ['しかえし', '物理攻撃をうけると25%で反撃'], guts: ['ふんばり', '戦闘中1回だけHP1でたえる'],
  first: ['せっかち', '最初のターンは必ず先に動く'], tame: ['ききじょうず', 'たおした相手が 仲間になりたがりやすい'],
  gold: ['ちょきん上手', '手に入るお金+30%'], exp: ['まなび上手', '経験値+15%'],
  drop: ['もったいない', '道具を拾う確率2倍'], autodef: ['かまえ', '戦闘開始時ぼうぎょアップ'],
  autoatk: ['やるき', '戦闘開始時こうげきアップ'], uph: ['熱のこころ', '熱属性の威力+20%'],
  upw: ['水のこころ', '水属性の威力+20%'], ups: ['音のこころ', '音属性の威力+20%'],
  upp: ['紙のこころ', '紙属性の威力+20%'], upd: ['影のこころ', '影属性の威力+20%'],
  healup: ['やさしい手', '回復量+25%'], tough: ['うっかり防止', '状態異常になりにくい'],
  twice: ['せわしない', '15%でもう一度動く'], pinch: ['どたんば力', 'HP3割以下で攻撃と魔法+40%'],
  leech: ['もらいもの', '敵をたおすとHP15%回復'], save: ['せつやく', '消費MP25%カット'],
  mwall: ['きにしない', '魔法ダメージ-15%'], pwall: ['ぶあつい', '物理ダメージ-12%'],
  leader: ['リーダー', '仲間モンスターの攻撃・防御・魔力+15%'], quiet: ['ぬきあし', '敵に出会いにくい'],
  sense: ['さがしもの名人', 'かくされた物がキラッと光って見える'], metal: ['ピカピカ', 'ほとんどのダメージが1になる'],
};

// 職業: mul=能力%, tree=8ノード  s:スキル p:能力% t:特性
// 形: 0 → 1,2 → 3,4 → 5,6 → 7（7は5か6のどちらか）
const J = (n, c, hat, mul, d, br, tree, req) => ({ n, c, hat, mul, d, br, tree: tree.split(' '), req });
export const JOBS = {
  sword: J('剣士', 'r', 'band', [112, 80, 118, 108, 80, 100], '剣で戦う基本の前衛。', ['たちすじ', 'まもり'], 's:slash s:cross p:def+5 p:atk+5 s:helm t:crit s:focus s:gouha'),
  fist: J('格闘家', 'o', 'band', [120, 60, 112, 95, 70, 120], '手数と体力で押す。', ['れんげき', 'からだ'], 's:combo p:atk+5 p:hp+6 s:quake s:chi t:counter t:guts s:hundred'),
  mage: J('魔術師', 'p', 'wiz', [82, 140, 72, 82, 128, 100], 'オノマトペの呪文を使う。', ['あつい', 'つめたい'], 's:poka s:atsu s:shito p:mag+5 s:zaa t:uph t:save s:gutsu'),
  heal: J('癒し手', 'w', 'band', [95, 135, 78, 98, 118, 92], '回復のスペシャリスト。', ['いやし', 'まもり'], 's:nade s:yoshi s:sukkiri p:mp+8 s:kachi t:healup p:def+5 s:muku'),
  thief: J('盗賊', 'g', 'band', [92, 85, 102, 88, 88, 132], '素早さと盗みが得意。', ['てくせ', 'しのび'], 's:sneak s:steal s:chiku t:drop p:spd+6 t:sense t:eva s:snatch'),
  tamer: J('よびかけ屋', 'i', 'cap', [102, 105, 95, 95, 102, 100], 'モンスターと心を通わせる。', ['よぶ', 'つなぐ'], 's:cheer t:tame p:hp+5 s:allout s:nade p:spd+4 t:leader s:bond'),
  music: J('音楽家', 'm', 'cap', [90, 120, 80, 90, 115, 112], '音で味方を助け敵をねむらせる。', ['おうえん', 'かなでる'], 's:kin s:ikeike s:uto s:kibi s:jan p:mp+6 t:ups s:finale'),
  picker: J('ひろい屋', 't', 'cap', [105, 90, 105, 102, 88, 98], '落とし物で暮らす商売人。', ['もうけ', 'めきき'], 's:coin t:gold s:scan p:atk+4 t:sense t:drop t:exp s:jackpot'),
  mswd: J('魔法剣士', 'b', 'band', [108, 115, 120, 102, 118, 105], '剣に属性をまとわせる。', ['ほのお', 'しずく'], 's:hsword p:atk+6 s:wsword s:ssword p:mag+6 t:autoatk t:save s:magic5', { sword: 7, mage: 7 }),
  pala: J('聖騎士', 'y', 'helm', [128, 105, 112, 130, 105, 82], 'みんなを守る盾。', ['ひかり', 'たて'], 's:guardall s:light p:def+8 s:gyu t:pwall p:hp+8 t:mwall s:prayer', { sword: 7, heal: 7 }),
  ninja: J('忍者', 'n', 'hood', [98, 95, 122, 88, 100, 142], '影にひそむ早わざ使い。', ['かげ', 'はやさ'], 's:nui p:atk+6 s:clone t:upd t:eva t:first t:twice s:yami', { thief: 7, fist: 7 }),
  sage: J('賢者', 'c', 'wiz', [92, 160, 72, 92, 142, 105], '攻撃も回復もこなす。', ['ちえ', 'なさけ'], 's:recall s:kin s:gyu s:basa p:mag+8 s:zoku t:mpregen s:comet', { mage: 7, heal: 7 }),
  dancer: J('舞闘家', 'm', 'band', [112, 105, 120, 92, 95, 132], '踊りながら戦う。', ['なつの舞', 'かぜの舞'], 's:dance p:atk+6 p:spd+8 t:counter s:kibi t:uph t:eva s:hdance', { fist: 7, music: 7 }),
  kaitou: J('怪盗', 'q', 'top', [102, 100, 118, 92, 105, 135], '華麗に盗み、華麗に去る。', ['いただき', 'よこく'], 's:snatch s:steal s:eeto p:atk+6 t:quiet t:crit t:leech s:jackpot', { thief: 7, picker: 7 }),
  doctor: J('モンスター博士', 'i', 'glass', [112, 118, 98, 105, 115, 108], '仲間の力を引き出す研究者。', ['ごうれい', 'けんきゅう'], 's:cheer s:roar t:tame p:hp+8 s:scan t:leader t:exp s:bond', { tamer: 7, music: 7 }),
  alche: J('錬金術師', 'y', 'glass', [102, 130, 88, 98, 132, 98], '薬とフラスコの達人。', ['やくひん', 'ばくはつ'], 's:acid s:elixir s:bomb t:healup p:mag+6 p:mp+8 t:drop s:gutsu', { mage: 7, picker: 7 }),
  hero: J('勇者', 'r', 'crown', [132, 125, 132, 122, 122, 118], '名前を取りもどす者。', ['ゆうき', 'きおく'], 's:light p:atk+8 p:hp+8 t:pinch s:prayer t:guts t:regen s:namesword', { mswd: 8, pala: 8 }),
  chrono: J('時空師', 'l', 'wiz', [105, 150, 108, 105, 142, 145], '時間のすきまを歩く。', ['とめる', 'もどす'], 's:stoptime p:spd+8 s:rewind t:first t:mpregen t:twice p:mag+8 s:comet', { sage: 8, ninja: 8 }),
  lost: J('わすれもの', 'h', 'ghost', [115, 115, 115, 115, 130, 115], 'だれでもない。だから、何にでもなれる。', ['むい', 'むし'], 's:forget s:moya p:mag+8 s:zoku t:eva t:upd t:tough s:blank', { secret: 'なにもない場所で、名札をひろう' }),
  station: J('駅長', 'n', 'conductor', [125, 125, 125, 125, 115, 125], '島のダイヤをまもる者。', ['はっしゃ', 'ていしゃ'], 's:timetable p:atk+8 s:guardall t:autoatk t:autodef t:regen t:exp s:depart', { secret: '島じゅうの頼みごとを、かなえる' }),
};

// モンスター: [名前, 属性, [hp,mp,atk,def,mag,spd], 特性, 覚える技, 図鑑文, レア度(よびやすさ%), 落とす物]
const M = (n, e, b, tr, sk, d, tame, drop) => ({ n, e, b, tr, sk, d, tame, drop });
export const MONS = {
  katappo: M('カタッポ', 'h', [115, 70, 105, 110, 70, 80], 'pwall', [[1, 'warmkick'], [6, 'helm'], [12, 'cross'], [20, 'hsword'], [30, 'hdance']], '片方だけ残されたくつ下。もう片方に会えたら言いたいことを、毎日練習している。', 60, 'candy'),
  nariyama: M('ナリヤマズ', 's', [90, 120, 70, 85, 118, 95], 'ups', [[1, 'kin'], [5, 'ring'], [12, 'biri'], [18, 'jan'], [30, 'finale']], '鳴りつづける黒電話。だれかが出るまで、あきらめないと決めている。', 60, 'drink'),
  ameagari: M('アメアガリ', 'w', [95, 110, 85, 88, 105, 115], 'upw', [[1, 'splash'], [4, 'nade'], [12, 'zaa'], [20, 'yoshi'], [30, 'sweep']], '雨がやんで置いていかれた傘。水たまりを中に飼っている。', 60, 'drink'),
  mimi: M('ミミノコシ', 'h', [105, 60, 92, 118, 60, 70], 'pwall', [[1, 'crust'], [5, 'warmkick'], [14, 'quake'], [22, 'chi']], '食パンのミミだけ。真ん中がないので、風が通ってすずしい。', 70, 'candy'),
  keshi: M('ケシカスン', 'p', [75, 80, 88, 70, 85, 120], 'eva', [[1, 'rub'], [8, 'pera'], [15, 'typo'], [24, 'basa']], '消された言葉のかたまり。たまに寝言で、だれかの告白文を読みあげる。', 70, 'candy'),
  denchi: M('デンチギレ', 's', [88, 100, 80, 80, 100, 65], 'mpregen', [[1, 'drainbat'], [7, 'biri'], [16, 'jan'], [25, 'recall']], 'あと1%のまま3年がんばっている電池。本人は「まだいける」と言う。', 65, 'drink'),
  pino: M('ピーノアト', 's', [92, 105, 75, 90, 112, 90], 'mwall', [[1, 'beep'], [8, 'kin'], [15, 'uto'], [23, 'jan']], '「ピー」という音のあとを、ずっと待っているカセットテープ。', 50, 'drink'),
  nobi: M('ノビコード', 'd', [100, 70, 105, 85, 70, 112], 'counter', [[1, 'wrap'], [9, 'sneak'], [17, 'nui'], [26, 'shadow']], 'のびきった電話コード。からまるのは、さみしいから。', 50, 'needle'),
  mugon: M('ムゴンさん', 'd', [95, 110, 70, 85, 115, 85], 'mwall', [[1, 'moya'], [7, 'silence'], [16, 'zoku'], [25, 'blank']], '言えなかったひとことが入っていた、からっぽのふきだし。', 45, 'needle'),
  natsu: M('ナツヤスミン', 'p', [110, 90, 105, 95, 95, 85], 'autoatk', [[1, 'bite'], [10, 'sunburn'], [18, 'basa'], [26, 'pile']], '白紙の夏休みドリル。日焼けだけが立派に完成している。', 45, 'candy'),
  tokei: M('トケイマケ', 's', [105, 95, 100, 112, 85, 75], 'first', [[1, 'ring'], [9, 'snooze'], [18, 'swing'], [28, 'stoptime']], '毎朝たたかれて負ける目ざまし時計。通算 0勝 2190敗。', 45, 'drink'),
  atode: M('アトデヤル', 'h', [120, 80, 95, 115, 90, 55], 'regen', [[1, 'later'], [11, 'poka'], [19, 'atsu'], [27, 'chi']], '横にたおれた砂時計。たおれている間は時間が進まないと信じている。', 45, 'herb'),
  nurucha: M('ヌルチャ', 'w', [100, 125, 65, 95, 112, 80], 'healup', [[1, 'shito'], [9, 'tea'], [17, 'sukkiri'], [24, 'yoshi'], [32, 'prayer']], '話しこんで冷めたお茶。のみごろをのがしたが、茶柱は立っている。', 40, 'herb'),
  otsuri: M('オツリノコ', 'd', [80, 80, 108, 90, 80, 128], 'gold', [[1, 'jingle'], [10, 'coin'], [18, 'snatch'], [28, 'jackpot']], '自販機に取り残された10円玉。いつか100円玉になるのが夢。', 40, 'coinbag'),
  shiorin: M('シオリン', 'p', [92, 120, 80, 85, 115, 108], 'upp', [[1, 'ribbon'], [12, 'pera'], [18, 'basa'], [27, 'kibi']], '12ページから先に進んだことのない、しおりのクラゲ。', 38, 'herb'),
  yomisashi: M('ヨミサシ', 'p', [100, 95, 118, 90, 85, 118], 'crit', [[1, 'bite'], [13, 'basa'], [21, 'combo'], [30, 'magic5']], '開いたまま伏せられて、背中が割れた本。結末は本人も知らない。', 38, 'needle'),
  ink: M('インクダマリ', 'd', [112, 110, 85, 88, 118, 72], 'leech', [[1, 'moya'], [13, 'ink'], [20, 'acid'], [29, 'zoku']], '書きなおせなかった手紙から、こぼれたインク。', 35, 'drink'),
  goji: M('ゴジダツジ', 'p', [95, 115, 95, 80, 122, 95], 'twice', [[1, 'typo'], [14, 'eeto'], [22, 'pile'], [30, 'godmemo']], '存在しない漢字。画数は見るたびに増えたり減ったりする。', 35, 'needle'),
  reizo: M('ブーン', 'w', [138, 95, 95, 130, 100, 50], 'pwall', [[1, 'hum'], [19, 'zaa'], [25, 'kachi'], [33, 'sweep']], '夜中の三時にだけ鳴く冷蔵庫。中にはだれかのプリン（名前つき）。', 30, 'pudding'),
  ramen: M('ヨナカーメン', 'h', [105, 110, 100, 90, 125, 100], 'uph', [[1, 'noodle'], [20, 'atsu'], [26, 'bomb'], [34, 'gutsu']], 'お湯を入れたまま忘れられたカップめん。のびた分だけ強い。', 30, 'herb'),
  neochi: M('ネオチー', 's', [98, 125, 85, 90, 125, 115], 'save', [[1, 'notify'], [19, 'uto'], [25, 'jan'], [34, 'finale']], '寝落ちした人の手からすべり落ちたスマホ。既読をつけるかなやみ中。', 30, 'drink'),
  kagefu: M('カゲフミン', 'd', [100, 95, 128, 85, 90, 135], 'eva', [[1, 'shadow'], [20, 'clone'], [26, 'nui'], [34, 'yami']], '夕方に置いていかれた影。持ち主の背は、もうずっと高い。', 28, 'needle'),
  nuime: M('ヌイメ', 'h', [125, 110, 105, 110, 105, 80], 'guts', [[1, 'stitch'], [19, 'warmkick'], [24, 'gyu'], [32, 'muku']], '何度もぬいなおされたぬいぐるみ。ぬい目の数だけ愛された。', 25, 'pudding'),
  tsurika: M('ツリカワン', 's', [108, 95, 122, 105, 95, 118], 'counter', [[1, 'swing'], [25, 'combo'], [30, 'kibi'], [36, 'dance']], 'だれもつかまらない電車のつり革。にぎられると、うれしくて泣く。', 25, 'needle'),
  kippuru: M('キップル', 'p', [102, 90, 130, 115, 85, 110], 'crit', [[1, 'punch'], [25, 'cross'], [31, 'helm'], [38, 'gouha']], '使われなかった切符のカニ。行けなかった町の名前をつぶやいている。', 25, 'ticket'),
  mado: M('マドノソト', 'd', [115, 130, 80, 105, 130, 95], 'mwall', [[1, 'reflect'], [26, 'uto'], [32, 'blank'], [38, 'nobody']], '夜の車窓にうつった顔。乗客が降りても、うつりつづけている。', 22, 'herb'),
  amida: M('アミダナス', 'h', [130, 90, 125, 128, 85, 70], 'drop', [[1, 'drop'], [26, 'quake'], [32, 'crust'], [38, 'trash']], '網棚に忘れられたカバン。中身のお弁当は、宇宙になった。', 22, 'pudding'),
  hesokuri: M('ヘソクリス', '-', [18, 120, 80, 400, 90, 220], 'metal', [[1, 'jingle'], [15, 'dash'], [25, 'coin'], [35, 'comet']], 'かくした本人も場所を忘れた、へそくりのリス。見つかると全力で逃げる。', 8, 'coinbag'),
  hakushi: M('ハクシ', 'p', [120, 130, 110, 110, 130, 120], 'mpregen', [[1, 'pera'], [30, 'blank'], [36, 'pile'], [42, 'godmemo']], 'まだ何も書かれていない。だから、こわい。', 15, 'pudding'),
  minus: M('マイナスイチ', '-', [100, 140, 125, 90, 140, 140], 'twice', [[1, 'minus'], [30, 'snatch'], [36, 'comet'], [44, 'stoptime']], '数えまちがいから生まれた。仲間にすると、なぜか合計が合う。', 12, 'ticket'),
  wasurena: M('ワスレナ', 'w', [120, 145, 95, 115, 140, 115], 'regen', [[1, 'flower'], [20, 'zaa'], [30, 'prayer'], [40, 'memory']], '「わすれないで」としか言わない花。だれが植えたかは、花だけが覚えている。', 0, 'pudding'),
  // ボス
  rusuban: M('ルスバンオウ', 's', [620, 300, 105, 100, 105, 85], 'mwall', [[1, 'msg999'], [1, 'beep'], [1, 'rusu'], [1, 'drainbat']], '999件の伝言をかかえたまま、だれも聞いてくれない留守番電話の王。', 0, 'ribbon1'),
  bunko: M('オワラナイ文庫', 'p', [820, 400, 112, 108, 112, 95], 'mpregen', [[1, 'chapter'], [1, 'typo'], [1, 'tsuzuku'], [1, 'bite'], [1, 'ink']], '最終巻が出なかった大長編。自分の結末を探して、読者をのみこむ。', 0, 'pudding'),
  shasho: M('サイゴノ車掌', 'd', [860, 400, 122, 112, 112, 112], 'counter', [[1, 'inspect'], [1, 'lastcall'], [1, 'shadow'], [1, 'nui']], '終電を発車させられずにいる車掌。乗せた全員の顔を覚えている。', 0, 'pudding'),
  nushi: M('ワスレヌシ', 'd', [1150, 900, 122, 115, 125, 112], 'tough', [[1, 'eatname'], [1, 'nobody'], [1, 'zoku'], [1, 'silence'], [1, 'shadow']], 'いちばん最初に忘れられたもの。自分の名前を探して、みんなの名前を食べた。', 0, 'pudding'),
  memo: M('カミサマノメモ', 'p', [1700, 999, 130, 120, 130, 125], 'twice', [[1, 'godmemo'], [1, 'erase'], [1, 'stoptime'], [1, 'comet'], [1, 'tsuzuku']], '「あとで消す」と書かれたまま、宇宙のすみに貼られている。', 0, 'pudding'),
  sodai: M('ソダイゴミラ', 'h', [900, 500, 110, 110, 100, 70], 'pwall', [[1, 'trash'], [1, 'drop'], [1, 'quake'], [1, 'focus']], '回収日をまちがえ続けた粗大ゴミの怪獣。シールは貼ってある。', 0, 'pudding'),
  tsumi: M('ツミプラン', 'p', [950, 700, 100, 105, 118, 95], 'mpregen', [[1, 'pile'], [1, 'later'], [1, 'typo'], [1, 'snooze'], [1, 'basa']], '「いつかやる」が天まで積みあがった塔。下から3番目がいちばん大事だった。', 0, 'pudding'),
  oosouji: M('オオソウジン', 'w', [1050, 700, 118, 115, 115, 110], 'regen', [[1, 'sweep'], [1, 'zaa'], [1, 'cross'], [1, 'erase'], [1, 'kachi']], '年の終わりにだけ現れる大掃除の魔神。思い出の品ほど捨てたがる。', 0, 'pudding'),
};
export const BOSSES = ['rusuban', 'bunko', 'shasho', 'nushi', 'memo', 'sodai', 'tsumi', 'oosouji'];
export const RAIDS = [
  { sp: 'sodai', lv: 11, min: 1, rew: 'sodaicharm' },
  { sp: 'tsumi', lv: 22, min: 1, rew: 'tsumicharm' },
  { sp: 'oosouji', lv: 32, min: 1, rew: 'broomcharm' },
];
for (const k in MONS) MONS[k].id = k;
export const DEX = Object.keys(MONS);

// 道具: u=使い方
export const ITEMS = {
  candy: { n: 'なめかけのアメ', d: '味方1人のHPを40回復', u: ['hp', 40], p: 12 },
  herb: { n: 'ばんそうこう', d: '味方1人のHPを120回復', u: ['hp', 120], p: 45 },
  pudding: { n: 'だれかのプリン', d: '味方1人のHPを全回復', u: ['hp', 9999], p: 220 },
  drink: { n: 'ぬるいジュース', d: '味方1人のMPを25回復', u: ['mp', 25], p: 40 },
  medicine: { n: 'めざましガム', d: '味方1人の状態異常を治す', u: ['cure'], p: 20 },
  whistle: { n: 'おもいだしベル', d: 'たおれた味方をHP半分で復活', u: ['rev', 0.5], p: 130 },
  needle: { n: 'しびれバリ', d: '敵1体に60%でまひ', u: ['st', 'par', 60], p: 50 },
  tag: { n: 'しろい名札', d: '戦闘中に使うと、その相手が 仲間になりたがりやすい', u: ['tame', 2], p: 40 },
  goldtag: { n: 'きんの名札', d: '戦闘中に使うと、とても 仲間になりたがりやすい', u: ['tame', 4], p: 400 },
  coinbag: { n: 'こぜに袋', d: '売ると200G', p: 400 },
  ticket: { n: 'きえた切符', d: 'ダンジョンから町へもどる', u: ['exit'], p: 60 },
  letter: { n: '出せなかった手紙', d: 'あて名は「シメキリ町 ハカセさま」', key: 1 },
  sock: { n: '赤い毛糸', d: 'くつ下をなおせそうだ', key: 1 },
  pass: { n: '終電の定期券', d: '最終電車に乗れる', key: 1 },
  nametag: { n: 'なまえのない名札', d: '何も書かれていない。すこしあたたかい', key: 1 },
};
export const EQUIP = {
  twig: { n: 'いい感じの枝', s: 'w', b: { atk: 3 }, p: 20 }, ruler: { n: '30センチ定規', s: 'w', b: { atk: 7 }, p: 90 },
  brella: { n: 'ビニール傘', s: 'w', b: { atk: 12, def: 2 }, p: 260 }, wand: { n: 'えんぴつの杖', s: 'w', b: { atk: 5, mag: 12, mp: 8 }, p: 280 },
  bat: { n: 'かすれたバット', s: 'w', b: { atk: 21 }, p: 700 }, fpen: { n: '万年筆の杖', s: 'w', b: { atk: 9, mag: 22, mp: 15 }, p: 760 },
  clockh: { n: '時計の長針', s: 'w', b: { atk: 32, spd: 6 }, p: 1900 }, baton: { n: '指揮棒', s: 'w', b: { atk: 14, mag: 34, mp: 25 }, p: 1950 },
  punchr: { n: '改札ばさみ', s: 'w', b: { atk: 44, spd: 4 }, p: 4200 }, moonp: { n: '月のクレヨン', s: 'w', b: { atk: 20, mag: 46, mp: 40 }, p: 4300 },
  namep: { n: 'なまえペン', s: 'w', b: { atk: 60, mag: 60, mp: 30 }, tr: 'crit', p: 9999 },
  apron: { n: 'きゅうしょくエプロン', s: 'a', b: { def: 3 }, p: 25 }, raincoat: { n: 'きいろいカッパ', s: 'a', b: { def: 7, hp: 5 }, p: 110 },
  hanten: { n: 'おばあちゃんの半てん', s: 'a', b: { def: 13, hp: 15 }, p: 380 }, jersey: { n: '卒業生のジャージ', s: 'a', b: { def: 21, spd: 5 }, p: 950 },
  futon: { n: '着るふとん', s: 'a', b: { def: 32, hp: 30, spd: -4 }, p: 2300 }, uniform: { n: '車掌の制服', s: 'a', b: { def: 42, hp: 25, mag: 8 }, p: 4800 },
  star: { n: '星空のパジャマ', s: 'a', b: { def: 55, hp: 50, mp: 40 }, tr: 'regen', p: 9999 },
  button: { n: '第二ボタン', s: 'c', b: { hp: 15 }, p: 150 }, band: { n: '迷子ふだ', s: 'c', b: { def: 4, spd: 4 }, p: 200 },
  ribbon1: { n: '留守電のランプ', s: 'c', b: { mag: 8 }, tr: 'ups', p: 500 }, mitten: { n: '片方の手ぶくろ', s: 'c', b: { atk: 8 }, tr: 'counter', p: 600 },
  pair: { n: 'そろったくつ下', s: 'c', b: { spd: 12, hp: 20 }, tr: 'first', p: 900 }, bell: { n: '図書館のベル', s: 'c', b: { mp: 25 }, tr: 'save', p: 900 },
  glass: { n: 'だれかのメガネ', s: 'c', b: { atk: 6, mag: 6 }, tr: 'crit', p: 1500 }, sodaicharm: { n: '粗大ゴミシール', s: 'c', b: { hp: 40, def: 8 }, tr: 'pwall', p: 1500 },
  tsumicharm: { n: 'いつかやるリスト', s: 'c', b: { mp: 40, mag: 14 }, tr: 'mpregen', p: 2500 }, broomcharm: { n: '年末の三角巾', s: 'c', b: { hp: 60, atk: 14, mag: 14 }, tr: 'regen', p: 5000 },
  crown: { n: 'ダンボールの王冠', s: 'c', b: { atk: 15, def: 15, mag: 15, spd: 15 }, tr: 'exp', p: 9999 },
};
export const SLOT = { w: 'ぶき', a: 'ふく', c: 'おまもり' };
export const itemName = id => (ITEMS[id] || EQUIP[id]).n;

export const SECRETS = {
  wall1: ['かべの向こう', '草原の東のはしに、通れる茂みがある'], letter: ['出せなかった手紙', '草原の池のほとりを、よくしらべよう'],
  socks: ['両足そろった日', 'オキザリ町のおばあさんにカタッポを見せる'], vend: ['10回目の正直', '自販機は、あきらめないこと'],
  shiny: ['ちがう持ち主', 'ごくまれに、色あいのちがう忘れ物が 流れつく'], hesokuri: ['へそくり発見', 'にげ足のはやいリスを、たおすか仲間にする'],
  shelf: ['動かない本棚', '図書館の本棚に、奥へ行けるものがある'], blank: ['なにもない場所', '深夜の森で、道のない方へ歩く'],
  lost: ['だれでもない名札', '白紙の間のいちばん奥'], master: ['新しい駅長', '3つの頼みごとをかなえて、駅長に話す'],
  konami: ['むかしのおまじない', 'タイトル画面で、上上下下左右左右（スワイプでも）'], memo: ['かみさまのメモ', '物語のあと、白紙の間にあらわれる'],
  piano: ['深夜の演奏会', '森のピアノを、正しい順番でならす'], friend: ['ほんとうの名前', '最後の戦いで、たおさずに名前をよぶ'],
};
