import { line } from './line';
import type { SceneView } from './view';

const wave = (x: number, long: number, at = 0) => Math.cos(((x - at) / long) * 2 * Math.PI);

/** Созвездие Ежа: нос, иголки, живот; последняя звезда — глаз */
const STARS = [
  [0, 17],
  [23, 37],
  [36, 62],
  [58, 60],
  [72, 80],
  [92, 68],
  [112, 74],
  [122, 52],
  [142, 44],
  [136, 14],
  [102, 2],
  [54, 4],
  [24, 6],
  [24, 24],
];

/** Небо — ровные кольца вокруг светила, без переливов. Ночью в нём одно созвездие */
const BACKDROP = /* glsl */ `
float post(){return uLamp.y>0.?uLamp.x:min(410.,uRes.x/uPx*.5-20.);}
bool narrow(){return uRes.x/uPx<900.;}
const vec2 STAR[${STARS.length}]=vec2[${STARS.length}](${STARS.map(([x, y]) => `vec2(${x}.,${y}.)`).join(',')});
vec3 source(){return mix(uMoon,uSun,step(.02,uSun.z));}
float disc_(){return narrow()?54.:78.;}
float edge(float d){return smoothstep(.7/uPx,-.7/uPx,d);}

vec3 backdrop(vec2 p){
  vec3 from=source();vec2 v=p-from.xy;float r=length(v),big=disc_();
  vec3 far=mix(uSkyMid,uSkyTop,.55),near_=mix(uSkyLow,uSkyMid,.3),c=far;
  float shown=max(uSun.z,uMoon.z*.55);
  for(int i=5;i>=0;i--){float k=float(i);c=mix(c,mix(near_,far,(k+.6)/6.2),edge(r-big-(34.+k*(46.+k*11.)))*shown);}
  float quiet=1.-smoothstep(uWords.x+60.,uWords.x-60.,p.x)*smoothstep(uWords.y-60.,uWords.y+10.,p.y);
  if(uNight>0.){
    vec2 at=narrow()?vec2(-190.,268.):vec2(post()-150.,478.),q=(p-at)/(narrow()?.8:1.25);
    if(q.x>-9.&&q.x<152.&&q.y>-9.&&q.y<90.){
      float lines=99.,dots=0.;
      for(int i=0;i<${STARS.length};i++){
        vec2 a=STAR[i];
        if(i<${STARS.length - 1}){vec2 d=STAR[(i+1)%${STARS.length - 1}]-a,w=q-a;lines=min(lines,length(w-d*clamp(dot(w,d)/dot(d,d),0.,1.)));}
        dots=max(dots,smoothstep(2.1,1.,length(q-a)/(.7+.3*sin(uTime*.9+float(i)*2.4))));
      }
      c+=vec3(.8,.88,1.)*uNight*(.3*smoothstep(.9,.2,lines)+dots);
    }
    vec2 g=floor(p/74.),o=(fract(p/74.)-.5)*74.;float h=hash2(g+uSeed);
    if(h>.62)c+=vec3(.8,.88,1.)*uNight*(.25+.75*quiet)*smoothstep(1.5,.6,length(o-(vec2(hash(h*91.),hash(h*37.))-.5)*50.))*.8;
  }
  /* два ровных облака */
  for(int i=0;i<2;i++){
    float k=float(i),wide=uRes.x/uPx+500.,x=mod(p.x-(narrow()?0.:post())+uTime*(2.6-k)+k*430.+250.+wide*.5,wide)-wide*.5,y=p.y-(narrow()?212.:356.)-k*112.;
    float d=min(length(vec2(max(abs(x)-58.,0.),y))-9.,min(length(vec2(max(abs(x-22.)-34.,0.),y-13.))-11.,length(vec2(max(abs(x+34.)-26.,0.),y+12.))-7.));
    c=mix(c,mix(near_,uAir*1.15+uLight*shown*.35,.55),edge(d)*(.75-.35*uNight)*quiet);
  }
  /* светило: большой круг, у луны — настоящая фаза */
  float lit=1.;
  if(uSun.z<.02){vec2 m=v/big;float cut=cos(6.2832*uPhase)*sqrt(max(0.,1.-m.y*m.y));lit=uPhase<.5?edge((cut-m.x)*big):edge((cut+m.x)*big);}
  vec3 face=mix(c*1.25+vec3(.012,.016,.034),uSun.z>.02?mix(uLight*1.15,vec3(1.,.97,.9),.45):vec3(.86,.88,.92),lit);
  return mix(c,face,edge(r-big)*step(.02,uSun.z+uMoon.z)*max(uSun.z,uMoon.z));
}
`;

