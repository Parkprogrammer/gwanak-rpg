"""Paint the UV atlas for the full-size Gwanak campus shuttle using Pillow.

The campus loop bus has a white front, blue rear, dark window band and two
curbside doors. Reference views (studied, not included in the texture):
https://www.youtube.com/watch?v=eJzyrnCxeTg (February 2025, front)
https://snumall.tistory.com/entry/이용-정보-서울대-무료-셔틀-이용-방법 (side)
Coordinates below are in pixels from the upper left of each individual face.
Regeneration needs Pillow 10.1+ and Apple SD Gothic Neo, Noto Sans CJK,
Nanum Gothic, or Malgun Gothic. The game uses the baked texture.
"""
from functools import lru_cache
from math import cos, pi, sin
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

IVORY = (229, 231, 226)
BLUE = (45, 71, 141)
INK = (25, 31, 39)
LETTERING = (43, 54, 87)


def gradient(size, stops):
    """Vertical paint gradient, without baking a directional sun into the albedo."""
    image = Image.new("RGB", size)
    draw = ImageDraw.Draw(image)
    for (a, ca), (b, cb) in zip(stops, stops[1:]):
        for y in range(a, b + 1):
            t = (y - a) / (b - a)
            color = tuple(round(v + (w - v) * t) for v, w in zip(ca, cb))
            draw.line((0, y, size[0] - 1, y), fill=color)
    return image


@lru_cache(maxsize=None)
def hangul_font(size):
    candidates = [
        ("/System/Library/Fonts/AppleSDGothicNeo.ttc", 6),
        ("/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc", 1),
        ("/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf", 0),
        ("C:/Windows/Fonts/malgunbd.ttf", 0),
    ]
    for path, index in candidates:
        if Path(path).exists():
            return ImageFont.truetype(path, size, index=index)
    raise RuntimeError("Install a Korean font to regenerate the shuttle livery "
                       "(Apple SD Gothic Neo, Noto Sans CJK, Nanum Gothic, or Malgun Gothic).")


def korean(draw, x, y, text, size, color, spacing=1):
    """Letter individually, preserving the aspect ratio on both sides of the bus."""
    font = hangul_font(size)
    for char in text:
        draw.text((x,y),char,font=font,fill=color,anchor="lt")
        x += size + spacing


def crest(draw, cx, cy, color):
    """Small embroidered-style shield, laurel sprays and the school gate monogram."""
    draw.line([(cx-7,cy-8),(cx+7,cy-8),(cx+6,cy+5),(cx,cy+10),(cx-6,cy+5),(cx-7,cy-8)],
              fill=color, width=2)
    draw.line([(cx-4,cy+3),(cx,cy-5),(cx+4,cy+3)], fill=color, width=2)
    draw.line((cx,cy-5,cx,cy+5), fill=color)
    for sign in [-1, 1]:
        draw.line([(cx,cy+12),(cx+sign*9,cy+7),(cx+sign*12,cy-1),(cx+sign*11,cy-8)],
                  fill=color)
        for dx, dy in [(9,6),(11,2),(12,-2),(11,-6)]:
            x = cx + sign*dx
            draw.polygon([(x,cy+dy+2),(x+sign*3,cy+dy-3),(x,cy+dy-1)], fill=color)


