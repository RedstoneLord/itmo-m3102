import { seeded } from '../../../lib/landscape';
import { line } from './line';
import { drawRoofs, ROWS } from './roofsDrawing';
import { STRIP } from './strip';
import type { SceneView } from './view';

/** Через сколько крыша повторяется; брандмауэр между домами, скат, конёк */
const PERIOD = 640;
const WALL = 74;
const SLOPE = 138;
const LOW = 66;
const HIGH = 110;

/** Где начинается брандмауэр: фонарь (≈ 400 px от середины) стоит на коньке */
const start = (seed: string) => -20 + seeded(seed)() * 60;

/** «Крыши»: ёжик идёт по кровле, за ней — дворы, трубы и окна, на горизонте — купола */
export const roofs: SceneView = {
  horizon: 214,
  layers(seed) {
    const from = start(seed);
    const roof = (x: number) => {
      const at = (((x - from) % PERIOD) + PERIOD) % PERIOD;
      const up = Math.max(0, Math.min(1, Math.min(at - WALL, PERIOD - at) / SLOPE));
      return LOW + (HIGH - LOW) * up;
    };
    const flat = line(() => 150);
    return [
      flat,
      flat,
      flat,
      // Углы чуть скруглены: иначе ёжик на них щёлкает
      line((x) => (roof(x - 14) + roof(x - 7) * 2 + roof(x) * 2 + roof(x + 7) * 2 + roof(x + 14)) / 8),
    ];
  },
  spot: (seed) => [start(seed), PERIOD, WALL, SLOPE],
  city: { zoom: 1.2, base: () => 176 },
  art: { ...ROWS, draw: drawRoofs },
  glsl: /* glsl */ `${STRIP}
float brim(vec2 p){return uSnow*(3.4+3.*noise(vec2(p.x*.045,4.))+.8*noise(vec2(p.x*.4,9.)));}
float hole(vec2 p){return 0.;}

/* Ряд домов: size — во сколько раз крупнее рисунка, n — который в рисунке, far — сколько дымки */
vec3 row(vec2 q,float size,float n,float far,vec3 c,vec3 fog){
  q/=size;
  float lod=max(0.,log2(2./(size*uPx)));
  vec4 t=strip(q,n*2.,lod);
  if(t.a<=.01)return c;
  vec4 l=strip(q,n*2.+1.,lod);
  vec3 mat=pow(t.rgb,vec3(2.2));
  float top=smoothstep(20.,95.,q.y);
  vec3 air=mix(uAir,vec3(dot(uAir,vec3(.3,.5,.2))),.5*uDay);
  vec3 wall=mat*(air*(.5+.6*top)*(1.+1.1*uNight)+uLight*max(uSun.z,uMoon.z*.3)*(.2+.5*top));
  /* из дворов снизу поднимается тёплый свет */
  wall+=mat*WARM*exp(-q.y/34.)*dusk*.5;
  float mist=clamp(far+(1.-far)*.75*exp(-q.y/26.),0.,.95);
  wall=mix(wall,fog+WARM*.1*dusk,mist);
  float on=step(1.-uAwake,fract(l.g*7.+floor(uTime*.02+l.g*9.)*.137));
  vec3 lit=mix(vec3(1.,.5,.17),vec3(1.,.82,.56),fract(l.g*13.));
  wall=mix(wall,lit*(.35+.95*l.r)*(.8+.4*fract(l.g*31.)),l.a*l.r*on*dusk*(1.-far*.55));
  return mix(c,wall,t.a);
}
/* Кирпичная труба: q — от её основания */
vec3 stack(vec2 q,vec2 p,vec3 c){
  if(q.y<52.&&abs(q.x)<21.){
    float a=.8/uPx,level=floor(q.y/6.),joint=min(min(fract(q.x/13.+mod(level,2.)*.5),1.-fract(q.x/13.+mod(level,2.)*.5))*13.,min(fract(q.y/6.),1.-fract(q.y/6.))*6.);
    vec3 brick=mix(vec3(.34,.13,.09),vec3(.52,.25,.16),hash(floor(q.x/13.+mod(level,2.)*.5)+level*31.))*(1.-.45*smoothstep(1.,.2,joint));
    float cap=step(40.,q.y)*step(q.y,45.),pot=step(45.,q.y);
    float body=pot>0.?smoothstep(a,-a,abs(abs(q.x)-8.)-4.4):smoothstep(a,-a,abs(q.x)-(cap>0.?20.:16.5));
    brick=pot>0.?vec3(.3,.13,.09):mix(brick,vec3(.3,.27,.27),cap);
    float side=.5+.5*clamp(q.x/16.*sign(uSun.x-p.x),-1.,1.);
    vec3 g=brick*(uAir*(1.05+.5*uNight)+uLight*max(uSun.z,uMoon.z*.4)*(.12+.75*side))+brick*lamp(p)*.6;
    g=mix(g,uGround*(uAir*.9+uLight*.4*side),uSnow*smoothstep(44.,45.,q.y)*step(q.y,47.5+1.5*noise(vec2(p.x*.2,1.)))*step(abs(q.x),19.5));
    c=mix(c,g,max(body,uSnow*smoothstep(44.,45.,q.y)*step(q.y,47.5)*step(abs(q.x),19.5)));
  }
  return c;
}
vec3 distant(vec2 p,vec3 c,vec3 fog){
  vec2 w=(p+uDrift*.9+vec2(0.,uRise.x)-uCityBox.xy)/uCityZoom;
  if(w.y>=0.)c=skyline(w,c,mix(fog,uSkyLow,.3),1.,0.);
  float glow=.12*dusk;
  c+=WARM*glow*exp(-abs(p.y-190.)/46.);
  c=row(p+uDrift*.8+vec2(500.,uRise.x)-vec2(0.,176.),.5,0.,.62,c,fog);
  c=row(p+uDrift*.6+vec2(140.,uRise.y)-vec2(0.,140.),.82,0.,.36,c,fog);
  c=row(p+uDrift*.34+vec2(60.,uRise.z)-vec2(0.,54.),1.46,1.,.1,c,fog);
  /* труба на нашей крыше, из неё — дым */
  vec2 q=vec2(mod(p.x-uSpot.x,uSpot.y)-uSpot.z-uSpot.w-34.,p.y-104.);
  float up=q.y-52.;
  if(up>-6.&&up<190.){
    float bend=up*.3+(noise(vec2(up*.022-uTime*.3,uSeed))-.5)*up*.55,w=6.+up*.17;
    float s=smoothstep(w,w*.1,abs(q.x-bend))*(.35+.9*fbm(vec2(q.x*.05-bend*.05,up*.03-uTime*.42)))*smoothstep(190.,20.,up)*smoothstep(-6.,2.,up);
    c=mix(c,mix(uSkyLow,vec3(.9),.35*uDay)*mix(.9,.55,uNight)+WARM*.1*dusk,clamp(s,0.,1.)*.62);
  }
  c=stack(q,p,c);
  /* фонарь стоит у своей трубы, а не посреди ската */
  if(uLamp.y>0.)c=stack(vec2(p.x-uLamp.x,p.y-ridge(uLamp.x,3)+6.),p,c);
  return c;
}

/* Кровля: листы с фальцами, слуховое окно; между домами — кирпичный брандмауэр */
vec3 soil(vec2 p,float d,float sl,float drifts,float fine){
  float cell=floor((p.x-uSpot.x)/uSpot.y),at=mod(p.x-uSpot.x,uSpot.y),up=d-brim(p);
  float h=hash(cell+2.);
  vec3 g;
  float dirt=noise(p*.05)*.7+noise(vec2(p.x*.3,p.y*.03))*.3;
  if(at<uSpot.z){
    /* брандмауэр: кирпич под жестяной крышкой */
    float level=200.-p.y,row=floor(level/7.),x=at+mod(row,2.)*8.;
    float joint=min(min(fract(x/16.),1.-fract(x/16.))*16.,min(fract(level/7.),1.-fract(level/7.))*7.);
    vec3 brick=mix(vec3(.36,.15,.1),vec3(.5,.26,.17),hash(floor(x/16.)+row*37.))*(.7+.5*dirt)*(1.-.45*smoothstep(1.,.2,joint));
    if(up<7.)brick=vec3(.2,.22,.27)*(1.+.5*smoothstep(2.,0.,up))*(1.-.6*smoothstep(1.4,0.,abs(up-7.)));
    brick*=1.-.4*smoothstep(12.,0.,min(at,uSpot.z-at));
    g=slope(p,d,sl,brick*1.35,.5)+brick*1.6*pool(p);
  }else{
    vec3 paint=h<.4?vec3(.4,.12,.075):h<.72?vec3(.13,.25,.21):vec3(.2,.23,.31);
    float s=abs(fract(at/31.)-.5)*31.,sheet=floor(at/31.);s=15.5-s;
    float across=abs(fract((p.y+mod(sheet,2.)*29.)/58.)-.5)*58.;across=29.-across;
    vec3 iron=paint*(.94+.13*hash(sheet+cell*31.))*(.84+.34*dirt);
    iron=mix(iron,vec3(.34,.15,.07),(h<.72?.26:.1)*smoothstep(.62,.86,noise(p*.045+cell*7.)));
    /* фальц: светлая грань и тень за ней */
    float seam=smoothstep(1.3,.4,s);
    iron*=1.-.16*smoothstep(1.,.3,across);
    g=slope(p,d,sl,iron*1.3,.35+.3*dirt);
    float side=sign(uSun.x-p.x)*(fract(at/31.)-.5);
    g+=(iron+.05)*seam*(side<0.?.9:-.5)*(uAir*.6+uLight*.3);
    /* мокрое железо отвечает небу */
    g+=mix(uSkyMid,uSkyLow,.4)*.17*(1.-uSnow)*smoothstep(70.,0.,d)*(.7+.5*drifts);
    g+=iron*1.7*pool(p)*(1.+seam*.6);
    /* конёк */
    g=mix(g,slope(p,d,sl,paint*2.1,.6)+paint*2.*pool(p),smoothstep(4.6,3.8,up)*step(0.,up));
    g*=1.-.45*smoothstep(1.6,0.,abs(up-5.2));
    if(uSnow>0.){
      float low=58.+24.*noise(vec2(p.x*.03,cell+3.))+7.*noise(vec2(p.x*.16,cell)),lies=smoothstep(low+1.2,low-1.2,up);
      g*=1.-.35*smoothstep(low+9.,low,up);
      vec3 white=slope(p,d,sl,uGround,.42+.5*(drifts-.4))+uGround*pool(p);
      white*=1.-.1*seam;
      g=mix(g,white,max(lies,smoothstep(12.,9.,up)));
    }
    /* слуховое окно: полукруглое, с тёплым светом */
    float mid=uSpot.z+(uSpot.y-uSpot.z)*(h<.5?.36:.4);
    vec2 q=vec2(at-mid,p.y-50.);
    float out1=q.y>16.?length(vec2(q.x,q.y-16.))-25.:abs(q.x)-25.,in1=q.y>16.?length(vec2(q.x,q.y-16.))-16.:abs(q.x)-16.;
    float a=.8/uPx,low=smoothstep(-a,a,q.y+8.);
    g*=1.-.5*smoothstep(16.,0.,out1)*smoothstep(-14.,-2.,q.y)*step(0.,out1);
    float body=smoothstep(a,-a,out1)*low;
    if(body>0.){
      vec3 rim=mix(vec3(.62,.58,.52),vec3(.9,.93,1.),uSnow*smoothstep(.2,.7,q.y/40.));
      vec3 f=slope(p,6.,0.,rim,.5)*mix(1.,.6,smoothstep(-6.,0.,out1+6.)*0.)+rim*pool(p);
      f*=1.-.35*smoothstep(2.,0.,abs(in1-1.5));
      float bar=min(abs(q.x),min(abs(q.y-16.),abs(q.y-2.)+0.));
      vec3 glass=mix(mix(uSkyMid,uSkyLow,.5)*.5,mix(vec3(1.,.55,.2),vec3(1.,.78,.44),smoothstep(-6.,30.,q.y))*1.05,dusk);
      glass*=.75+.35*noise(q*.12+cell*3.);
      glass=mix(glass,vec3(.3,.26,.24)*(uAir+.1),smoothstep(1.5,.7,bar));
      f=mix(f,glass,smoothstep(a,-a,in1)*smoothstep(-a,a,q.y+3.));
      g=mix(g,f,body);
    }
    /* свет из окна ложится на железо */
    g+=(iron*2.+uSnow*.25)*vec3(1.,.55,.2)*dusk*.8*exp(-max(length(q-vec2(0.,8.))-18.,0.)/16.)*(1.-body);
  }
  return g;
}`,
};
