import { seeded } from '../../../lib/landscape';
import { line } from './line';
import { drawSheet, SHEET, SPRITE } from './pixelDrawing';
import type { SceneView } from './view';

const sprite = (name: keyof typeof SPRITE) => `ivec4(${SPRITE[name].join(',')})`;

/** Настоящее небо этой минуты, но из полутора десятков цветов и с растром; облака — спрайты */
const BACKDROP = /* glsl */ `
float post(){return uLamp.y>0.?uLamp.x:min(410.,uRes.x/uPx*.5-20.);}
bool narrow(){return uRes.x/uPx<900.;}
vec3 dither(vec3 c,vec2 p,float n){vec3 g=pow(max(c,0.),vec3(1./2.2))*n;return pow(floor(g+bayer(p/cell))/n,vec3(2.2));}
vec3 daylight(){return mix(mix(vec3(.17,.23,.6),vec3(.98,.58,.46),1.-uNight),vec3(1.,.98,.94),uDay);}
/* q — клетки от нижнего левого угла спрайта r */
vec4 pic(vec2 q,ivec4 r){ivec2 i=ivec2(floor(q));if(i.x<0||i.y<0||i.x>=r.z||i.y>=r.w)return vec4(0.);
  return texelFetch(uArt,ivec2(r.x+i.x,int(uArtBox.y)-1-r.y-i.y),0);}
vec3 put(vec4 t,vec3 c,vec3 light){
  if(t.a<.5)return c;
  vec3 g=pow(t.rgb,vec3(2.2))*light;
  bool window=distance(t.rgb,vec3(1.,.863,.353))<.01;
  if(window)g=mix(vec3(.16,.3,.5)*light,vec3(1.,.66,.2)*1.15,dusk);
  return g;
}
vec3 backdrop(vec2 p){
  vec3 c=sky(p,uHorizon);
  /* цвета старых приставок чище настоящих */
  c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,1.42);
  c=dither(calm(c,p),p,15.);
  vec3 L=daylight()*mix(1.,.72,uNight);
  float wide=uRes.x/uPx+200.;
  for(float i=0.;i<6.;i++){
    float big=step(.5,fract(i*.5)),x=mod(hash(i*3.7)*wide+uTime*(3.+3.*big),wide)-wide*.5,y=uHorizon+mix(96.,300.,hash(i*7.1+2.));
    float quiet=smoothstep(uWords.x+120.,uWords.x-20.,x)*smoothstep(uWords.y-80.,uWords.y-20.,y);
    if(quiet>.4)y=uWords.y-120.+20.*big;
    if(y<uHorizon+60.)continue;
    vec2 q=(p-vec2(x,y))/cell;
    c=put(big>.5?pic(q,${sprite('cloud')}):pic(q,${sprite('puff')}),c,L);
  }
  return c;
}
`;

