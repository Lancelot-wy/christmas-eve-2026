"""按页面里实际用到的字裁剪字体（改了文案后重新运行一次）。用法: python3 tools/build_fonts.py"""
import os, string
from fontTools import subset
from fontTools.ttLib import TTFont
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
text = ''.join(open(os.path.join(root, f), encoding='utf-8').read() for f in ['index.html', 'js/config.js', "js/app.js"])
cjk = ''.join(sorted(set(ch for ch in text if ord(ch) > 0x2000)))
latin = string.printable.strip() + ' ·—…“”‘’♥✦'
jobs = [('MaShanZheng-Regular.ttf', 'brush', cjk + latin), ('LXGWWenKai-Regular.ttf', 'kai', cjk + latin),
        ('GreatVibes-Regular.ttf', 'script', latin), ('CormorantGaramond[wght].ttf', 'serif', latin), ('CormorantGaramond-Italic[wght].ttf', 'serif-italic', latin)]
for src, name, chars in jobs:
    out = os.path.join(root, 'assets', 'fonts', name + '.woff2')
    opt = subset.Options(); opt.flavor = 'woff2'; opt.layout_features = ['*']; opt.notdef_outline = True
    f = TTFont(os.path.join(root, 'tools', 'fonts-src', src))
    cmap = f.getBestCmap(); miss = [c for c in chars if ord(c) not in cmap and 0x4e00 <= ord(c) <= 0x9fff]
    s = subset.Subsetter(opt); s.populate(text=chars); s.subset(f); f.save(out)
    print(f'{name}: {os.path.getsize(out)//1024} KB', ('缺字: ' + ''.join(miss)) if miss else '')