def glass(width, height, cabin=False):
    pane = gradient((width,height), [(0,(70,92,112)),(height//3,(71,97,112)),
                                     (height*2//3,(55,82,92)),(height-1,(59,78,82))])
    # Soft glazing reflections run across adjacent panes. Their bounds are
    # deliberately diffuse so no fixed landscape or sun direction is implied.
    wash = Image.new("L",(width,height))
    tint = ImageDraw.Draw(wash)
    tint.polygon([(width*.10,0),(width*.30,0),(width*.24,height),(width*.05,height)],fill=33)
    tint.polygon([(width*.60,0),(width*.81,0),(width*.72,height),(width*.64,height)],fill=18)
    pane = Image.composite(Image.new("RGB",pane.size,(120,155,164)),pane,
                           wash.filter(ImageFilter.GaussianBlur(max(3,height//14))))
    draw = ImageDraw.Draw(pane)
    if cabin:
        for x in range(58,width-12,73):
            draw.line((x,5,x,29),fill=(80,93,91),width=1)
            draw.rounded_rectangle((x-4,26,x+4,34),radius=2,outline=(91,103,97))
            draw.rounded_rectangle((x-23,height-30,x-3,height+3),radius=6,fill=(46,69,77))
            draw.line((x-21,height-24,x-21,height-3),fill=(65,87,88))
            draw.line((x+17,12,x+17,height-7),fill=(89,105,96),width=2)
    return pane


def passenger_door(draw, left, right):
    top, bottom = 39, 251
    draw.rounded_rectangle((left,top,right,bottom),radius=3,fill=(153,157,151))
    draw.rectangle((left+3,top+2,right-3,bottom-4), fill=(30,36,40))
    mid = (left+right)//2
    for a,b in [(left+5,mid-2),(mid+2,right-5)]:
        draw.rectangle((a,top+2,b,122), fill=(53,73,81))
        draw.polygon([(a+1,49),(b-1,49),(b-1,56),(a+1,66)],fill=(68,88,96))
        draw.rectangle((a,126,b,218), fill=(40,51,54))
        draw.line((a+5,135,a+5,206), fill=(123,135,126), width=2)
        draw.line((a+1,214,b-1,214), fill=(78,85,79), width=2)
        draw.rectangle((a,223,b,240), fill=(110,115,109))
        draw.line((a,225,b,225), fill=(158,160,148))
    draw.line((left+2,bottom-5,right-2,bottom-5), fill=(169,167,143), width=3)


def side_panel(passenger):
    """Draw with the nose on the right, then orient the metalwork before lettering."""
    image = gradient((1024,256), [(0,(243,244,239)),(16,IVORY),(142,(237,237,230)),
                                  (231,(213,216,212)),(255,(184,190,188))])
    rear = gradient((452,256),[(0,(65,86,151)),(20,BLUE),(140,(48,76,149)),
                               (229,(40,63,129)),(255,(36,53,108))])
    image.paste(rear,(0,0))
    draw = ImageDraw.Draw(image)
    draw.line((0,5,1023,5), fill=(188,194,194), width=1)
    draw.line((0,168,1023,168), fill=(151,160,158))
    for x in (40,122,302,440,582,716,881):
        draw.line((x,161,x,249), fill=(35,55,111) if x<452 else (164,171,169))
    for left, right in [(11,139),(306,413),(601,710),(854,899)]:
        draw.line((left,179,right,179),fill=(43,63,126) if right<452 else (186,191,188))
        draw.rounded_rectangle((left+6,183,left+15,185),radius=1,fill=(56,65,68))
    for x in (32,121,353,710,874,1002):
        draw.rounded_rectangle((x,223,x+8,226),radius=1,fill=(224,153,69))
    for y in range(177,214,5):
        draw.line((14,y,86,y),fill=(35,48,88),width=2)
        draw.line((14,y+2,86,y+2),fill=(68,85,140))

    image.paste(glass(1024,110,True),(0,16))
    draw.rectangle((0,13,1023,16),fill=INK)
    draw.rectangle((0,125,1023,131),fill=INK)
    for i,x in enumerate((27,139,250,356,451,552,658,770,900,1004)):
        draw.rectangle((x-2,16,x+2,125),fill=INK)
        draw.line((x+3,20,x+3,124),fill=(72,79,80))
        if i % 3 != 0 and i < 9:
            draw.line((x+4,44,min(x+98,1015),44),fill=(27,35,40),width=3)
    draw.line((0,131,1023,131),fill=(93,103,106))
    draw.rectangle((0,249,1023,255),fill=(46,49,50))
    if passenger:
        passenger_door(draw,442,551)
        passenger_door(draw,910,989)
    else:
        draw.rectangle((895,75,1007,77),fill=(29,38,43))
        draw.line((907,81,907,121),fill=(31,41,44),width=2)
        image = ImageOps.mirror(image)

    draw = ImageDraw.Draw(image)
    start = 599 if passenger else 289
    crest(draw,start,147,LETTERING)
    korean(draw,start+21,135,"서울대학교",18,LETTERING,3)
    draw.text((start+22,155),"SEOUL NATIONAL UNIVERSITY",fill=LETTERING,
              font=ImageFont.load_default(size=8),anchor="lt")
    return image


def windshield_mask(width,height,lower_radius):
    # The full-width curved glazing has a much softer return at the bottom
    # corners than at the roof gutter. Supersample the gasket and glazing edges.
    scale=3
    mask=Image.new("L",(width*scale,height*scale))
    draw=ImageDraw.Draw(mask)
    bounds=(0,0,mask.width-1,mask.height-1)
    draw.rounded_rectangle(bounds,radius=lower_radius*scale,fill=255)
    draw.rounded_rectangle((0,0,bounds[2],mask.height//2),radius=12*scale,fill=255)
    return mask.resize((width,height),Image.Resampling.LANCZOS)


def headlamp():
    # Draw at 3x to preserve the triangular bezel and small reflector bowls
    # when the renderer shows the 256px end cap in a close-up.
    scale=3
    lamp=Image.new("RGBA",(53*scale,60*scale))
    draw=ImageDraw.Draw(lamp)
    def scaled(points):
        return [tuple(v*scale for v in pt) for pt in points]
    def polygon(points, color):
        draw.polygon(scaled(points),fill=color)
    def ellipse(box, fill, outline=None):
        draw.ellipse(tuple(v*scale for v in box),fill=fill,outline=outline,width=scale)
    contour=[(3,1),(8,2),(15,5),(22,11),(30,23),(40,42),(44,50),
             (43,53),(8,53),(3,51),(2,46)]
    polygon(contour,(46,52,53))
    polygon([(5,3),(13,6),(20,12),(28,23),(41,48),(40,51),(7,50),(5,48)],
            (139,150,150))
    polygon([(8,7),(17,12),(25,23),(12,28),(7,27)],(188,197,193))
    polygon([(10,30),(29,24),(40,46),(30,50),(10,47)],(93,108,113))
    for x,y,rx,ry in [(11,26,4,4),(19,40,7,7),(31,44,4,4)]:
        ellipse((x-rx,y-ry,x+rx,y+ry),(184,196,197),(76,90,94))
        ellipse((x-rx+2,y-ry+2,x+rx-2,y+ry-2),(147,167,173))
        ellipse((x-2,y-2,x+1,y+1),(223,230,218))
    polygon([(5,18),(8,18),(8,39),(6,44),(5,43)],(192,127,57))
    draw.line(scaled([(9,29),(16,28),(28,25)]),fill=(205,213,211),width=2*scale)
    return lamp.resize((53,60),Image.Resampling.LANCZOS)


def front_panel():
    image=gradient((256,256),[(0,(245,245,239)),(140,IVORY),(215,(220,222,216)),
                              (255,(177,184,184))])
    gasket=windshield_mask(242,145,30)
    image.paste(INK,(7,8,249,153),gasket)
    windshield=glass(234,137)
    glass_draw=ImageDraw.Draw(windshield)
    # Dashboard, wheel and grab rails are seen obliquely through the tint.
    glass_draw.polygon([(0,123),(36,119),(81,123),(119,117),(169,111),(218,108),
                        (234,113),(234,137),(0,137)],fill=(44,66,72))
    glass_draw.line([(4,122),(40,118),(82,122),(125,115),(176,110),(224,106)],
                    fill=(73,91,94),width=2)
    glass_draw.ellipse((159,100,197,117),outline=(42,59,66),width=3)
    glass_draw.line((178,108,179,118),fill=(42,59,66),width=2)
    glass_draw.line([(119,16),(128,81),(129,117)],fill=(79,101,105),width=2)
    glass_draw.line([(214,19),(211,83),(211,106)],fill=(75,94,96),width=2)
    image.paste(windshield,(11,12),windshield_mask(234,137,27))
    draw=ImageDraw.Draw(image)
    draw.rounded_rectangle((24,22,117,47),radius=3,fill=(26,39,57))
    korean(draw,31,26,"교내셔틀",16,(181,215,246),3)
    for pivot,joint,tip in [((42,149),(100,85),(137,47)),((216,149),(170,90),(141,46))]:
        draw.line([pivot,joint],fill=(31,40,43),width=4)
        draw.line([(pivot[0]+2,pivot[1]-5),(joint[0]+2,joint[1])],fill=(76,86,86))
        draw.line([joint,tip],fill=(43,52,55),width=4)
        draw.ellipse((pivot[0]-2,pivot[1]-2,pivot[0]+2,pivot[1]+2),fill=(41,49,51))
    korean(draw,80,157,"서울대학교",14,(63,70,79),5)
    draw.polygon([(58,183),(127,179),(198,183),(188,187),(128,184),(67,188)],fill=(66,70,71))
    draw.ellipse((122,177,134,185),fill=(113,123,124),outline=(46,55,60))
    lamp=headlamp()
    image.paste(lamp,(5,172),lamp)
    right=ImageOps.mirror(lamp)
    image.paste(right,(198,172),right)
    draw.line((7,237,249,237),fill=(162,171,169),width=2)
    draw.rounded_rectangle((108,229,148,241),radius=2,fill=(213,216,211),outline=(143,150,150))
    draw.text((128,235),"SNU",anchor="mm",font=ImageFont.load_default(size=8),fill=(64,70,71))
    return image


def rear_panel():
    image=gradient((256,256),[(0,(74,93,152)),(40,BLUE),(170,(44,70,139)),(255,(37,56,108))])
    draw=ImageDraw.Draw(image)
    draw.rounded_rectangle((14,18,242,111),radius=8,fill=INK)
    mask=Image.new("L",(220,85))
    ImageDraw.Draw(mask).rounded_rectangle((0,0,219,84),radius=5,fill=255)
    image.paste(glass(220,85),(18,22),mask)
    for y in range(38,100,10):
        draw.line((23,y,234,y),fill=(59,71,75))
    draw.rounded_rectangle((105,8,151,12),radius=2,fill=(149,59,48))
    korean(draw,80,124,"서울대학교",15,(223,229,231),4)
    for y in range(161,195,5):
        draw.line((57,y,199,y),fill=(34,50,96),width=2)
    for x in (9,225):
        draw.rounded_rectangle((x,172,x+21,226),radius=7,fill=(41,44,60))
        for y,col in [(178,(166,52,50)),(195,(187,116,56)),(210,(155,63,63))]:
            draw.rounded_rectangle((x+3,y,x+18,y+8),radius=3,fill=col)
    draw.rounded_rectangle((106,210,150,223),radius=2,fill=(219,221,215))
    draw.text((128,217),"SNU",anchor="mm",font=ImageFont.load_default(size=8),fill=(64,70,71))
    draw.rectangle((0,243,255,246),fill=(39,55,94))
    return image


def roof_panel():
    image=Image.new("RGB",(1024,256),IVORY)
    draw=ImageDraw.Draw(image)
    draw.rectangle((0,0,451,255),fill=(58,79,144))
    for y in (12,243):
        draw.line((6,y,447,y),fill=(76,94,147),width=2)
        draw.line((455,y,1018,y),fill=(200,206,204),width=2)
    # Air conditioner top; geometry samples the whole cover and its border.
    draw.rounded_rectangle((249,49,517,207),radius=12,fill=(183,190,191))
    draw.rounded_rectangle((253,53,513,203),radius=10,fill=(209,213,210))
    for cx in (320,446):
        draw.ellipse((cx-43,85,cx+43,171),fill=(152,164,163),outline=(190,198,196),width=3)
        draw.ellipse((cx-33,95,cx+33,161),fill=(96,109,112))
        for n in range(9):
            a=2*pi*n/9
            draw.pieslice((cx-24,104,cx+24,152),start=n*40,end=n*40+22,fill=(125,137,138))
            draw.line((cx,128,cx+round(36*cos(a)),128+round(36*sin(a))),fill=(168,177,177),width=2)
        for radius in (13,23,32,37):
            draw.ellipse((cx-radius,128-radius,cx+radius,128+radius),outline=(167,175,175),width=2)
        draw.ellipse((cx-5,123,cx+5,133),fill=(168,177,175))
    draw.rounded_rectangle((700,88,755,168),radius=4,fill=(199,205,202),outline=(170,179,179),width=2)
    return image


def build_atlas():
    """Return a 1024px RGB atlas. The unused middle-right swatches belong to the mesh builder."""
    atlas = Image.new("RGB",(1024,1024),"white")
    atlas.paste(side_panel(passenger=True),(0,0))    # tail → nose
    atlas.paste(side_panel(passenger=False),(0,256))  # nose → tail
    atlas.paste(front_panel(),(0,512))
    atlas.paste(rear_panel(),(256,512))
    atlas.paste(roof_panel(),(0,768))                 # tail → nose
    return atlas
