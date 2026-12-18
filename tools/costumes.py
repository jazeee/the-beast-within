from PIL import Image, ImageDraw


def dress_fighter(name, cell):
    if name == 'heroRanger':
        return cell.convert('RGBA')
    palette = cell.getpalette()
    if name == 'heroDrifter':
        palette[15:27] = bytes.fromhex('a96741 804125 522919 301812')
        cell.putpalette(palette)
        return cell.convert('RGBA')

    if name == 'heroBrawler':
        palette[75:87] = bytes.fromhex('d42926 971524 630e1a 340a14')
        cell.putpalette(palette)
        body = cell.convert('RGBA')
        draw = ImageDraw.Draw(body)
        for y in range(1, cell.height):
            for x in range(cell.width):
                if 25 <= cell.getpixel((x, y)) <= 28:
                    if cell.getpixel((x, y - 1)) == 0:
                        draw.rectangle((x - 2, y - 2, x + 2, y + 3), '#272331')
                        if x % 4 == 0:
                            draw.polygon([(x - 1, y), (x - 2, y - 6), (x + 2, y)], '#e0cbb5')
                    elif (x + y) % 11 == 0:
                        body.putpixel((x, y), (90, 8, 18, 255))
        hair = cell.point([255 if 9 <= i <= 12 else 0 for i in range(256)], 'L').getbbox()
        if hair:
            left, top, right, _ = hair
            for y in range(top + 8, min(cell.height, top + 14)):
                for x in range(left, min(cell.width, right + 2)):
                    if 5 <= cell.getpixel((x, y)) <= 8:
                        draw.point((x, y), '#291416')
        return body

    # Palette bands identify hair, armor and exposed skin even when the pose rotates.
    hair = cell.point([255 if 1 <= i <= 31 else 0 for i in range(256)], 'L').getbbox()
    for i in range(1, 110):
        light = max(palette[i*3:i*3+3])
        if i < 32:
            color = (min(255, 114 + light), min(255, 152 + light), 255)
        elif i < 80:
            color = (int(light * 0.85), min(255, int(light * 1.65)), min(255, 64 + light * 2))
        else:
            color = (36 + light, 26 + light, 64 + light)
        palette[i*3:i*3+3] = color
    cell.putpalette(palette)
    body = cell.convert('RGBA')
    if not hair:
        return body
    hx, hy = (hair[0]+hair[2])//2, (hair[1]+hair[3])//2
    veil = Image.new('RGBA', cell.size)
    draw = ImageDraw.Draw(veil)
    draw.ellipse((hx-28, hy-21, hx+28, hy-8), outline='#ffe7a3', width=3)
    for i in range(3):
        draw.polygon([(hx-8, hy+6), (hx+10, hy+26), (hx-36-i*15, hy+114-i*17), (hx-33-i*9, hy+47)], (116, 214, 255, 140-i*25))
    for y in range(cell.height):
        for x in range(cell.width):
            i = cell.getpixel((x, y))
            if 110 <= i <= 140:
                if abs(x-hx) < 21 and abs(y-hy) < 25:
                    value = palette[i*3]
                    body.putpixel((x,y), (min(255, value+26), int(value*0.74), int(value*0.46), 255))
                else:
                    body.putpixel((x,y), (60, 82, 154, 255))
    # The original hip panels are skin-colored. Use their position to attach a split armored overskirt.
    panels = [(x, y) for y in range(hy+48, min(hy+86, cell.height))
              for x in range(cell.width) if 110 <= cell.getpixel((x, y)) <= 128]
    if len(panels) > 24 and 65 <= hy <= 119 and abs(hx - cell.width // 2) < 62:
        x = sum(px for px, _ in panels) // len(panels)
        y = sum(py for _, py in panels) // len(panels) - 10
        armor = ImageDraw.Draw(body)
        for side in (-1, 1):
            armor.polygon([(x, y), (x+side*16, y), (x+side*28, y+35), (x+side*12, y+44)], '#383165', '#8bdcff', width=2)
        armor.polygon([(x-14, y), (x+14, y), (x, y+51)], '#6861ba', '#fff2ba', width=2)
        armor.line([(x-16, y), (x, y+5), (x+16, y)], '#ffd37d', width=4)
    veil.alpha_composite(body)
    return veil
