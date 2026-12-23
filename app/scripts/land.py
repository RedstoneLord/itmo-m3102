"""Рисует гряды за страницами: src/assets/land/*.svg. Запуск из app/: python3 scripts/land.py gulf quay …

Каждая гряда — силуэт шириной 3600, края сходятся: рисунок повторяется. Всё, что стоит на гряде, начинается ниже её линии —
иначе под домом или мостом видна щель. Проверить: открыть любой экран в тёмной и светлой теме на широком окне.
"""
import math, random, sys, re, os
W,H=3600,420
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','src','assets','land','')
n=lambda v:('%.1f'%v).rstrip('0').rstrip('.') or '0'
class Row:
    """Гряда: y вверх от нижнего края"""
    def __init__(s): s.out=[]; s.own=[]; s.holes=[]
    def poly(s,*pts):
        # все контуры обходим в одну сторону, иначе на перекрытиях дырки
        if sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(pts,pts[1:]+pts[:1]))>0: pts=pts[::-1]
        s.out.append('M'+'L'.join(f'{n(x)} {n(H-y)}' for x,y in pts)+'Z')
    def box(s,x,y,w,h): s.out.append(f'M{n(x)} {n(H-y)}v{n(-h)}h{n(w)}v{n(h)}z')
    def disc(s,x,y,r,ry=None):
        ry=ry or r; s.out.append(f'M{n(x-r)} {n(H-y)}a{n(r)} {n(ry)} 0 1 1 {n(2*r)} 0a{n(r)} {n(ry)} 0 1 1 {n(-2*r)} 0z')
    def dome(s,x,y,r,h): s.out.append(f'M{n(x-r)} {n(H-y)}C{n(x-r)} {n(H-y-h*.8)} {n(x-r*.5)} {n(H-y-h)} {n(x)} {n(H-y-h)}S{n(x+r)} {n(H-y-h*.8)} {n(x+r)} {n(H-y)}z')
    def line(s,w,*pts):
        """Ломаная толщиной w (силуэт)"""
        for (a,b),(c,d) in zip(pts,pts[1:]):
            l=math.hypot(c-a,d-b) or 1; X,Y=-(d-b)/l*w/2,(c-a)/l*w/2
            s.poly((a+X,b+Y),(c+X,d+Y),(c-X,d-Y),(a-X,b-Y))
    def raw(s,d): s.own.append(d)
    def mark(s,x,y,w,h,wide):
        """Щит со знаком ИТМО: тот же контур, что в src/lib/itmoMark.ts; wide — ширина знака"""
        k=wide/948; X=x+(w-wide)/2; Y=y+(h-190*k)/2-8*k
        P=lambda *pts:'M'+'L'.join(f'{n(X+a*k)} {n(H-Y-(258.5-b)*k)}' for a,b in pts)+'Z'
        def oval(a,b,rx,ry): return f'M{n(X+(a-rx)*k)} {n(H-Y-(258.5-b)*k)}a{n(rx*k)} {n(ry*k)} 0 1 1 {n(2*rx*k)} 0a{n(rx*k)} {n(ry*k)} 0 1 1 {n(-2*rx*k)} 0z'
        s.holes.append(f'M{n(x)} {n(H-y)}v{n(-h)}h{n(w)}v{n(h)}z'
            +P((0,68.5),(52,68.5),(52,258.5),(129.7,68.5),(180,68.5),(105.6,258.5),(0,258.5))+oval(206,26,26,26)+P((180,68.5),(232,68.5),(232,258.5),(180,258.5))
            +P((248,68.5),(441,68.5),(441,115),(370,115),(370,258.5),(318,258.5),(318,115),(248,115))
            +P((457,68.5),(545.5,68.5),(597,192.5),(647.5,68.5),(736,68.5),(736,258.5),(684,258.5),(684,104.5),(623.5,258.5),(570,258.5),(509,104.5),(509,258.5),(457,258.5))
            +oval(848.5,163.2,99.5,96.8)+oval(848.5,163.2,49.5,50.3))
    def sign(s,x,y,w,h,word,k):
        """Щит с прорезанными буквами"""
        font={'И':['1001','1011','1011','1101','1001'],'Т':['111','010','010','010','010'],'М':['10001','11011','10101','10001','10001'],'О':['1111','1001','1001','1001','1111'],'К':['1001','1010','1100','1010','1001'],'Р':['1111','1001','1111','1000','1000'],'Н':['1001','1001','1111','1001','1001'],'В':['1110','1001','1110','1001','1110'],'А':['1111','1001','1111','1001','1001'],'3':['1111','0001','0111','0001','1111'],'1':['01','11','01','01','01'],'0':['1111','1001','1001','1001','1111'],'2':['1111','0001','1111','1000','1111']}
        wide=sum(len(font[c][0])+1 for c in word)-1; X=x+(w-wide*k)/2; Y=y+(h-5*k)/2
        d=f'M{n(x)} {n(H-y)}v{n(-h)}h{n(w)}v{n(h)}z'
        for c in word:
            for i,row in enumerate(font[c]):
                for m in re.finditer('1+',row): d+=f'M{n(X+m.start()*k)} {n(H-Y-(4-i)*k)}v{n(-k)}h{n(len(m.group())*k)}v{n(k)}z'
            X+=(len(font[c][0])+1)*k
        s.holes.append(d)
def wave(base,parts,seed):
    r=random.Random(seed); ph=[r.random()*6.28 for _ in parts]
    return lambda x: base+sum(a*math.sin(x/W*k*2*math.pi+p) for (a,k),p in zip(parts,ph))
