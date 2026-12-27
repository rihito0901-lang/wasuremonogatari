# 公開前に実行: 古いファイルと新しいファイルが混ざらないよう、読みこむURLに版番号をつける
import re, sys, glob, json, time
v = sys.argv[1] if len(sys.argv) > 1 else time.strftime('%Y%m%d%H%M')
s = open('index.html').read()
m = {'./' + f: f'./{f}?v={v}' for f in sorted(glob.glob('js/*.js'))}
s = re.sub(r'<script type="importmap">.*?</script>\n', '', s, flags=re.S)
s = re.sub(r'css/style\.css(\?v=\w+)?', f'css/style.css?v={v}', s)
s = re.sub(r'js/game\.js(\?v=\w+)?', f'js/game.js?v={v}', s)
s = s.replace('<link rel="stylesheet" href="css', '<script type="importmap">' + json.dumps({'imports': m}) + '</script>\n<link rel="stylesheet" href="css')
open('index.html', 'w').write(s)
