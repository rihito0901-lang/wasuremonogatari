# ワスレモノガタリ

忘れ物たちが流れつく島を旅する、ドット絵のコマンドRPG。ブラウザだけで遊べます。

- 遊ぶ: https://rihito0901-lang.github.io/wasuremonogatari/
- 別バージョン「星くずの旅団」（鳥やスライムなどの魔物と、王道の物語）: https://rihito0901-lang.github.io/wasuremonogatari/hoshikuzu/ （`hoshikuzu/` フォルダ。セーブは別々）
- 対戦（1対1）と協力討伐（最大4人）: ゲーム内メニューの「つうしん」

## つくり
ビルドなし。`index.html` を静的サーバーで開くだけです（例: `python3 -m http.server`）。

| ファイル | 中身 |
|---|---|
| `js/data.js` | モンスター、職業、スキル、特性、道具、ひみつ |
| `js/art.js` | ドット絵（命令文から描く）、マップの床や壁、戦闘の背景 |
| `js/maps.js` | マップ（1文字=1マス） |
| `js/story.js` | 会話とイベント |
| `js/battle.js` | 戦闘の計算（画面なし。通信でも共通） |
| `js/battleview.js` | 戦闘画面 |
| `js/multi.js` `js/net.js` | 対戦・協力討伐、PeerJSの通信 |
| `js/menu.js` `js/state.js` `js/ui.js` `js/audio.js` `js/game.js` | メニュー、セーブと成長、部品、音、本体 |

公開前: `python3 tools/version.py`（読みこむファイルに版番号をつける）

確認: `node tests/maps.mjs`（行けない場所がないか）、`node tests/balance.mjs`（強さの目安）

`vendor/peerjs.min.js` は [PeerJS](https://peerjs.com/) 1.5.4（MIT License）。