/** «Минимализм»: круг солнца, четыре листа холмов, дом и дерево. Всё ровными красками, холмы — в акцентах сайта */
export const plain: SceneView = {
  horizon: 176,
  layers() {
    return [
      line((x) => 218 + 34 * wave(x, 1250, 330) + 9 * wave(x, 520, 60)),
      line((x) => 176 + 26 * wave(x, 980, -130) + 8 * wave(x, 430)),
      line((x) => 132 + 22 * wave(x, 1120, 260)),
      line((x) => 84 + 19 * wave(x, 1010, -420)),
    ];
  },
  noAurora: true,
  blue: true,
  orbit: { sun: [0.08, 0.86], moon: 0.3 },
  gear: { things: ['rock', 'flower', 'apple'] },
  backdrop: BACKDROP,
  glsl: /* glsl */ `
float brim(vec2 p){return 0.;}
float hole(vec2 p){return 0.;}
/* Краска листа: дальний — первого акцента в дымке, ближний — второго, темнее; зимой все белеют */
vec3 sheet(float k){
  vec3 dye=mix(uA,uB,smoothstep(0.,.7,k));dye=mix(vec3(dot(dye,vec3(.3,.55,.15))),dye,.9);
  dye=mix(dye*mix(1.05,.42,k),mix(vec3(.62,.72,.95),vec3(.95,.97,1.),k),uSnow*.86);
  vec3 lit=dye*(uAir*mix(1.,1.7,uNight)+uLight*max(uSun.z,uMoon.z*.3)*mix(.62,.72,uDay));
  return mix(lit,mix(uSkyLow,uSkyMid,.45),mix(.72,.0,k));
}
/* Лист холма: тень от него — на том, что позади */
vec3 paper(vec2 p,int i,float k,vec3 c){
  float d=p.y-ridge(p.x,i),d2=p.y-3.-ridge(p.x+7.*sign(p.x-source().x),i);
  c*=1.-.24*exp(-max(d2,0.)/9.);
  c=mix(c,sheet(k),edge(d));
  return c;
}
vec3 distant(vec2 p,vec3 c,vec3 fog){
  float side=sign(source().x-p.x);
  /* птицы */
  if(uDay>0.)for(int i=0;i<5;i++){
    float k=float(i),wide=uRes.x/uPx+300.;
    vec2 q=p-vec2(mod(uTime*13.+wide*.72-abs(k-2.)*21.-k*3.,wide)-wide*.5,(narrow()?250.:404.)+(k-2.)*13.+5.*sin(uTime*.4+k));
    float flap=.5+.42*sin(uTime*4.6+k*1.9),y=q.y-abs(q.x)*flap+.055*q.x*q.x;
    c=mix(c,sheet(1.)*.45,smoothstep(1.,.2,abs(y)-.35)*step(abs(q.x),8.)*uDay);
  }
  c=paper(p+vec2(uDrift.x*.8,uRise.x),0,.0,c);
  c=paper(p+vec2(uDrift.x*.55,uRise.y),1,.34,c);
  /* дом стоит на среднем листе: стены, крыша, труба, одно окно */
  float hx=narrow()?-150.:post()-318.;vec2 h=p+vec2(uDrift.x*.3,uRise.z)-vec2(hx,ridge(hx,2)-3.);
  if(abs(h.x)<70.&&h.y>-3.&&h.y<190.){
    vec3 wall=mix(uSnow>.5?vec3(.42,.2,.16):vec3(.95,.93,.88),uA,.12)*(uAir*1.05+uLight*max(uSun.z,uMoon.z*.25)*.6),top=sheet(1.)*.42;
    /* дым — ровные кружки */
    for(int i=0;i<6;i++){float t=fract(uTime*.07+float(i)/6.);vec2 q=h-vec2(15.+t*t*46.+4.*sin(t*9.+float(i)),58.+t*104.);c=mix(c,mix(uAir*1.3+uLight*uSun.z*.35,c,.25),edge(length(q)-2.5-t*8.)*(1.-t)*.75);}
    c=mix(c,top,edge(max(abs(h.x-15.)-3.6,abs(h.y-44.)-13.)));
    c=mix(c,wall*(h.x*side>8.?1.:.86),edge(max(abs(h.x)-25.,abs(h.y-15.)-16.)));
    c=mix(c,top,edge(max(abs(h.x)*.62+h.y-52.,29.-h.y)));
    c=mix(c,mix(vec3(.93,.95,1.)*(uAir+uLight*uSun.z*.5),top,1.-uSnow),edge(max(abs(abs(h.x)*.62+h.y-50.)-2.4,30.-h.y)));
    float w=max(abs(h.x+8.)-5.4,abs(h.y-16.)-6.4);
    c=mix(c,mix(top*1.3,vec3(1.35,.86,.38),dusk),edge(w)*(1.-edge(min(abs(h.x+8.),abs(h.y-16.))-.55)));
    c=mix(c,top,edge(max(abs(h.x-11.)-4.6,abs(h.y-10.)-11.)));
    c+=vec3(1.,.55,.2)*dusk*.32*exp(-max(length(h-vec2(-8.,16.))-4.,0.)/15.);
  }
  c=paper(p+vec2(uDrift.x*.3,uRise.z),2,.68,c);
  /* ели вдалеке — треугольники */
  for(int i=0;i<4;i++){
    float k=float(i),x=(narrow()?70.:post()-190.)+k*21.-step(2.,k)*6.,tall=30.+22.*hash(k*7.+2.);
    vec2 q=p+vec2(uDrift.x*.3,uRise.z)-vec2(x,ridge(x,2)-3.);
    c=mix(c,mix(sheet(.68),sheet(1.),.75)*(q.x*side>0.?.62:.5),edge(max(abs(q.x)*3.4+q.y-tall,-q.y)*.3));
  }
  /* дерево у фонаря: три круга на стволе */
  if(!narrow()){
    float x=post()+194.,sway=sin(uTime*.6)*1.6;vec2 q=p+vec2(uDrift.x*.1,uRise.w)-vec2(x,ridge(x,3)-4.);
    vec3 dark=sheet(1.)*.36,leaf=mix(uA*.72,vec3(.86,.9,1.),uSnow*.85),light=uAir*mix(1.05,1.6,uNight)+uLight*max(uSun.z,uMoon.z*.25)*.55;
    c=mix(c,dark,edge(max(abs(q.x)-3.4+q.y*.012,max(-q.y,q.y-150.))));
    c=mix(c,dark,edge(max(abs(q.x-(q.y-92.)*.62)-1.7,max(92.-q.y,q.y-126.))));
    for(int i=0;i<3;i++){
      vec2 at=i<1?vec2(27.,138.):i<2?vec2(-24.,150.):vec2(6.,190.);float r=i<1?36.:i<2?43.:47.;
      vec2 v=q-at-vec2(sway*at.y*.012,0.);float in_=edge(length(v)-r);
      vec3 k=leaf*light*(.62+.12*float(i));
      k=mix(k,leaf*light*(.86+.14*float(i)),edge(length(v-vec2(side*r*.3,r*.24))-r*.86));
      k+=leaf*WARM*uLampOn*.55*edge(length(p-uLamp)-190.)+leaf*WARM*uLampOn*.6*edge(length(p-uLamp)-120.);
      c=mix(c,k,in_);
    }
  }
  c+=WARM*uLampOn*(.07*edge(length(p-uLamp)-46.)+.05*edge(length(p-uLamp)-86.));
  return c;
}
vec3 soil(vec2 p,float d,float sl,float drifts,float fine){
  vec3 g=sheet(1.);
  /* свет фонаря — двумя ровными пятнами */
  vec2 q=(p-uFoot)*vec2(1.,2.3);
  g+=g*WARM*uLampOn*mix(1.,.5,uSnow)*(1.1*edge(length(q)-150.)+1.5*edge(length(q)-88.))+WARM*uLampOn*.03*edge(length(q)-88.);
  return g*(d<2.4?1.22:1.);
}`,
};