def ground(row,f,step=60):
    """Плавная линия через точки (Катмулл — Ром)"""
    pts=[(x,f(x)) for x in range(-step,W+2*step,step)]
    d=f'M0 {H}V{n(H-f(0))}'
    for i in range(1,len(pts)-2):
        p0,p1,p2,p3=pts[i-1:i+3]
        c1=(p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6); c2=(p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6)
        d+=f'C{n(c1[0])} {n(H-c1[1])} {n(c2[0])} {n(H-c2[1])} {n(p2[0])} {n(H-p2[1])}'
        if p2[0]>=W: break
    row.out.append(d+f'V{H}z')
def save(name,rows):
    o=f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H*3}" viewBox="0 0 {W} {H*3}"><clipPath id="c"><path d="M0 0H{W}V{H-4}H0z"/></clipPath>'
    for i,row in enumerate(rows):
        # края полос не должны просвечивать в соседнюю
        o+=f'<g clip-path="url(#c)"'+(f' transform="translate(0 {i*H})">' if i else '>')+f'<path d="{"".join(row.out)}"/>'+(f'<path d="{"".join(row.own)}"/>' if row.own else '')+''.join(f'<path fill-rule="evenodd" d="{d}"/>' for d in row.holes)+getattr(row,'extra','')+'</g>'
    o+='</svg>'
    open(OUT+name+'.svg','w').write(o); print(name,len(o))

# ---------- Петербург ----------
def isaac(r,x,y,k):
    r.box(x-44*k,y,88*k,30*k); r.poly((x-26*k,y+30*k),(x,y+42*k),(x+26*k,y+30*k))
    for s in (-1,1): r.box(x+s*36*k-5*k,y+30*k,10*k,9*k); r.dome(x+s*36*k,y+39*k,5.5*k,8*k)
    r.box(x-17*k,y+30*k,34*k,26*k); r.box(x-20*k,y+55*k,40*k,4*k); r.dome(x,y+59*k,17*k,28*k); r.box(x-4*k,y+85*k,8*k,11*k); r.dome(x,y+96*k,4*k,5*k); r.box(x-.8*k,y+100*k,1.6*k,12*k)
def fortress(r,x,y,k):
    r.box(x-70*k,y,140*k,11*k); r.box(x-30*k,y,46*k,26*k); r.poly((x-32*k,y+26*k),(x-26*k,y+33*k),(x+10*k,y+33*k),(x+16*k,y+26*k))
    r.box(x+14*k,y,17*k,40*k); r.box(x+17*k,y+40*k,11*k,13*k); r.poly((x+18*k,y+53*k),(x+22.5*k,y+128*k),(x+27*k,y+53*k)); r.disc(x+22.5*k,y+129*k,1.6*k); r.dome(x-14*k,y+33*k,5*k,9*k)
def admiralty(r,x,y,k):
    r.box(x-52*k,y,104*k,17*k); r.box(x-12*k,y,24*k,30*k); r.box(x-8*k,y+30*k,16*k,14*k); r.dome(x,y+44*k,6*k,7*k); r.poly((x-2.4*k,y+49*k),(x,y+100*k),(x+2.4*k,y+49*k))
def tower(r,x,y,h):
    w=h*.075; r.poly((x-w*.8,y),(x-w,y+h*.28),(x-w*.6,y+h*.66),(x-1,y+h*.97),(x,y+h*1.06),(x+1,y+h*.97),(x+w*.6,y+h*.66),(x+w,y+h*.28),(x+w*.8,y))
def houses(r,a,b,y,lo,hi,rnd,flues=True,roof=.5):
    x=a
    while x<b:
        w=rnd.uniform(46,104)
        if b-x-w<46: w=b-x
        h=rnd.uniform(lo,hi); r.box(x,y-2,w+.3,h+2)
        if rnd.random()<roof: t=rnd.uniform(5,10); r.poly((x-1.5,y+h),(x+7,y+h+t),(x+w-7,y+h+t),(x+w+1.5,y+h)); h+=t
        else: r.box(x-1.5,y+h,w+3,2.4)
        if flues:
            for _ in range(rnd.randint(0,2)): r.box(x+rnd.uniform(9,w-13),y+h-3,rnd.uniform(3,6),rnd.uniform(8,13))
        x+=w
def lamp(r,x,y,h):
    r.box(x-1.3,y,2.6,h*.86); r.box(x-4,y,8,5); r.poly((x-3.4,y+h*.84),(x-5,y+h*.96),(x+5,y+h*.96),(x+3.4,y+h*.84)); r.poly((x-6,y+h*.96),(x,y+h*1.05),(x+6,y+h*.96))

def quay():
    rnd=random.Random(5); far,mid,near=Row(),Row(),Row()
    far.box(0,0,W,206); houses(far,0,W,204,8,26,rnd)
    fortress(far,520,204,.82); isaac(far,1390,204,.86); admiralty(far,1080,204,.8); tower(far,2060,204,118); isaac(far,2980,204,.62); fortress(far,3340,204,.6)
    # Дворцовый мост разведён: два крыла и быки
    mid.box(0,0,W,116); mid.box(0,0,880,142); mid.box(2140,0,W-2140,142); houses(mid,0,880,140,26,46,rnd); houses(mid,2140,W,140,26,46,rnd)
    c=1510
    for s in (-1,1):
        X=lambda v:c+s*v
        mid.poly((X(640),146),(X(640),158),(X(170),166),(X(170),154))
        for v in (300,430,560): mid.poly((X(v-11),112),(X(v-8),150),(X(v-26),158),(X(v+26),158),(X(v+8),150),(X(v+11),112)) # быки
        mid.poly((X(126),110),(X(132),142),(X(150),150),(X(150),172),(X(190),172),(X(190),150),(X(200),142),(X(206),110)) # разводной бык
        mid.poly((X(176),162),(X(34),230),(X(28),222),(X(150),148))
        for k in range(1,6): mid.line(2,(X(166-k*22),165+k*10.4),(X(160-k*22),152+k*9))
        for v in range(250,640,65): mid.box(X(v)-1,156,2,20); mid.disc(X(v),177,2.6)
    near.box(0,0,W,78)
    for x in range(90,W,300): lamp(near,x,96,74)
    near.box(0,90,W,7)
    for x in range(0,W,20): near.box(x+8,76,4,16)
    near.box(0,70,W,9)
    for x in range(90,W,300): near.box(x-13,70,26,32)
    save('quay',[far,mid,near])