/** «Пиксели»: первый уровень старой игры — с настоящим солнцем, погодой и расписанием. Блоки по очереди подпрыгивают и отдают монету */
export const pixel: SceneView = {
  horizon: 176,
  layers(seed) {
    const random = seeded(seed);
    const [a, b, c] = [random() * 7, random() * 7, random() * 7];
    /** Острый гребень: 1 — вершина, −1 — седловина */
    const peak = (x: number, length: number, shift: number) => 1 - 4 * Math.abs(((((x / length + shift) % 1) + 1) % 1) - 0.5);
    return [
      line((x) => 206 + 34 * peak(x, 430, a) + 17 * peak(x, 178, b) + 6 * peak(x, 62, c)),
      line((x) => 164 + 13 * Math.cos((x / 520) * 6.28 + a) + 5 * Math.cos((x / 170) * 6.28 + b)),
      line((x) => 124 + 14 * Math.cos((x / 610) * 6.28 + c) + 6 * Math.cos((x / 230) * 6.28 + a)),
      line((x) => 80 + 32 * Math.cos(((x - 390) / 690) * 6.28) + 5 * Math.cos((x / 270) * 6.28 + b)),
    ];
  },
  cell: 3,
  ground: [0.5, 0.36, 0.16],
  gear: { cell: 3, things: ['rock', 'log', 'snail', 'apple', 'mush', 'badge'] },
  art: { ...SHEET, draw: drawSheet },
  backdrop: BACKDROP,
  glsl: /* glsl */ `
float brim(vec2 p){float h=hash(floor(p.x/cell+.5)*1.7);return cell*(step(.62,h)+step(.9,h));}
float hole(vec2 p){return 0.;}
vec3 tone(float r,float g,float b){return pow(vec3(r,g,b)/255.,vec3(2.2));}

float hall(){return narrow()?-uRes.x/uPx*.5+150.:post()-206.;}
/* Ряд деревьев по гряде: в каждом промежутке — одно или ни одного */
vec3 grove(vec2 p,vec3 c,vec3 L,int i,float gap,float share,float seed){
  float step_=gap*cell,id0=floor(p.x/step_);
  for(float k=-1.;k<2.;k++){
    float id=id0+k,h=hash(id*1.3+seed);if(h<share)continue;
    float x=(id+.5+(hash(id*2.9+seed)-.5)*.6)*step_,y=ridge(x,i)-cell*2.,kind=hash(id*5.1+seed);
    if(i==2?abs(x-post())<30.:abs(x-hall())<176.)continue;
    vec2 q=(p-vec2(x,y))/cell;
    vec4 t=i==1?pic(q+vec2(9.,0.),${sprite('pine')}):kind<.45?pic(q+vec2(14.,0.),${sprite('tree')}):kind<.75?pic(q+vec2(10.,0.),${sprite('bush')}):pic(q+vec2(4.,0.),${sprite('flower')});
    c=put(t,c,L);
  }
  return c;
}
vec3 coin(vec2 p,vec3 c,vec2 at,float n){
  float frame=floor(mod(uTime*7.+n*.6,4.));
  vec2 q=(p-at)/cell+vec2(5.,6.);
  if(q.x<0.||q.x>=10.)return c;
  return put(pic(q+vec2(frame*10.,0.),${sprite('coin')}),c,mix(daylight(),vec3(1.),.55));
}

vec3 distant(vec2 p,vec3 c,vec3 fog){
  vec3 L=daylight(),air=dither(mix(uSkyLow,uSkyMid,.45),p,15.);
  for(int i=0;i<3;i++){
    float f=float(i);
    vec2 s=p+floor(uDrift*(.8-f*.25)/cell)*cell;s.y+=uRise[i];
    float d=floor((ridge(s.x,i)-s.y)/cell);
    if(i==1){
      /* корпус ИТМО: стоит на второй гряде, на крыше — флаг */
      float x=hall(),y=ridge(x,1)-cell*3.;
      vec2 q=(s-vec2(x,y))/cell+vec2(52.,0.);
      vec3 far=mix(L,vec3(1.),.06);
      c=put(pic(q,${sprite('hall')}),c,far);
      vec2 m=q-vec2(51.,30.);
      if(m.x>=0.&&m.x<1.&&m.y>=0.&&m.y<17.)c=tone(90.,60.,40.)*L;
      c=put(pic(m-vec2(1.,1.)+vec2(24.*floor(mod(uTime*2.4,2.)),0.),ivec4(${SPRITE.flag[0]}+int(24.*floor(mod(uTime*2.4,2.))),${SPRITE.flag[1]},24,18))*step(0.,m.x-1.),c,far);
      c=grove(s,c,mix(L,air*2.,.12),1,24.,.42,uSeed);
    }
    if(i==2)c=grove(s,c,L,2,38.,.3,uSeed+4.);
    if(d<0.)continue;
    vec2 g=floor(s/cell);
    float h=bayer(s/cell),slope_=ridge(s.x+6.,i)-ridge(s.x-6.,i),side=clamp((uSun.x-s.x)/90.,-1.,1.);
    if(i==0){
      /* горы: снег на вершинах, один скат светлый, другой в тени */
      float lit=step(h,.5-slope_*side*.12+.2*(noise(g*.16)-.5)),snow=step(214.+16.*noise(vec2(g.x*.22,2.)),s.y);
      vec3 m=mix(mix(tone(74.,92.,158.),tone(112.,136.,204.),lit),mix(tone(190.,208.,240.),tone(255.,255.,255.),lit),snow);
      c=mix(m*L,air,.3+.34*step(h,d/26.));
    }else if(i==1){
      float stripe=step(.5,fract((g.x+floor(4.*sin(d*.35)))/14.));
      vec3 m=mix(tone(40.,140.,110.),tone(56.,168.,120.),stripe);
      m=d<1.?tone(140.,226.,150.):mix(m,m*.72,step(h,d/34.));
      c=mix(m*L,air,.16);
    }else{
      float stripe=step(.5,fract((g.x+g.y)/12.));
      vec3 m=mix(tone(52.,160.,62.),tone(76.,190.,66.),stripe);
      m=d<1.?tone(196.,244.,110.):d<2.?tone(110.,214.,76.):mix(m,m*.62,step(h,d/30.));
      c=m*L;
    }
  }
  /* блоки: раз в несколько секунд один подпрыгивает, и из него вылетает монета */
  float left=narrow()?-uRes.x/uPx*.5+26.:post()-306.,y=narrow()?uHorizon+92.:uHorizon+164.;
  float turn=uTime/1.7,which=mod(floor(turn),6.),k=fract(turn)*1.7;
  for(float n=0.;n<4.;n++){
    float hop=which==n&&k<.28?floor(3.*sin(k/.28*3.14)+.5)*cell:0.;
    float x=left+n*17.*cell;
    if(which==n&&k<.9){float up=k*150.-k*k*120.;c=coin(p,c,vec2(x+8.*cell,y+20.*cell+floor(up/cell)*cell),n);}
    c=put(pic((p-vec2(x,y+hop))/cell,ivec4(${SPRITE.blocks[0]}+int(n)*16,${SPRITE.blocks[1]},16,16)),c,mix(L,vec3(1.),.4));
  }
  /* острова в небе */
  if(!narrow()){
    float x=min(post()+156.,uRes.x/uPx*.5-112.);
    /* на узком экране остров подходит к фонарю — тогда он выше таблички */
    vec2 at=vec2(x,uHorizon+118.+floor((post()+156.-x)*.6/cell)*cell+floor(sin(uTime*.7)*2.)*cell);
    vec2 q=(p-at)/cell+vec2(33.,0.);
    c=put(pic(q-vec2(8.,31.),${sprite('tree')}),c,L);
    c=put(pic(q-vec2(46.,31.),${sprite('flower')}),c,L);
    c=put(pic(q,${sprite('island')}),c,L);
    for(float n=0.;n<3.;n++)c=coin(p,c,at+vec2((n*12.+6.)*cell,(52.+3.*sin(n*1.57))*cell),n);
  }
  return c;
}

/* Земля: трава зубчиками, под ней — шахматка */
vec3 soil(vec2 p,float d,float sl,float drifts,float fine){
  vec2 g=floor(p/cell);
  float n=floor((ridge(p.x,3)-p.y)/cell),teeth=6.+abs(mod(g.x,8.)-4.),h=bayer(p/cell);
  vec3 L=daylight(),m;
  if(n<teeth){
    m=n<1.?tone(190.,246.,96.):n<3.?tone(110.,214.,66.):n<teeth-1.?mix(tone(52.,168.,60.),tone(80.,192.,62.),step(h,1.-(n-3.)/5.)):tone(18.,92.,46.);
  }else{
    vec2 q=mod(g,10.);
    float odd=mod(floor(g.x/10.)+floor(g.y/10.),2.);
    m=mix(tone(206.,132.,60.),tone(160.,88.,40.),odd);
    m=q.x<1.||q.y>8.?mix(tone(232.,166.,88.),tone(184.,108.,52.),odd):q.x>8.||q.y<1.?mix(tone(150.,82.,36.),tone(112.,56.,26.),odd):m;
  }
  vec3 warm=dither(pool(p)*.9,p,7.);
  return m*(L+warm);
}`,
};
