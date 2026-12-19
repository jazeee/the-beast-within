from math import cos, pi, sin
from PIL import Image, ImageDraw


def build_hell_run(folder):
    torso = Image.open(folder / 'hell-beast-idle.png').convert('RGBA').crop((0, 0, 55, 50))
    ImageDraw.Draw(torso).rectangle((39, 36, 54, 49), fill=(0, 0, 0, 0))
    strip = Image.new('RGBA', (64 * 12, 70))
    for index in range(12):
        phase = -index * pi / 6
        lift = round(3 * cos(phase) ** 2)
        pose = Image.new('RGBA', (64, 70))
        draw = ImageDraw.Draw(pose)
        draw.line([(35, 49-lift), (45, 54-lift), (57, 50), (60, round(41+5*sin(phase)))], '#340328', 3)
        for rear in (True, False):
            angle = phase + (pi if rear else 0)
            swing = cos(angle)
            tuck = max(0, -sin(angle))
            knee = (round(24 - 11*swing), round(58 - lift - 9*max(0, swing) - 3*tuck))
            foot = (round(33 - 17*swing + 9*tuck), round(68 - 12*tuck - lift))
            hip = (33, 49-lift)
            draw.line([hip, knee, foot], '#290524', 7, joint='curve')
            draw.line([hip, knee], '#50052d' if rear else '#ac2030', 5)
            draw.line([knee, foot], '#4e1620' if rear else '#953217', 4)
            draw.line([(foot[0]-6, foot[1]), foot], '#2e0923', 3)
            if not rear:
                draw.line([(knee[0]-2, knee[1]), (knee[0], knee[1]-2)], '#fa6332', 2)
        pose.alpha_composite(torso, (1, 2-lift))
        strip.paste(pose, (index * 64, 0))
    strip.save(folder / 'hell-beast-run.png', optimize=True)
