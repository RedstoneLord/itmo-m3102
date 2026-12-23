import type { SceneView } from './views/view';

/**
 * Рисунок сцены главной на видеокарте: здесь — общее для всех видов (небо, северное сияние, город, свет на земле, снег, круг света
 * от фонаря), а даль и земля — у каждого вида свои (views/). Вид задаёт четыре функции:
 *   brim(p) — насколько земля выше своей линии: трава, снег на парапете;
 *   hole(p) — просвет в ней: арка моста; distant(p,c,fog) — всё между небом и ближней землёй; soil(p,d,sl,drifts,fine) — цвет земли на глубине d под кромкой.
 * Единица — «пиксель рисунка» (LAND в lib/landscape.ts), начало — под серединой, у нижнего края холмов.
 */
export const VERTEX = `#version 300 es
in vec2 at;
void main(){gl_Position=vec4(at,0.,1.);}`;

const COMMON = `#version 300 es
precision highp float;
uniform vec2 uRes;uniform float uPx,uBase,uTime,uSeed,uNight,uSnow,uDim,uLampOn,uPhase,uAurora,uTop,uBare,uGold,uDay,uAwake,uCityZoom,uHorizon,uTower,uHour,uUp;
uniform sampler2D uLand,uCity,uArt;
uniform vec4 uGrid,uCityBox,uWords,uArtBox;
uniform vec3 uSun,uMoon,uSkyTop,uSkyMid,uSkyLow,uLight,uAir,uGround,uA,uB,uPage;
uniform vec2 uLamp,uDrift,uFoot;
uniform vec4 uRise,uSpot;
out vec4 color;
/* 0 — день, 1 — солнце село: горят окна, фонари и подсветка */
float dusk;
/* Клетка рисунка (вид «Пиксели»), px рисунка; 0 — рисунок гладкий */
float cell;

const vec3 WARM=vec3(1.,.56,.2);
float hash(float n){return fract(sin(n*127.1)*43758.5453);}
float hash2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
/* Порог упорядоченного растра 4×4: им растворяются клетки */
float bayer(vec2 g){ivec2 i=ivec2(floor(g))&3;int a=(i.x^i.y),v=((a&1)<<3)|((i.y&1)<<2)|((a&2))|((i.y&2)>>1);return(float(v)+.5)/16.;}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+17.3;a*=.5;}return s;}

float ridge(float x,int i){float u=clamp((x+uGrid.x)/uGrid.y,0.,uGrid.z-1.01);int k=int(u);
  return mix(texelFetch(uLand,ivec2(k,0),0)[i],texelFetch(uLand,ivec2(k+1,0),0)[i],u-float(k));}

vec3 aurora(vec2 p){
  vec3 c=vec3(0.);
  for(float i=0.;i<3.;i++){
    float wave=fbm(vec2(p.x*.0021+i*5.1+uTime*.012,uTime*.021+i*3.))*2.-1.;
    float d=p.y-(330.+i*62.+wave*190.);
    float fold=noise(vec2(p.x*.011+wave*4.,uTime*.05+i*2.));
    float ray=pow(noise(vec2(p.x*.044+wave*9.,uTime*.16+i*7.))*.75+noise(vec2(p.x*.13+wave*20.,uTime*.22))*.35,1.5)*1.7+.1;
    float up=d>0.?exp(-d/(40.+120.*fold)):exp(d/6.);
    float power=smoothstep(.3,.72,noise(vec2(p.x*.0024-uTime*.017+i*4.7,i*2.3+uSeed)));
    c+=mix(uA,uB,smoothstep(20.,190.,d))*(up+.7*exp(-abs(d)/7.))*ray*power*(1.-i*.2);
  }
  return c;
}

vec3 sky(vec2 p,float horizon){
  float t=clamp((p.y-horizon)/(uTop-horizon),0.,1.);
  vec3 c=mix(uSkyLow,uSkyMid,smoothstep(0.,.4,t));
  c=mix(c,uSkyTop,smoothstep(.3,1.,t));
  float quiet=mix(1.,.42,smoothstep(uWords.x+90.,uWords.x-160.,p.x)*smoothstep(uWords.y-50.,uWords.y+40.,p.y));
  if(uNight>0.){
    vec2 g=floor(p/11.),q=fract(p/11.)-.5;float s=hash2(g);
    if(s>.93){vec2 o=vec2(hash(s*91.),hash(s*47.))-.5;float tw=.55+.45*sin(uTime*(1.+3.*hash(s*13.))+s*90.);
      c+=vec3(.8,.88,1.)*smoothstep(.11,.0,length(q-o*.7))*tw*uNight*smoothstep(.05,.4,t)*(s>.985?1.6:.5);}
    if(uAurora>0.)c+=aurora(p)*uAurora*uNight*quiet;
  }
  /* солнце: диск, ореол и полоса света вдоль горизонта */
  vec2 d=p-uSun.xy;float r=length(d);
  c+=uLight*uSun.z*(.62*exp(-r/50.)+.24*exp(-r/200.))+uLight*uSun.z*.3*exp(-abs(p.y-horizon-10.)/48.)*exp(-abs(d.x)/380.);
  c=mix(c,mix(vec3(1.5,1.32,1.),uLight*2.2+.3,.35),smoothstep(.8/uPx,-.8/uPx,r-30.)*uSun.z);
  if(uMoon.z>0.){
    vec2 m=(p-uMoon.xy)/25.;float mr=length(m);
    c+=vec3(.42,.5,.8)*uMoon.z*(.26*exp(-mr*1.1)+.1*exp(-mr*.26))*quiet;
    if(mr<1.05){
      float edge=cos(6.2832*uPhase)*sqrt(max(0.,1.-m.y*m.y));
      float lit=uPhase<.5?smoothstep(-.09,.09,m.x-edge):smoothstep(-.09,.09,-m.x-edge);
      float spots=.8+.2*smoothstep(.35,.65,fbm(m*2.1+4.));
      c=mix(c,mix(c*1.15,vec3(.94,.93,.86)*spots,lit),smoothstep(1.02,.98,mr)*uMoon.z);
    }
  }
  /* перистые облака: ловят цвет зари */
  float cloud=smoothstep(.5,.86,fbm(vec2(p.x*.0034+uTime*.004+uSeed,p.y*.017-p.x*.0007)));
  c=mix(c,mix(uSkyLow,uLight,.4)*.92,cloud*.4*quiet*smoothstep(.02,.16,t)*smoothstep(1.,.45,t)*(1.-uNight*.75));
  return c;
}

/* Город: каналы — огни, подсветка, освещённость, форма (cityDrawing.ts) */
vec4 cityAt(vec2 w){
  vec2 q=w/uCityBox.zw;
  if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return vec4(0.);
  vec4 t=texture(uCity,vec2(q.x,1.-q.y));
  return vec4(t.rgb/max(t.a,.004),t.a);
}
/* Свои цвета зданий: охра, бирюза Зимнего, жёлтое Адмиралтейство, кирпич Спаса */
vec3 paint(vec2 w){
  float x=w.x;
  if(x<128.5)return w.y<10.?vec3(.62,.36,.26):vec3(.96,.74,.36);
  if(x<254.)return vec3(.9,.68,.54);
  x-=30.;
  if(x>283.&&x<317.)return vec3(.62,.66,.62);
  if(x>=317.)x-=16.;
  if(x<270.)return vec3(.34,.62,.74);
  if(x<283.)return vec3(.78,.27,.16);
  if(x>303.&&x<380.)return vec3(.74,.64,.6);
  if(x>382.&&x<460.)return vec3(1.,.74,.26);
  if(x>464.&&x<584.)return vec3(.36,.74,.62);
  if(x>705.&&x<757.)return vec3(.78,.28,.18);
  float h=hash(floor(x/21.));
  return h<.3?vec3(.86,.62,.42):h<.55?vec3(.74,.5,.42):h<.8?vec3(.8,.74,.6):vec3(.5,.62,.64);
}
/* Лахта Центр: пять закрученных граней. Стоит в просвете над Дворцовым мостом — там небо открыто. q — от середины подножия, y — доля высоты */
const float TOWER=331.;
float towerHalf(float v){return 8.8*(1.-pow(clamp(v,0.,1.),1.35))*(.86+.24*smoothstep(0.,.3,v))+.42;}
vec3 glass(vec2 q,vec3 fog,float from,float zoom){
  float v=q.y,wide=towerHalf(v),u=clamp(q.x/wide,-1.,1.),side=(asin(u)+v*1.45+.35)/1.2566;
  /* ребро ближайшее: граней по обе стороны от него — две, переход между ними не шире пикселя */
  float rib=floor(side+.5),off=side-rib,soft=min(.4,.8/(uPx*zoom*wide*1.2566*max(.35,sqrt(1.-u*u)))),k=smoothstep(-soft,soft,off);
  vec2 lit=max(vec2(0.),cos((rib+vec2(-.5,.5))*1.2566-v*1.45-.35-.75*sign(from)));
  float sun=mix(lit.x,lit.y,k),face=rib-1.+step(0.,off);
  /* день: в гранях — небо, та, что к солнцу, горит */
  vec3 day=mix(uSkyTop,uSkyMid,.45)*(.26+.46*sun)+uAir*.1+uLight*uSun.z*(.05+.95*sun*sun*sun);
  day*=.93+.14*smoothstep(.2,.8,abs(fract(v*34.)-.5)*2.);
  day=mix(day,fog,.08);
  /* ночь: рёбра и шпиль светятся, в гранях — редкие этажи */
  vec3 glow=mix(vec3(.74,.88,1.12),uA*1.5,.3);
  float line=exp(-abs(off)*wide*2.3),level=floor(v*44.),on=step(1.-uAwake*.8,hash(level*3.+face*17.))*(.35+.65*hash(level*7.+face));
  vec3 night=vec3(.03,.05,.115)*(1.+1.4*v)+glow*(line*.95+.95*smoothstep(.66,.97,v)+.07*(1.+2.*sun))+vec3(1.,.72,.4)*on*.34*smoothstep(0.,.3,.5-abs(fract(v*44.)-.5))*(1.-smoothstep(.55,.72,v));
  /* красные огни для самолётов: на рёбрах и на игле */
  float red=max(smoothstep(.985,.99,v),line*max(smoothstep(.008,.003,abs(v-.7)),smoothstep(.008,.003,abs(v-.42))));
  night=mix(night,vec3(1.7,.12,.08)*(.35+.65*step(.5,fract(uTime*.45))),red);
  /* подножие далеко — в дымке */
  return mix(mix(day,night,dusk),fog,.8*exp(-v*13.));
}
vec3 towerHalo(vec2 q){return mix(vec3(.74,.88,1.12),uA*1.5,.45)*dusk*(.2*exp(-length(vec2(q.x,max(q.y-1.,0.)*140.+max(.8-q.y,0.)*60.))/15.)+.06*exp(-abs(q.x)/26.)*smoothstep(1.3,.6,q.y));}
vec3 cityColor(vec4 t,vec2 w,vec3 fog){
  float gold=smoothstep(.76,.81,t.b)*(1.-step(.5,t.r)),shine=clamp((t.b-.8)*5.,0.,1.);
  float warm=exp(-abs(w.x*uCityZoom+uCityBox.x-uSun.x)/300.);
  vec3 wall=mix(paint(w),vec3(.96,.94,.92),smoothstep(.55,.67,t.b));
  /* в тени воздух голубой, на стене — уже нет: иначе бежевое и жёлтое днём сереют */
  vec3 air=mix(uAir,vec3(dot(uAir,vec3(.3,.5,.2))),.7*uDay);
  vec3 c=wall*(air*(.12+.98*t.b)*(1.+.7*uNight)+uLight*uSun.z*t.b*(.34+.5*warm));
  c=mix(c,vec3(1.,.6,.13)*(.28+1.1*shine)*(uAir*.8+uLight*(.4+.9*warm)*max(uSun.z,.3)),gold);
  c=mix(c,fog,mix(.2,.22,uDay)*(1.-.4*smoothstep(0.,60.,w.y)));
  /* фонари набережной: у земли стены тёплые — дома на ней стоят */
  c+=wall*vec3(1.,.6,.27)*exp(-max(w.y,0.)/7.5)*(.25+t.b)*dusk*.42;
  /* прожекторы */
  c+=mix(wall*vec3(1.25,.8,.42)*(.25+1.25*t.b),vec3(1.5,.86,.2)*(.12+shine),gold)*t.g*dusk*.95;
  c+=vec3(1.,.56,.12)*gold*shine*dusk*.16;
  float id=floor(w.x*.36)+floor(w.y*.25)*331.,on=step(1.-uAwake,fract(hash(id)+floor(uTime*.02+hash(id*3.))*.137));
  vec3 lights=mix(vec3(1.,.55,.2),vec3(1.,.8,.52),hash(id*7.));
  /* вывеска — белая в каналах — светится акцентом сайта, днём — просто белая */
  float sign=step(.5,min(t.r,min(t.g,t.b)));
  c+=lights*t.r*on*1.35*dusk*(1.-sign);
  return mix(c,mix(vec3(.95),mix(uA,vec3(1.),.4)*1.6,dusk),sign);
}

/* Город вместе с башней за ним: цвет и сколько закрывает */
vec4 town(vec2 w,vec3 fog){
  vec4 t=cityAt(w);
  vec3 c=t.a>0.?cityColor(t,w,fog):vec3(0.);
  float big=uTower/141.,x=(w.x-TOWER)/big,a=.7/(uPx*uCityZoom);
  if(w.y>=0.&&w.y<uTower+1.&&abs(x)<12.){
    float on=smoothstep(a,-a,max((abs(x)-towerHalf(w.y/uTower))*big,w.y-uTower));
    c=c*t.a+glass(vec2(x,w.y/uTower),fog,uSun.x-w.x*uCityZoom-uCityBox.x,uCityZoom*big)*on*(1.-t.a);
    t.a+=on*(1.-t.a);
    c/=max(t.a,.004);
  }
  return vec4(c,t.a);
}

/* Город над водой: w — место в его рисунке, shore — где у города есть берег, span — пролёт Дворцового моста */
vec3 skyline(vec2 w,vec3 c,vec3 fog,float shore,float span){
  /* зарево над крышами — позади домов */
  c+=mix(WARM,uLight,.2)*.1*dusk*exp(-w.y/42.)*shore;
  c+=towerHalo(vec2(w.x-TOWER,w.y/uTower));
  vec4 t=town(w,fog);
  c=mix(c,t.rgb,t.a);
  /* машины по набережной */
  if(w.y<3.4&&w.x>0.&&w.x<926.&&span<.5){
    float lane=step(1.7,w.y),go=mix(1.,-1.,lane),id=floor(w.x/23.-uTime*.32*go);
    float car=smoothstep(.055,.0,abs(fract(w.x/23.-uTime*.32*go)-.5))*smoothstep(.7,.2,abs(w.y-mix(.9,2.5,lane)))*step(.55,hash(id+lane*70.));
    c+=mix(vec3(1.,.8,.5),vec3(1.,.1,.06),lane)*car*dusk*.9;
  }
  return c;
}

/* Свет на склоне: d — глубина под кромкой, s — уклон, dn — неровности */
vec3 slope(vec2 p,float d,float s,vec3 mat,float dn){
  vec3 from=mix(uMoon,uSun,step(.02,uSun.z));
  vec2 n=normalize(vec2(-s*1.6,1.)),l=normalize(vec2(from.x-p.x,(from.y-p.y)*.7+36.));
  float direct=max(dot(n,l),0.),face=exp(-d/64.);
  vec3 c=mat*(uAir*(.62+.3*face+.16*(dn-.5))+uLight*direct*(.12+.62*face)*(.62+.76*dn));
  return c+uLight*exp(-d/2.4)*(.12+.6*exp(-abs(p.x-from.x)/230.));
}
vec3 pool(vec2 p){vec2 q=(p-uFoot)*vec2(1.,1.9);return WARM*uLampOn*(.95/(1.+pow(length(q)/88.,2.6))+.1*exp(-length(q)/220.));}
vec3 lamp(vec2 p){float r=length((p-uLamp)*vec2(1.,1.25));return WARM*uLampOn*(1.5/(1.+pow(r/46.,2.))+.34*exp(-r/120.));}

float flakes(vec2 p,float size,float speed,float radius,float seed){
  p.x+=sin(uTime*.23+seed)*22.+uTime*speed*.24;p.y+=uTime*speed;
  vec2 g=floor(p/size);float r=hash2(g+seed);if(r>.55)return 0.;
  vec2 o=(vec2(hash(r*71.),hash(r*113.))-.5)*.72;o.x+=sin(uTime*(.5+r)+r*40.)*.08;
  float big=radius*(.5+r*1.3);
  return smoothstep(big,big*.25,length((fract(p/size)-.5-o)*size));
}

`;

