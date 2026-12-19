from pathlib import Path
from random import Random
from PIL import Image, ImageDraw


def build_projectiles():
    out = Path(__file__).resolve().parents[1] / 'public/media/fx'
    out.mkdir(parents=True, exist_ok=True)
    rng = Random(42)
    for name, metal, edge in [('axe', '#718197', '#dcfaff'), ('goldAxe', '#cd7729', '#ffec81')]:
        image = Image.new('RGBA', (32, 32))
        draw = ImageDraw.Draw(image)
        draw.rectangle((5, 14, 30, 18), '#241422')
        draw.rectangle((6, 15, 29, 17), '#863c29')
        draw.line((7, 15, 29, 15), '#de9b58')
        for x in range(19, 29, 3):
            draw.line((x, 14, x-1, 18), '#422333')
        draw.rectangle((28, 14, 30, 18), metal, '#170f20')
        for side in (-1, 1):
            draw.polygon([(5, 16), (5, 16+side*5), (0, 16+side*9), (3, 16+side*14),
                          (10, 16+side*15), (16, 16+side*13), (19, 16+side*7), (11, 16+side*5), (10, 16)], edge, '#181121')
            draw.polygon([(5, 16), (6, 16+side*6), (2, 16+side*9), (10, 16+side*12),
                          (16, 16+side*10), (17, 16+side*7), (10, 16+side*5), (10, 16)], metal)
            draw.line((8, 16, 9, 16+side*9), edge)
        draw.rectangle((5, 13, 11, 19), metal, '#27141b')
        draw.rectangle((7, 15, 9, 17), edge)
        image.save(out / f'{name}.png')

    image = Image.new('RGBA', (32, 32))
    draw = ImageDraw.Draw(image)
    draw.polygon([(1, 19), (4, 8), (13, 1), (22, 2), (30, 11), (29, 22), (20, 30), (8, 28)], '#43384b', '#180f22', width=2)
    draw.polygon([(3, 18), (6, 8), (14, 3), (21, 4), (18, 10), (10, 12), (7, 21)], '#c0ac95')
    draw.polygon([(8, 21), (11, 13), (19, 11), (24, 17), (19, 25)], '#897786')
    draw.polygon([(19, 9), (22, 5), (28, 12), (27, 20)], '#736379')
    draw.line([(7, 8), (13, 9), (15, 14), (20, 17), (18, 22)], '#33293e')
    for _ in range(145):
        x, y = rng.randrange(3, 29), rng.randrange(3, 28)
        if image.getpixel((x, y))[3] > 0:
            draw.point((x, y), rng.choice(['#635263', '#ac9890', '#453645']))
    image.save(out / 'rock.png')

    for name in ['eyeball', 'egg']:
        image = Image.new('RGBA', (28, 28))
        draw = ImageDraw.Draw(image)
        if name == 'eyeball':
            draw.ellipse((0, 0, 27, 27), '#b16367', '#371128')
            draw.ellipse((1, 1, 25, 24), '#f8e7da')
            for vein in [[(3, 7), (7, 8), (8, 11), (13, 12)], [(8, 11), (5, 13)],
                         [(2, 18), (7, 16), (10, 18), (14, 16)], [(7, 16), (6, 19)],
                         [(12, 2), (11, 6), (15, 9)], [(13, 24), (11, 22), (15, 19)],
                         [(23, 6), (20, 8), (21, 11)], [(25, 18), (22, 16)]]:
                draw.line(vein, '#c8414c')
            draw.ellipse((11, 7, 24, 20), '#a62029', '#411129')
            draw.ellipse((14, 10, 21, 17), '#150d23')
            draw.ellipse((14, 9, 17, 12), '#ffffff')
        else:
            draw.ellipse((3, 0, 24, 27), '#90ad65', '#352041')
            draw.ellipse((4, 1, 22, 24), '#f8ecc0')
            draw.ellipse((6, 7, 21, 22), '#c7cd78')
            draw.arc((8, 10, 19, 21), 15, 285, '#894162', width=4)
            draw.ellipse((14, 10, 18, 14), '#512538')
            draw.ellipse((7, 4, 10, 9), '#ffffff')
        image.save(out / f'{name}.png')


if __name__ == '__main__':
    build_projectiles()
