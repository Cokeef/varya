"""Build the static album from a local collection. Never include source paths."""
from pathlib import Path
from PIL import Image, ImageOps
import sys, json, re
from datetime import datetime

root = Path(__file__).resolve().parents[1]
src = Path(sys.argv[1])
page = (src / 'index.html').read_text(encoding='utf8')
paths = (src / 'Оригиналы.txt').read_text(encoding='utf-8-sig').splitlines()
originals = dict(zip(re.findall(r'<a href="photos/(\d+)\.jpg"',page),paths,strict=True))
months = 'янв фев мар апр мая июн июл авг сен окт ноя дек'.split()
selection = """3016|Варя смотрит прямо в объектив
319|Тянется к букету хризантем
2960|Свернулась клубочком на пледе
6723|Варя с поднятой лапкой
google-23|Варя обнимает стакан
2954|Полосатый хвост на белом дне ванны
3116|Сон с вытянутыми лапками
google-0|На голубой подушке
212|Рыжая спинка и хвост трубой
3092|Выглядывает из корзинки
8025|Варя устроилась на одежде
google-9|Мордочка на солнце
3179|Нос под лапкой
318|Портрет у букета
6715|Варя с белой грудкой
google-5|Варя смотрит в окно
219|Возле колеса велосипеда
3129|Показывает розовые подушечки
google-35|Варя идёт к камере
9178|На краешке кровати
326|Сидит на полу
3074|Сон в коробке
google-15|Сонная мордочка крупным планом
6729|Варя встала на задние лапки
3017|Варя отвела взгляд
3165|Спит на белом покрывале
218|На кухне
google-6|Лапки на солнышке
320|Разглядывает цветы
3157|Лапка свисает из корзинки
google-16|Вечерний сон
2962|Рыжий клубочек"""
rows = []
for line in selection.splitlines():
    key, alt = line.split('|')
    if len(sys.argv)>2 and key not in sys.argv[2:]:
        continue
    if key in originals:
        path = Path(originals[key])
        with Image.open(path) as raw:
            stamp = raw.getexif().get_ifd(34665).get(36867) or raw.getexif().get(306)
            date = datetime.strptime(stamp[:10],'%Y:%m:%d').date()
    else:
        path = src/'originals'/(key+'.jpg')
        if not path.is_file():
            raise FileNotFoundError(f'Нужен оригинал {key} в папке originals')
        day,month,year = re.search(key+r'\.jpeg".*?rel="noreferrer">(\d+) (\w+)\.? (\d{4})',page).groups()
        date = datetime(int(year),months.index(month[:3])+1,int(day)).date()
    with Image.open(path) as raw:
        im = ImageOps.exif_transpose(raw).convert('RGB')
    if max(im.size)<1600:
        raise ValueError(f'{key}: проверь разрешение оригинала {im.size}')
    im.info.clear()
    for folder,size,q in [('photos',1600,88),('thumbs',640,83)]:
        out = root/folder/(key+'.webp')
        out.parent.mkdir(exist_ok=True)
        im.thumbnail((size,size),Image.Resampling.LANCZOS)
        im.save(out,quality=q,method=4)
        with Image.open(out) as check:
            assert not check.info.keys() & {'icc_profile','exif','xmp'}
    rows.append(dict(id=key,date=date.isoformat(),alt=alt))
if len(sys.argv)>2:
    sys.exit(0)
data = json.dumps(rows,ensure_ascii=False,indent=2)
(root/'photos.json').write_text(data,encoding='utf8')
(root/'photos.js').write_text('const album = '+data+';\n',encoding='utf8')
print(len(rows))