/** Общий конец: небо, даль и земля вида, снегопад, перевод в цвета экрана */
/**
 * Под словами картинка не светлее, чем нужно белому тексту для контраста 4,5:1, — какой бы вид и час ни был. Темнеет плавно: чем дальше от
 * слов, тем слабее, а возле солнца почти нет. Под кнопками верхней полосы своя тёмная подложка, поэтому там предел выше.
 */
const CALM = `
vec3 calm(vec3 c,vec2 p){
  float l=dot(min(c,vec3(1.)),vec3(.2126,.7152,.0722));
  if(l<=.08)return c;
  vec2 away=vec2(max(p.x-uWords.z-6.,0.)/250.,max(uWords.w-6.-p.y,0.)/124.);float r=dot(away,away);
  float m=exp(-2.6*r)*mix(1.,smoothstep(30.,190.,length(p-uSun.xy)),uSun.z*smoothstep(0.,.3,r));
  float top=.75*smoothstep(uTop-170.,uTop-50.,p.y);
  float to=.08+.068*(l-.08)/(l+.1),high=min(l,.1+.16*(l-.08)/(l+.1));
  vec3 deep=uSkyTop*to/max(dot(uSkyTop,vec3(.2126,.7152,.0722)),.02);
  return mix(c*mix(1.,high/l,top),mix(max(mix(vec3(l),c,1.25),0.)*to/l,min(deep,vec3(1.)),AIR*.45*smoothstep(.08,.2,l)),m);
}
`;

