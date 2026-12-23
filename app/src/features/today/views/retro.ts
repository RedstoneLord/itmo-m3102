import { seeded } from '../../../lib/landscape';
import { line } from './line';
import { CAR, drawRoadside, MOTEL, PALM, ROADSIDE } from './retroDrawing';
import { STRIP } from './strip';
import type { SceneView } from './view';

/** Вечный закат: солнце из полос, над ним — первые звёзды. Днём небо светлее и розовее, ночью почти чёрное */
const BACKDROP = /* glsl */ `
float post(){return uLamp.y>0.?uLamp.x:min(410.,uRes.x/uPx*.5-20.);}
bool narrow(){return uRes.x/uPx<900.;}
vec3 disc(){return narrow()?vec3(-uRes.x/uPx*.5+118.,uHorizon+44.,74.):vec3(post()-212.,uHorizon+84.,128.);}
vec3 hot(){return mix(vec3(1.,.07,.42),uB,.35);}
vec3 cold(){return mix(vec3(.16,.42,1.),uA,.55);}
float glowing(){return mix(.62,1.,1.-uNight);}

vec3 backdrop(vec2 p){
  float t=clamp((p.y-uHorizon)/(uTop-uHorizon),0.,1.);
  vec3 low=mix(vec3(.5,.05,.2),vec3(1.,.2,.2),1.-uNight),mid=mix(vec3(.09,.012,.16),vec3(.3,.045,.3),1.-uNight),top=mix(vec3(.012,.005,.045),vec3(.05,.022,.17),1.-uNight);
  low=mix(low,low*(.5+1.2*uB),.4);
  vec3 c=mix(mix(low,mid,smoothstep(0.,.34,t)),top,smoothstep(.22,.92,t));
  float quiet=mix(1.,.3,smoothstep(uWords.x+110.,uWords.x-140.,p.x)*smoothstep(uWords.y-60.,uWords.y+30.,p.y));
  vec2 g=floor(p/13.),q=fract(p/13.)-.5;float s=hash2(g+3.);
  if(s>.84){vec2 o=(vec2(hash(s*91.),hash(s*47.))-.5)*.7;float r=length(q-o)*13.;
    c+=mix(vec3(1.),uB,.3)*(smoothstep(1.3,.2,r)+(s>.985?.7*exp(-abs(q.x-o.x)*26.)*exp(-abs(q.y-o.y)*4.)+.7*exp(-abs(q.y-o.y)*26.)*exp(-abs(q.x-o.x)*4.):0.))*(.6+.4*sin(uTime*1.7+s*80.))*smoothstep(.18,.6,t)*quiet;}
  /* солнце: сверху жёлтое, к воде розовое, снизу его режут полосы */
  vec3 d=disc();vec2 o=(p-d.xy)/d.z;float r=length(o),v=o.y*.5+.5;
  c+=hot()*glowing()*(.62*exp(-max(r-1.,0.)*3.4)+.2*exp(-max(r-1.,0.)*1.1))*mix(.5,1.,quiet);
  float band=fract(v*10.5+.2),gap=mix(.62,.06,clamp(v/.62,0.,1.));
  float cut=v<.6?smoothstep(gap-.5/(uPx*d.z*.19),gap+.5/(uPx*d.z*.19),band):1.;
  vec3 sun=mix(mix(vec3(1.,.05,.42),uB,.3),mix(vec3(1.,.74,.16),uA,.3)*1.2,smoothstep(.05,.8,v))*mix(.86,1.1,1.-uNight);
  c=mix(c,sun,smoothstep(1.+.7/(uPx*d.z),1.-.7/(uPx*d.z),r)*cut);
  return c;
}
`;

