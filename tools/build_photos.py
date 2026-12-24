"""把原始照片压缩成网页用的大图(p)和缩略图(t)。用法: python3 tools/build_photos.py <原图目录>"""
import glob, os, sys, json
from PIL import Image, ImageOps
src = sys.argv[1]
out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'photos')
fs = sorted(glob.glob(os.path.join(src, '*.jpg')))
pick = [13, 29, 14, 3, 4, 6, 5, 10, 11, 12, 28, 16, 17, 19, 9, 24, 15, 27, 33, 34, 36, 37, 39, 26, 18, 1, 20, 38]
dims = {}
for n, i in enumerate(pick, 1):
    im = ImageOps.exif_transpose(Image.open(fs[i])).convert('RGB')
    big = im.copy(); big.thumbnail((1500, 1500), Image.LANCZOS)
    big.save(f'{out}/p{n:02d}.jpg', quality=84, optimize=True, progressive=True)
    th = im.copy(); th.thumbnail((640, 640), Image.LANCZOS)
    th.save(f'{out}/t{n:02d}.jpg', quality=80, optimize=True, progressive=True)
    dims[n] = big.size
print(json.dumps(dims))