const MAIN = `
void main(){
  dusk=1.-smoothstep(-2.,14.,uSun.y-uHorizon);
  vec2 at=gl_FragCoord.xy;cell=0.;
  if(CELL>0.){float u=max(1.,floor(CELL*uPx+.5));cell=u/uPx;at=(floor(at/u)+.5)*u;}
  vec2 p=vec2((at.x-uRes.x*.5)/uPx,at.y/uPx-uBase);
  vec3 c=vec3(0.);float alpha=1.;
  float seen=uRes.y/uPx;
  vec2 near=p;near.y+=uRise.w;
  float dn0=ridge(near.x,3)+brim(near)-near.y;
  float under=smoothstep(-.7/uPx,.7/uPx,dn0),cover=under>0.?under*(1.-hole(near)):0.;

  if(cover<1.){
    c=backdrop(p);
    vec3 fog=mix(uSkyLow,uSkyMid,mix(.34,.16,uDay))*mix(.92,1.02,uDay)+uLight*uSun.z*.2*exp(-abs(p.x-uSun.x)/300.);
    c=distant(p,c,fog);
    c+=lamp(p)*.16+WARM*uLampOn*.9*exp(-length(p-uLamp)/13.);
  }

  if(cover>0.){
    float d=max(dn0,0.),sl=(ridge(near.x+9.,3)-ridge(near.x-9.,3))/18.;
    float drifts=fbm(vec2(near.x*.011+uSeed*7.,d*.034-sl*1.5)),fine=fbm(vec2(near.x*.07,d*.16));
    vec3 g=soil(near,d,sl,drifts,fine);
    c=mix(c,g,cover);
  }
  /* к содержанию страницы земля тает: дальше — сам лист */
  alpha=mix(1.,1.-(CELL>0.?smoothstep(uGrid.w+16.,-4.,p.y):smoothstep(uGrid.w,-uBase*.14,p.y))*smoothstep(0.,40.,dn0),under);

  if(uSnow>0.){
    float quiet=mix(1.,.16,smoothstep(uWords.x+120.,uWords.x-60.,p.x)*smoothstep(uWords.y-30.,uWords.y+60.,p.y));
    float s=flakes(p,30.,17.,1.,1.)*.6+flakes(p,52.,27.,1.7,7.)*.8+flakes(p,110.,44.,3.2,13.)*.7*quiet;
    c+=s*quiet*(uAir*.9+uLight*.35+lamp(p)*3.4)*alpha;
  }
  c=finish(c*uDim,p);
  /* у картинки из клеток темнеет само небо — до того, как его разложили по цветам (views/pixel.ts) */
  if(CELL==0.)c=calm(c,p);
  c=min(c,vec3(1.));
  c=mix(c*12.92,1.055*pow(max(c,.0031),vec3(1./2.4))-.055,step(.0031,c));
  if(CELL>0.)alpha=step(bayer(at/(cell*uPx)),alpha-.001);
  else c+=(hash2(gl_FragCoord.xy+fract(uTime)*61.)-.5)*.026;
  color=vec4(clamp(c,0.,1.)*alpha,alpha);
}`;

const OPEN_AIR = `vec3 backdrop(vec2 p){return sky(p,uHorizon);}`;

const PLAIN = `vec3 finish(vec3 c,vec2 p){return c;}`;

export const fragment = ({ glsl, backdrop = OPEN_AIR, finish = PLAIN, cell = 0, blue }: SceneView) =>
  `${COMMON}const float CELL=${cell.toFixed(2)},AIR=${backdrop === OPEN_AIR || cell || blue ? '1.' : '0.'};\n${CALM}${backdrop}${glsl}${finish}${MAIN}`;