/** «Ретровейв»: Петербург восьмидесятых, которых не было. Машина группы едет к закату, у дороги — вывеска */
export const retro: SceneView = {
  horizon: 172,
  layers(seed) {
    const random = seeded(seed);
    const shift = random() * 7;
    const flat = line(() => 150);
    return [flat, flat, flat, line((x) => 78 + 32 * Math.cos(((x - 390) / 690) * 2 * Math.PI) + 5 * Math.cos((x / 270) * 2 * Math.PI + shift))];
  },
  ground: [0.1, 0.05, 0.16],
  city: { zoom: 1.2, base: () => 171 },
  gear: { wear: 'shades', things: ['rock', 'apple', 'badge'] },
  art: { ...ROADSIDE, draw: drawRoadside },
  backdrop: BACKDROP,
  glsl: /* glsl */ `${STRIP}
float brim(vec2 p){return 0.;}
float hole(vec2 p){return 0.;}
const float FAR=230.;
float wire(float f,float px){return smoothstep(1.15,.15,f*px)+.34*exp(-f*px/3.2);}

/* Рисунок у дороги: свет из второй полосы поверх цвета */
vec3 stand(vec2 q,float size,vec3 c,float show){
  float lod=max(0.,log2(3./(size*uPx)));
  vec4 t=strip(q,0.,lod),l=strip(q,1.,lod);
  c=mix(c,pow(t.rgb,vec3(2.2))*mix(.75,1.1,1.-uNight),t.a*show);
  if(l.a>.01){
    float on=1.;
    if(l.g>.9)on=step(.3,noise(vec2(uTime*3.2,4.)))*(.75+.25*sin(uTime*40.));
    else if(l.g>.1)on=.25+.95*step(.5,fract(uTime*.9-l.g*3.64));
    vec3 tone=l.b>.75?cold():l.b<.2?hot():l.g>.1?vec3(1.,.72,.3):vec3(1.,.03,.06);
    c=mix(c,(tone*1.5+.25*step(.8,l.r))*l.r*on+c*.2,l.a*show);
  }
  return c;
}
/* Сияние вывески: та же картинка, но сильно размытая */
vec3 halo(vec2 q,float size){
  if(q.x<4.||q.x>uArtBox.x-4.)return vec3(0.);
  vec4 l=textureLod(uArt,vec2(q.x/uArtBox.x,1.-(clamp(q.y,2.,uArtBox.y-6.)+uArtBox.y)/(uArtBox.y*uArtBox.z)),max(0.,log2(3.*9.)));
  return mix(hot(),cold(),clamp(l.b/max(l.a,.01),0.,1.))*l.r*exp(-max(-q.y,0.)/10.);
}

/* Горы из проволоки: каждая клетка разрезана на два треугольника, у каждого свой свет */
vec3 peaks(vec2 p,vec3 c){
  float w=52.,u=p.x/w,i=floor(u),f=fract(u);
  float side=smoothstep(120.,560.,abs(p.x-disc().x));
  float a=(16.+74.*hash(i*3.7+uSeed))*(.3+.9*side),b=(16.+74.*hash(i*3.7+3.7+uSeed))*(.3+.9*side),h=mix(a,b,f),y=p.y-uHorizon+3.;
  if(y<0.||y>h+3.)return c;
  float v=y/h*4.,j=floor(v),k=fract(v),flip=mod(i+j,2.),cross_=flip>.5?k-f:k-1.+f,px=uPx*w;
  float tri=step(0.,cross_),shade=hash(i*7.+j*3.+tri*19.+flip);
  vec3 face=mix(vec3(.018,.006,.06),vec3(.12,.02,.17),shade*(.4+.6*v/4.))*mix(.8,1.5,1.-uNight);
  float slope_=(b-a)/w,edge=min(min(min(f,1.-f)*px,min(k,1.-k)*h*.25*uPx/sqrt(1.+slope_*slope_*v*v*.06)),abs(cross_)*px*.42);
  face+=mix(hot(),cold(),clamp(v*.3,0.,1.))*wire(edge/uPx,uPx)*(.32+.5*v/4.);
  float on=smoothstep(h+.8/uPx,h-.8/uPx,y);
  c+=cold()*exp(-abs(y-h)/2.6)*.35;
  return mix(c,mix(face,hot()*.4,.3*exp(-y/12.)),on);
}

/* Город: силуэт с неоновой кромкой и окнами двух цветов */
vec3 neonCity(vec2 w,vec3 c){
  float e=.62/(uCityZoom);
  vec4 t=cityAt(w);
  float around=cityAt(w+vec2(e,0.)).a+cityAt(w-vec2(e,0.)).a+cityAt(w+vec2(0.,e)).a+cityAt(w-vec2(0.,e)).a;
  float big=uTower/141.,x=(w.x-TOWER)/big,tower=0.,rim=0.;
  if(w.y>0.&&w.y<uTower+4.&&abs(x)<14.){
    float d=max((abs(x)-towerHalf(w.y/uTower))*big,w.y-uTower);
    tower=smoothstep(.5,-.5,d*uCityZoom*uPx);rim=wire(abs(d)*uCityZoom,uPx)*step(t.a,.5);
  }
  vec2 q=w/uCityBox.zw;
  float haze=q.x>0.&&q.x<1.&&q.y>-.1?textureLod(uCity,vec2(q.x,1.-clamp(q.y,0.,1.)),4.5).a*step(q.y,1.):0.;
  c+=mix(hot(),cold(),clamp(w.y/70.,0.,1.))*haze*.24*(1.-t.a);
  float solid=max(t.a,tower);
  vec3 wall=mix(vec3(.035,.008,.085),vec3(.1,.02,.17),clamp(w.y/90.,0.,1.));
  wall+=hot()*.16*exp(-w.y/9.);
  if(t.a>.4){
    float id=floor(w.x*.36)+floor(w.y*.25)*331.,sign=step(.5,min(t.r,min(t.g,t.b)));
    wall+=mix(mix(hot(),cold(),step(.5,hash(id*3.)))*1.2,vec3(1.3),sign)*max(t.r,sign)*step(.35,hash(id))*(.6+.4*dusk);
    wall+=mix(hot(),cold(),clamp(w.y/80.,0.,1.))*clamp(4.-around,0.,1.)*1.5;
    wall+=vec3(.9,.5,.9)*smoothstep(.8,1.,t.b)*.22;
  }
  if(tower>0.&&t.a<.5)wall+=cold()*(.18*step(.5,fract(w.y*.24))+.5*smoothstep(uTower*.7,uTower,w.y));
  c=mix(c,wall,solid);
  return c+cold()*rim*1.1;
}

vec3 distant(vec2 p,vec3 c,vec3 fog){
  vec3 d=disc();
  c=peaks(p+vec2(uDrift.x*.3,0.),c);
  c=neonCity((p+vec2(uDrift.x*.5,0.)-uCityBox.xy)/uCityZoom,c);
  float y=uHorizon-1.-p.y;
  if(y>0.){
    /* равнина: линии сходятся под солнцем и бегут на нас */
    float X=(p.x-d.x)/y,go=uTime*.42,Z=FAR/y+go;
    vec3 g=mix(vec3(.03,.007,.07),vec3(.006,.002,.022),smoothstep(0.,60.,y))*mix(.8,1.6,1.-uNight);
    float under=exp(-pow(abs(p.x-d.x)/(d.z*.8+y*.35),2.)*1.6),wave=noise(vec2(p.x*.03,y*.5-uTime*.8))*.6+noise(vec2(p.x*.09,y*1.4+uTime*1.3))*.5;
    g+=mix(hot(),vec3(1.,.5,.2),.35)*under*smoothstep(.36,.7,wave)*.62*glowing();
    g+=hot()*exp(-y/9.)*.55;
    bool road=abs(X)<1.08;
    float fade=smoothstep(2.,22.,y);
    if(!road){
      float u=X/.9,lx=abs(fract(u-.5)-.5)*y*.9,lz=abs(fract(Z)-.5);lz=(.5-lz)*y*y/FAR;
      g+=mix(hot(),cold(),clamp(abs(X)*.16,0.,1.))*(wire(lx,uPx)+wire(lz,uPx))*fade*.75;
    }else{
      g=mix(g,vec3(.012,.006,.03)*(1.+.8*noise(vec2(X*50.,Z*40.))),.8*fade)+mix(hot(),vec3(1.,.5,.2),.35)*under*smoothstep(.45,.75,wave)*.2*glowing();
      g+=vec3(1.,.8,.55)*smoothstep(.02+.6/(y*uPx),.02-.6/(y*uPx),abs(X))*step(.5,fract(Z*.5))*fade*.9;
    }
    g+=cold()*wire(abs(abs(X)-1.08)*y,uPx)*fade*1.2;
    c=g;
  }
  /* пальмы вдоль дороги едут навстречу */
  float roll=fract(uTime*.21);
  for(float n=5.;n>0.;n--){
    float yy=FAR/(2.*n-2.*roll+.4);
    if(yy>150.)continue;
    float k=yy/74.,show=smoothstep(150.,112.,yy)*smoothstep(0.,14.,yy);
    for(float s=-1.;s<2.;s+=2.){
      vec2 q=(p-vec2(d.x+s*1.62*yy,uHorizon-yy))/k;
      float kind=mod(n+(s+1.)*.5+floor(uTime*.21),2.);
      q.x=q.x*s*-1.+(kind>.5?200.-${PALM}.:54.);
      if(q.x>1.&&q.x<${PALM}.-1.&&q.y>0.&&q.y<186.)c=stand(q+vec2(kind*${PALM}.,0.),k,c,show);
    }
  }
  /* машина группы: держится правой полосы и чуть гуляет по ней */
  {
    float yy=narrow()?46.:54.,k=yy*.0132;
    vec2 q=(p-vec2(d.x+(.54+.05*sin(uTime*.5))*yy,uHorizon-yy+.5*sin(uTime*9.)*noise(vec2(uTime*2.,1.))))/k+vec2(${CAR.width / 2}.,0.);
    c+=vec3(1.,.02,.06)*.5*exp(-length((q-vec2(${CAR.width / 2}.,-6.))*vec2(1.,2.6))/17.);
    if(q.x>0.&&q.x<${CAR.width}.&&q.y<60.)c=stand(q+vec2(${CAR.at}.,0.),k,c,1.);
  }
  /* вывеска — на соседнем бугре, справа от фонаря */
  {
    float k=narrow()?.56:.98,x=narrow()?-uRes.x/uPx*.5+52.:min(post()+232.,uRes.x/uPx*.5-70.);
    vec2 q=(p-vec2(x,ridge(x,3)-6.))/k+vec2(${MOTEL.width / 2}.,0.);
    if(!narrow()){
      if(q.x>-60.&&q.x<${MOTEL.width}.+60.&&q.y>-20.&&q.y<230.)c+=halo(vec2(clamp(q.x,2.,${MOTEL.width}.-2.)+${MOTEL.at}.,q.y),k)*.42*exp(-max(max(-q.x,q.x-${MOTEL.width}.),0.)/14.)*exp(-max(q.y-180.,0.)/14.);
      if(q.x>1.&&q.x<${MOTEL.width}.-1.)c=stand(q+vec2(${MOTEL.at}.,0.),k,c,1.);
    }
  }
  return c;
}

/* Ближний холм: та же сетка, но лежит по его форме. По гребню — неоновая нить */
vec3 soil(vec2 p,float d,float sl,float drifts,float fine){
  vec3 g=mix(vec3(.028,.008,.07),vec3(.006,.002,.02),smoothstep(0.,70.,d))*mix(.85,1.5,1.-uNight);
  float v=pow(d+2.,.72)/3.1,dv=.72*pow(d+2.,-.28)/3.1,lz=(.5-abs(fract(v)-.5))/dv;
  float wide=44.+d*.55,u=(p.x-disc().x)/wide,lx=(.5-abs(fract(u)-.5))*wide;
  float deep=exp(-d/64.);
  g+=mix(cold(),hot(),clamp(d/70.,0.,1.))*(wire(lz,uPx)+wire(lx,uPx))*(.18+.62*deep);
  g+=hot()*(1.3*smoothstep(1.5+.6/uPx,1.5-.6/uPx,d)+.32*exp(-d/7.));
  g+=vec3(.5,.3,.5)*pool(p)*(.7+.3*fine);
  return g;
}`,
  finish: /* glsl */ `
/* Строки старого телевизора — едва видно */
vec3 finish(vec3 c,vec2 p){return c*(1.-.09*step(.5,fract(p.y/3.2)));}
`,
};