def roofs():
    rnd=random.Random(11); far,mid,near=Row(),Row(),Row()
    far.box(0,0,W,200); houses(far,0,W,196,8,34,rnd); isaac(far,880,200,.95); admiralty(far,1840,200,.86); fortress(far,2620,200,.8); tower(far,2280,200,110); isaac(far,3330,200,.56)
    def row(r,y,lo,hi,wlo,whi,extra):
        x=0
        while x<W:
            w=rnd.uniform(wlo,whi)
            if W-x-w<wlo*.6: w=W-x
            h=rnd.uniform(lo,hi); kind=rnd.random()
            r.box(x,0,w+.3,y+h*.45)
            if kind<.55: r.poly((x-3,y+h*.42),(x+w*.5,y+h*1.12),(x+w+3,y+h*.42)); top=lambda u:y+h*.42+h*.7*(1-abs(u*2-1))
            else: r.poly((x-3,y+h*.42),(x+w*.09,y+h*.95),(x+w*.91,y+h*.95),(x+w+3,y+h*.42)); top=lambda u:y+h*.95
            spots=rnd.sample([.2,.36,.52,.68,.82],5)
            for _ in range(rnd.randint(1,3)):
                u=spots.pop()+rnd.uniform(-.03,.03); t=top(u); s=extra; r.box(x+w*u-4*s,t-16,8*s,16+13*s); r.box(x+w*u-5.4*s,t+12*s,10.8*s,2.6*s)
            if rnd.random()<.5:
                u=spots.pop(); t=top(u); X=x+w*u; r.box(X-.8,t-4,1.6,34*extra+4)
                for k in range(3): r.box(X-9*extra+k*2,t+(19+k*6)*extra,(18-k*4)*extra,1.5)
            if kind>=.55 and rnd.random()<.6:
                X=x+w*spots.pop(); r.box(X-9*extra,y+h*.9,18*extra,14*extra); r.poly((X-11*extra,y+h*.9+13*extra),(X,y+h*.9+24*extra),(X+11*extra,y+h*.9+13*extra))
            x+=w
    row(mid,118,34,58,150,260,1.1); row(near,42,48,84,260,420,1.7)
    save('roofs',[far,mid,near])

def gulf():
    rnd=random.Random(4); far,mid,near=Row(),Row(),Row()
    shore=wave(184,[(5,3),(3,7),(2,16)],2); ground(far,shore,75)
    tower(far,1960,184,176); far.poly((1872,150),(1886,196),(1912,204),(2008,204),(2034,196),(2048,150))
    # вантовый мост ЗСД
    for c in (1180,1420):
        for s in (-1,1): far.poly((c+s*11,160),(c+s*2,276),(c+s*.4,276),(c+s*7,160))
        for k in range(1,7):
            for s in (-1,1): far.line(1.2,(c,272-k*7),(c+s*k*19,204))
    # полотно сходит на берег с обеих сторон, а не обрывается в воздухе
    deck=lambda x:203-34*(max(0,(abs(x-1300)-330)/250))**1.7
    P=[(x,deck(x)) for x in range(720,1881,20)]; far.poly(*[(x,y+2.6) for x,y in P],*[(x,y-2.6) for x,y in reversed(P)])
    [far.box(x-2,150,4,deck(x)-150) for x in range(788,1840,64) if min(abs(x-1180),abs(x-1420))>24]
    # стадион на Крестовском: чаша стоит на стилобате, мачты держат крышу
    far.poly((2436,150),(2448,192),(2672,192),(2684,150)); far.dome(2560,190,96,36)
    for s in (-1,1): far.line(2.6,(2560+s*66,196),(2560+s*104,254)); far.line(1,(2560+s*104,254),(2560+s*24,225)); far.line(1,(2560+s*104,254),(2560+s*108,190))
    # вода с яхтами
    sea=lambda x:128+4*math.sin(x/W*2*math.pi*6+1)+2.4*math.sin(x/W*2*math.pi*17)
    ground(mid,sea,45)
    for x,k in ((560,1),(1650,.74),(2270,1.16),(3190,.82)):
        y=sea(x)-3; mid.poly((x-30*k,y+13*k),(x-22*k,y-2),(x+22*k,y-2),(x+32*k,y+13*k)); mid.box(x-1,y+12*k,2,74*k); mid.poly((x+3,y+18*k),(x+3,y+84*k),(x+30*k,y+18*k)); mid.poly((x-3,y+18*k),(x-3,y+72*k),(x-22*k,y+18*k))
    dune=wave(76,[(20,3),(9,7)],9); ground(near,dune)
    for c in (300,900,1310,2040,2660,3260):
        for _ in range(26):
            x=c+rnd.gauss(0,56); h=rnd.uniform(26,62); b=rnd.uniform(3,20); y=dune(x)-3; near.poly((x-1.4,y),(x+b*.4,y+h*.62),(x+b,y+h),(x+b*.4+1.7,y+h*.6),(x+1.6,y))
            if rnd.random()<.3: near.disc(x+b*.55,y+h*.78,1.9,6)
    save('gulf',[far,mid,near])

def space():
    rnd=random.Random(8); far,mid,near=Row(),Row(),Row()
    pts=[(0,0)]; x=0; base=wave(186,[(24,3),(10,8)],6)
    f0=base(0)
    while x<W-30: pts.append((x,base(x)+rnd.uniform(-7,9) if x else f0)); x+=rnd.uniform(26,58)
    far.poly(*pts,(W,f0),(W,0))
    # Земля восходит, у неё тонкая орбита
    far.extra=f'<circle cx="2240" cy="{H-276}" r="62" fill-opacity=".5"/><path d="M2240 {H-338}a62 62 0 0 1 0 124c34 -18 44 -40 44 -62s-10 -44 -44 -62z"/><ellipse cx="2240" cy="{H-276}" rx="112" ry="17" transform="rotate(-16 2240 {H-276})" fill="none" stroke="#000" stroke-width="2"/>'
    f=wave(136,[(13,3),(6,7)],2); ground(mid,f)
    def domeb(x,r): y=f(x)-5; mid.dome(x,y,r,r*.86); mid.box(x-r-4,y-6,2*r+8,9); mid.box(x+r,y-4,30,11)
    domeb(640,52); domeb(752,30); mid.box(560,f(560)-6,34,34); mid.box(568,f(560)+26,3,30)
    x=1380; y=f(x)-4  # ракета
    mid.raw(f'M{x-15} {H-y-14}v-56c0 -28 9 -44 15 -54c6 10 15 26 15 54v56z'); mid.poly((x-14,y+38),(x-28,y+2),(x-24,y),(x-12,y+16)); mid.poly((x+14,y+38),(x+28,y+2),(x+24,y),(x+12,y+16)); mid.box(x+40,y-4,5,112); mid.box(x+15,y+76,28,3); mid.box(x+15,y+44,28,3)
    x=2680; y=f(x); mid.raw(f'M{x-34} {H-y-54}a38 38 0 0 0 62 -28z'); mid.poly((x-12,y-4),(x-4,y+52),(x+4,y+52),(x+12,y-4)); mid.line(2,(x-4,y+60),(x-22,y+92)); mid.disc(x-23,y+93,3)
    for k in range(3): X=3040+k*66; Y=f(X); mid.poly((X-24,Y+12),(X-12,Y+40),(X+30,Y+40),(X+18,Y+12)); mid.poly((X-6,Y-6),(X+1,Y+16),(X+4,Y+16),(X+11,Y-6))
    # ближняя гряда: края кратеров
    g=wave(80,[(16,2),(8,5)],3)
    craters=[(260,120),(760,70),(1230,150),(1820,90),(2300,130),(2790,64),(3260,140)]
    def rim(x):
        h=g(x)
        for c,r in craters:
            u=(x-c)/r
            if abs(u)<1.9: h+=r*.17*(math.exp(-((abs(u)-1)/.28)**2)*1.4-(1 if abs(u)<1 else 0)*(1-u*u)*1.1)
        return h
    ground(near,rim,24)
    # флаг ИТМО
    X=1830; Y=rim(X)-3; near.box(X,Y,2.4,128); near.mark(X+2,Y+96,66,30,54)
    save('space',[far,mid,near])

def deep():
    rnd=random.Random(3); far,mid,near=Row(),Row(),Row()
    f=wave(190,[(26,2),(14,5),(5,13)],8); ground(far,f)
    # кит и стая рыб
    far.raw(f'M1180 {H-300}c40 -40 150 -46 214 -14c18 9 34 12 50 4c-3 -14 -16 -20 -30 -22c22 -4 38 2 44 14c12 -8 28 -8 42 2c-16 0 -28 8 -34 22c-12 22 -40 30 -72 30c-70 8 -150 8 -190 -12c-14 -7 -24 -14 -24 -24z'); far.raw(f'M1262 {H-270}h42q4 22 -6 44q-32 -16 -36 -44z')
    for k in range(15): x=2410+(k%5)*38+(k//5)*17+rnd.uniform(-8,8); y=276+(k//5)*17+rnd.uniform(-5,5); far.disc(x,y,8,3); far.poly((x+6,y),(x+13,y+4),(x+13,y-4))
    g=wave(132,[(15,3),(7,6)],5); ground(mid,g)
    # затонувший корабль
    x=1900; y=g(x)-10
    mid.poly((x-150,y+70),(x-120,y+6),(x-90,y-10),(x+110,y-10),(x+150,y+16),(x+168,y+76),(x+120,y+74),(x+112,y+46),(x-90,y+38),(x-104,y+66)); mid.line(5,(x-30,y+36),(x-52,y+168)); mid.line(3,(x-78,y+116),(x-6,y+126)); mid.line(3,(x-66,y+142),(x-24,y+148)); mid.line(4,(x+60,y+36),(x+70,y+106)); mid.line(3,(x-150,y+66),(x-212,y+90)); mid.line(1.4,(x-50,y+160),(x-150,y+68)); mid.line(1.4,(x-50,y+160),(x+112,y+60))
    def kelp(r,x,y,h,w,seed):
        q=random.Random(seed); p=q.random()*6; X=lambda t:x+math.sin(t*4+p)*9*t*(h/90)
        r.poly(*[(X(t/8)-w*(1-t/9),y+h*t/8) for t in range(9)],*[(X(t/8)+w*(1-t/9),y+h*t/8) for t in range(8,-1,-1)])
        for t in range(1,8):
            s=1 if t%2 else -1; a=X(t/8); b=y+h*t/8; l=h*.19*(1.1-t/11); r.raw(f'M{n(a)} {n(H-b)}q{n(s*l*.1)} {n(-l*.7)} {n(s*l*.7)} {n(-l*1.1)}q{n(0)} {n(l*.8)} {n(-s*l*.7)} {n(l*1.1+3)}z')
    for c in (330,1060,2700,3380):
        for k in range(5): X=c+k*24+rnd.uniform(-7,7); kelp(mid,X,g(X)-4,rnd.uniform(56,118),1.8,c+k)
    d=wave(76,[(18,3),(8,5)],1); ground(near,d)
    def coral(x,h,seed):
        q=random.Random(seed); y=d(x)-4
        def limb(a,b,ang,l,w,deep):
            c,e=a+math.sin(ang)*l,b+math.cos(ang)*l; near.line(w,(a,b),(c,e)); near.disc(c,e,w*.5)
            if deep:
                for s in (-1,1): limb(c,e,ang+s*q.uniform(.3,.6),l*q.uniform(.66,.84),w*.74,deep-1)
        for a in (-.62,-.18,.24,.7): limb(x,y,a+q.uniform(-.08,.08),h*q.uniform(.26,.36),h*.075,2)
    for i,(x,h) in enumerate(((240,96),(980,74),(1600,104),(2420,84),(3080,100))): coral(x,h,i+4)
    for x in (330,1090,2300,3180):
        for k,h in enumerate((30,44,24)): near.box(x+k*14,d(x)-6,11,h); near.disc(x+k*14+5.5,d(x)-6+h,5.5,2.4)
    for c in (620,1960,2800):
        for k in range(3): X=c+k*24; kelp(near,X,d(X)-4,rnd.uniform(70,124),2.2,c+k)
    save('deep',[far,mid,near])

def retro():
    rnd=random.Random(2); far,mid,near=Row(),Row(),Row()
    # горы гранями и солнце полосами
    pts=[(0,0),(0,206)]; x=0; up=True
    while x<W-90: x+=rnd.uniform(44,88); up=not up; far_h=196+(rnd.uniform(14,52) if up else rnd.uniform(-10,8)) if abs(x-2010)>190 else 190+(rnd.uniform(0,9) if up else -6); pts.append((x,far_h))
    far.poly(*pts,(W,206),(W,0))
    c,r,y0=2010,98,304
    y=r; gap=5; 
    band=[(18,98),(4,13),(-12,-1),(-29,-17),(-48,-34),(-68,-54),(-90,-76)]
    for lo,hi in band:
        steps=[lo+(hi-lo)*(1-math.cos(k/20*math.pi/1))/2 for k in range(21)]; w=lambda v:math.sqrt(max(0,r*r-v*v)); far.poly(*[(c-w(v),y0+v) for v in steps],*[(c+w(v),y0+v) for v in reversed(steps)])
    mid.box(0,0,W,146); houses(mid,0,W,144,10,46,rnd,roof=.1); tower(mid,1640,144,150); isaac(mid,900,144,.9); fortress(mid,2560,144,.78); admiralty(mid,3200,144,.8); tower(mid,240,144,86)
    near.box(0,0,W,74); near.box(0,70,W,7)
    def palm(x,h,b,s):
        top=(x+b,74+h)
        P=[(x+b*(t/8)**2,72+h*t/8) for t in range(9)]; near.poly(*[(a-3.6+t*.2,e) for t,(a,e) in enumerate(P)],*[(a+3.6-t*.2,e) for t,(a,e) in reversed(list(enumerate(P)))])
        for k in range(9):
            a=-.35+k/8*(math.pi+.7); R=s*(.9+.2*rnd.random()); D=s*(.34+.32*abs(math.cos(a)))
            tip=(top[0]+math.cos(a)*R,top[1]+math.sin(a)*R*.75-D); m=(top[0]+math.cos(a)*R*.55,top[1]+math.sin(a)*R*.75+s*.12)
            near.raw(f'M{n(top[0])} {n(H-top[1])}Q{n(m[0])} {n(H-m[1]-5)} {n(tip[0])} {n(H-tip[1])}Q{n(m[0])} {n(H-m[1]+s*.2)} {n(top[0])} {n(H-top[1])}z')
    for x,h,b,s in ((210,150,16,58),(300,104,-14,46),(1130,128,18,54),(1770,96,-12,44),(1850,146,14,58),(2520,120,-16,52),(3120,152,16,60),(3215,100,-10,46)): palm(x,h,b,s)
    # вывеска
    x=1430; near.box(x-34,70,4,60); near.box(x+30,70,4,60); near.mark(x-60,124,120,50,98); near.box(x-38,102,76,16)
    save('retro',[far,mid,near])

def pixel():
    rnd=random.Random(6); far,mid,near=Row(),Row(),Row(); C=12
    q=lambda v,s=C:round(v/s)*s
    def steps(r,f,s=C):
        d=f'M0 {H}'; y=None; run=0
        for x in range(0,W,s):
            v=q(f(x+s/2),s)
            if v!=y: d+=f'H{x}V{H-v}' if x else f'V{H-v}'; y=v
        r.raw(d+f'H{W}V{H}z')
    def art(r,x,y,rows,s):
        for i,line in enumerate(reversed(rows)):
            for m in re.finditer('#+',line): r.box(x+m.start()*s,y+i*s-.2,len(m.group())*s,s+.4)
    peak=lambda x,k,p:1-4*abs(((x/W*k+p)%1)-.5)
    steps(far,lambda x:196+30*peak(x,7,.2)+18*peak(x,17,.6))
    cloud=['   ####   ','  ####### ',' #########','##########']
    for x,y in ((300,312),(1310,336),(2050,300),(3010,330)): art(far,x,y,cloud,C)
    f=wave(136,[(17,4),(7,9)],2); steps(mid,f)
    pine=['   #   ','  ###  ','  ###  ',' ##### ','  ###  ',' ##### ','#######','   #   ','   #   ']
    for x in (90,190,620,700,1500,1590,2210,2900,2980,3380): X=q(x); art(mid,X,q(f(X+24))-6,pine,8)
    # корпус ИТМО с флагом
    X=1068; Y=q(f(X+90)); mid.box(X-60,Y-14,300,62); mid.box(X+36,Y-14,108,86); mid.box(X+86,Y+66,6,54); mid.box(X+92,Y+90,48,30)
    g=wave(74,[(18,3),(8,7)],7); steps(near,g)
    tree=['  ####  ',' ###### ','########','########',' ###### ','   ##   ','   ##   ','   ##   ']
    for x in (240,840,1720,2520,3300): X=q(x); art(near,X,q(g(X+44))-6,tree,11)
    # блоки и монеты
    for k,c in enumerate('ИТМО'): near.sign(1980+k*46,196,40,40,c,5)
    for k in range(3): near.box(2700+k*48,204,12,30); near.box(2694+k*48,210,24,18)
    save('pixel',[far,mid,near])

def gear(r,x,y,R,teeth,turn=0.):
    """Шестерня с прорезями: отдельным контуром, evenodd"""
    P=[]
    for t in range(teeth):
        for f,k in ((-.32,1),(-.2,1.17),(.2,1.17),(.32,1)):
            a=(t+f)/teeth*2*math.pi+turn; P.append((x+math.cos(a)*R*k,y+math.sin(a)*R*k))
    d='M'+'L'.join(f'{n(a)} {n(H-b)}' for a,b in P)+'Z'
    for k in range(5):
        a=[(k+.12)/5*2*math.pi+turn,(k+.88)/5*2*math.pi+turn]; lo,hi=R*.32,R*.74
        q=[(x+math.cos(v)*l,y+math.sin(v)*l) for v,l in ((a[0]+.22,lo),(a[0],hi),((a[0]+a[1])/2,hi*1.06),(a[1],hi),(a[1]-.22,lo))]
        d+='M'+'L'.join(f'{n(u)} {n(H-v)}' for u,v in q)+'Z'
    r.holes.append(d+f'M{n(x-R*.12)} {n(H-y)}a{n(R*.12)} {n(R*.12)} 0 1 0 {n(R*.24)} 0a{n(R*.12)} {n(R*.12)} 0 1 0 {n(-R*.24)} 0z')
def rope(r,a,b,sag,w=1.6):
    """Провис провода"""
    m=((a[0]+b[0])/2,(a[1]+b[1])/2-sag*2)
    r.raw(f'M{n(a[0])} {n(H-a[1])}Q{n(m[0])} {n(H-m[1])} {n(b[0])} {n(H-b[1])}v{n(w)}Q{n(m[0])} {n(H-m[1]+w)} {n(a[0])} {n(H-a[1]+w)}z')

def cyber():
    rnd=random.Random(12); far,mid,near=Row(),Row(),Row()
    def city(r,y,lo,hi,wlo,whi,skip=()):
        x=0
        while x<W:
            w=min(rnd.uniform(wlo,whi),W-x)
            if w<wlo*.6: r.box(x,0,w,y+lo*.6); break
            h=rnd.uniform(lo,hi); mid_=x+w/2
            if any(abs(mid_-c)<d for c,d in skip): h=lo*.5
            r.box(x,0,w+.3,y+h*.42); kind=rnd.random(); a=rnd.uniform(.04,.14)*w
            if kind<.34: r.poly((x+a,y),(x+a,y+h),(x+w-a,y+h*.86),(x+w-a,y))
            elif kind<.62:
                r.box(x+a,y,w-2*a,h*.74); r.box(x+w*.24,y,w*.52,h*.9); r.box(x+w*.38,y,w*.24,h)
            elif kind<.82: r.poly((x+a,y),(x+a*1.6,y+h*.9),(x+w*.36,y+h),(x+w*.64,y+h),(x+w-a*1.6,y+h*.9),(x+w-a,y))
            else: r.box(x+a,y,w-2*a,h); r.box(x+a-4,y+h*.7,w-2*a+8,5); r.box(x+a-4,y+h*.84,w-2*a+8,5)
            if rnd.random()<.5: u=mid_+rnd.uniform(-.12,.12)*w; r.box(u-1,y+h*.8,2,h*.2+rnd.uniform(14,34)); r.box(u-6,y+h+rnd.uniform(3,9),12,1.6)
            x+=w+(rnd.uniform(0,10) if rnd.random()<.4 else 0)
    far.box(0,0,W,190); city(far,184,18,86,40,84,((1960,90),(1345,130),(2614,130))); tower(far,1960,186,176)
    for x in (620,2740): far.raw(f'M{x-34} {H-330}q34 -13 68 0l-10 7h-48z')
    mid.box(0,0,W,152); city(mid,140,14,88,70,150,((1345,150),(2614,150)))
    mid.box(1290,100,8,112); mid.box(1392,100,8,112); mid.mark(1264,208,162,58,132)
    mid.box(2560,100,8,112); mid.box(2660,100,8,112); mid.sign(2540,206,148,46,'М3102',5.4)
    # монорельс
    mid.box(0,150,W,5); [mid.box(x,100,8,52) for x in range(60,W,240)]
    for k in range(4): mid.raw(f'M{1700+k*78} {H-157}v-17q0 -5 5 -5h{64 if k<3 else 50}{"q5 0 5 5v17z" if k<3 else "q12 3 20 22z"}')
    # крыши: парапет, кондиционеры, антенны, провода
    near.box(0,0,W,72); near.box(0,68,W,6)
    P=[]
    for i,x in enumerate(range(130,W,450)):
        h=rnd.uniform(84,128); near.box(x-2,70,4,h); P.append((x,70+h)); near.box(x-15,70+h*.82,30,2.6); near.box(x-10,70+h*.68,20,2.4)
        near.box(x+60,70,64,30); near.box(x+66,70,52,36); near.box(x+88,104,8,8); near.disc(x+92,113,12,2.6); near.box(x+170,70,30,48); near.poly((x+164,118),(x+185,130),(x+206,118))
        if i%2: near.box(x+262,70,3,48); near.raw(f'M{x+246} {H-132}a26 26 0 0 0 36 24l-7 -17z'); near.line(1.6,(x+268,120),(x+277,134))
    P=[(P[-1][0]-W,P[-1][1])]+P+[(P[0][0]+W,P[0][1])] # провода не рвутся на стыке
    for a,b in zip(P,P[1:]): rope(near,a,b,17); rope(near,(a[0]-13,a[1]-20),(b[0]+13,b[1]-20),21)
    save('cyber',[far,mid,near])

def steam():
    rnd=random.Random(9); far,mid,near=Row(),Row(),Row()
    def stack(r,x,y,h,w): r.poly((x-w*.62,y),(x-w*.42,y+h),(x+w*.42,y+h),(x+w*.62,y)); r.box(x-w*.58,y+h-5,w*1.16,5)
    def puff(r,x,y,k):
        for t in range(6): r.disc(x+t*11*k+t*t*1.4*k,y+t*8*k,(4+t*2.5)*k)
    far.box(0,0,W,200); houses(far,0,W,198,8,30,rnd); isaac(far,1240,200,.9); admiralty(far,2760,200,.8); fortress(far,420,200,.72)
    for x,h in ((160,86),(760,104),(880,74),(1720,96),(1800,70),(2380,108),(3080,84),(3180,104),(3480,72)): stack(far,x,198,h,15); puff(far,x+4,200+h,.8)
    # дирижабль
    x,y=2080,330; far.raw(f'M{x-112} {H-y}c22 -44 176 -46 214 -4l22 -16v40l-22 -12c-40 38 -190 34 -214 -8z'); far.box(x-34,y-54,70,13); far.line(1.5,(x-30,y-42),(x-40,y-26)); far.line(1.5,(x+32,y-42),(x+44,y-26))
    mid.box(0,0,W,126)
    x=0
    while x<W:
        w=min(rnd.uniform(170,300),W-x); h=rnd.uniform(26,46)
        if w<90: mid.box(x,0,w,150); break
        mid.box(x,0,w+.3,124+h)
        if rnd.random()<.6:
            c=max(3,int(w/46)); s=w/c
            for k in range(c): mid.poly((x+k*s,122+h),(x+k*s+s*.92,122+h+21),(x+(k+1)*s,122+h))
        else: mid.poly((x-3,122+h),(x+w*.12,122+h+22),(x+w*.88,122+h+22),(x+w+3,122+h))
        for u in ((.2,.72) if rnd.random()<.5 else (.44,)):
            q=rnd.uniform(46,92)
            if any(-150<x+w*u-c<60 for c in (1460,3300)): continue # дым не закрывает часы
            stack(mid,x+w*u,122+h,q,18)
            if rnd.random()<.6: puff(mid,x+w*u+4,124+h+q,1.05)
        x+=w
    # часы
    for x in (1460,3300):
        mid.box(x-27,110,54,92); mid.box(x-27,253,54,8); mid.box(x-32,256,64,6); mid.box(x-32,196,64,5); mid.dome(x,262,25,24); mid.box(x-1.2,284,2.4,26)
        mid.holes.append(f'M{x-27} {H-200}v-54h54v54zM{x-20} {H-228}a20 20 0 1 0 40 0a20 20 0 1 0 -40 0zM{x-1.5} {H-227}v-15h3v12l9 6l-2 3z')
    # трубы, вентили, шестерни
    near.box(0,0,W,58); near.box(0,72,W,15); [near.box(x,68,14,23) for x in range(40,W,225)]
    for i,x in enumerate(range(130,W,450)):
        gear(near,x,96,46,18,.1); gear(near,x+66,122,25,10,.18); gear(near,x+24,152,20,8,.3) if i%2 else None
        X=x+210; near.box(X-5,80,10,62); near.box(X-9,100,18,5); near.raw(f'M{X-5} {H-140}q0 -22 22 -22h52q22 0 22 22v64h-10v-62q0 -14 -14 -14h-46q-16 0 -16 14z'); near.box(X+41.5,152,4,14); near.holes.append(f'M{X+28.5} {H-178}a15 15 0 1 0 30 0a15 15 0 1 0 -30 0zM{X+32.5} {H-178}a11 11 0 1 1 22 0a11 11 0 1 1 -22 0z'); near.line(2,(X+43.5,178),(X+50,185)); near.box(X+86,96,16,5)
    save('steam',[far,mid,near])

def anime():
    rnd=random.Random(21); far,mid,near=Row(),Row(),Row()
    far.box(0,0,W,196); houses(far,1500,2300,194,3,12,rnd,flues=False); isaac(far,1700,194,.5); fortress(far,2060,194,.44); tower(far,1880,194,74)
    def cloud(c,wide,tall,seed):
        q=random.Random(seed)
        for k in range(int(wide/11)):
            u=(k+q.random())/int(wide/11)*2-1; top=tall*(1-abs(u)**1.5)*q.uniform(.55,1); R=q.uniform(.12,.2)*tall+8*(1-abs(u)); far.disc(c+u*wide*.5,188+top,R)
    def heap(c,wide,tall): far.poly(*[(c+wide*.46*k/12,186+tall*.74*(1-abs(k/12)**1.5)) for k in range(-12,13)])
    for c,w,t in ((560,560,132),(2840,680,150),(1240,300,46),(3520,150,40),(70,120,40),(2260,260,40)): heap(c,w,t)
    cloud(560,560,132,1); cloud(2840,680,150,2); cloud(1240,300,46,3); cloud(3520,150,40,4); cloud(70,120,40,4); cloud(2260,260,40,6)
    # путь по воде, столбы, электричка у станции
    mid.box(0,0,W,120); mid.box(0,132,W,5); [mid.box(x,116,4,18) for x in range(12,W,40)]
    P=[]
    for x in range(120,W,360): mid.box(x-2.4,118,4.8,136); mid.box(x-19,238,38,3); mid.box(x-14,224,28,2.6); [mid.box(x+s*16-1.5,240,3,6) for s in (-1,1)]; P.append(x)
    for a in [P[0]-360]+P: rope(mid,(a-16,245),(a+344,245),13); rope(mid,(a+16,245),(a+376,245),13); rope(mid,(a,225),(a+360,225),10)
    x0=1330
    for k in range(4):
        x=x0+k*158; mid.holes.append(f'M{x} {H-141}v{-34 if 0<k else -24}q{"0 -6 6 -6" if k else "2 -14 16 -16"}h{140 if 0<k<3 else 130}q{"6 0 6 6v34" if k<3 else "14 2 16 16v24"}z'+''.join(f'M{x+20+i*24} {H-158}v-13h16v13z' for i in range(5)))
        for i in (22,46,104,128): mid.disc(x+i,140,5)
    x=2300; mid.box(x-10,134,330,12); [mid.box(x+k*42,116,6,22) for k in range(8)]; mid.box(x+20,140,4,66); mid.box(x+118,140,4,66); mid.poly((x+4,204),(x+14,218),(x+128,218),(x+138,204)); mid.box(x+36,158,68,4); mid.box(x+44,142,3,18); mid.box(x+92,142,3,18); mid.disc(x+88,167,6,7); mid.disc(x+83,177,4.4); mid.box(x+176,140,4,40); mid.box(x+276,140,4,40); mid.sign(x+164,172,130,38,'КРОНВА',4)
    f=wave(80,[(13,3),(6,7)],5); ground(near,f)
    for _ in range(420):
        x=rnd.uniform(0,W); h=rnd.uniform(9,21); b=rnd.uniform(-1,7); y=f(x)-4; near.poly((x-1.7,y),(x+b,y+h),(x+1.7,y))
    def sakura(x,k,seed):
        q=random.Random(seed); y=f(x)-5
        near.poly((x-13*k,y),(x-6*k,y+22*k),(x-8*k,y+92*k),(x+4*k,y+92*k),(x+7*k,y+22*k),(x+15*k,y)); near.line(8*k,(x,y+64*k),(x+36*k,y+112*k)); near.line(7*k,(x-3*k,y+76*k),(x-42*k,y+118*k))
        for a,b,R in ((-58,128,33),(-24,152,40),(18,160,42),(56,132,34),(-2,122,30),(84,112,20),(-88,112,20)):
            near.disc(x+a*k,y+b*k,R*k)
            for _ in range(15): t=q.random()*6.28; near.disc(x+a*k+math.cos(t)*R*k,y+b*k+math.sin(t)*R*k,q.uniform(4,9)*k)
        for _ in range(9): px,py=x+q.uniform(-260,-90)*k,y+q.uniform(30,170)*k; near.disc(px,py,4,2.1)
    for x,k,sd in ((430,1.02,1),(1190,.78,2),(2020,1.1,3),(2920,.86,4)): sakura(x,k,sd)
    save('anime',[far,mid,near])

def hills():
    rnd=random.Random(14); far,mid,near=Row(),Row(),Row()
    def spruce(r,x,y,h):
        # нижние лапы лежат на склоне: щель под ними читалась пунктиром вдоль всей гряды
        y-=h*.1
        for lo,w in ((0,.27),(.62,.15)) if h<18 else ((0,.27),(.34,.21),(.62,.14)): r.poly((x-w*h,y+lo*h),(x,y+min(1,lo+.55)*h),(x+w*h,y+lo*h))
    def wood(r,f,spots,lo,hi):
        for c,half in spots:
            x=c-half
            while x<c+half:
                k=1-abs((x-c)/half)**2.2; h=lo+(hi-lo)*k*rnd.uniform(.5,1); spruce(r,x,f(x),h); x+=h*rnd.uniform(.34,.6)/(.45+.55*k)
    a=wave(196,[(22,3),(16,5),(5,11)],14); ground(far,a,45); wood(far,a,((150,120),(1090,150),(1560,110),(2560,210),(3260,90)),8,17)
    b=wave(140,[(20,3),(17,5),(4,12)],23); ground(mid,b,45); wood(mid,b,((400,170),(1290,140),(2080,120),(2900,190)),16,36)
    c=wave(78,[(26,3),(15,5),(4,11)],31); ground(near,c,45); wood(near,c,((820,130),(1800,90),(2420,150),(3480,70)),30,66)
    save('hills',[far,mid,near])

def plain():
    far,mid,near=Row(),Row(),Row()
    f=wave(196,[(30,2),(12,5)],4); ground(far,f,90); far.disc(2440,268,66)
    g=wave(134,[(22,3),(8,5)],7); ground(mid,g,90)
    for x in (720,2960):
        y=g(x)-4; mid.box(x-34,y-30,68,70); mid.poly((x-46,y+38),(x,y+72),(x+46,y+38)); mid.box(x+16,y+48,10,34)
    for x in (900,948,990,1940,1990,3160): y=g(x)-4; h=52+(x*7)%30; mid.poly((x-15,y),(x,y+h),(x+15,y))
    k=wave(80,[(19,3),(6,7)],2); ground(near,k,90)
    for x in (320,1420,2360,3300):
        y=k(x)-5; near.box(x-3,y,6,110); near.disc(x-22,y+118,32); near.disc(x+24,y+108,27); near.disc(x+4,y+150,36)
    save('plain',[far,mid,near])
if __name__=='__main__':
    for name in sys.argv[1:]: globals()[name]()
