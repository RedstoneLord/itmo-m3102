import { seeded } from '../../../lib/landscape';
import { line } from './line';
import type { SceneView } from './view';
import { WATER } from './water';

/** Где у того берега вода */
const SHORE = 204;
/** Через сколько горбатый мостик повторяется, его половина и высота */
const SPAN = 1240;
const HALF = 330;
const RISE = 52;

function bridge(seed: string) {
  const random = seeded(seed);
  return { middle: -70 + random() * 120, flat: 76 + random() * 6 };
}

/** «Набережная»: гранит под ногами, вся ширина Невы и город на том берегу — с отражением */
export const quay: SceneView = {
  horizon: SHORE,
  layers(seed) {
    const { middle, flat } = bridge(seed);
    const water = line(() => SHORE);
    return [
      water,
      water,
      water,
      line((x) => {
        const from = ((((x - middle + SPAN / 2) % SPAN) + SPAN) % SPAN) - SPAN / 2;
        return flat + (Math.abs(from) < HALF ? (RISE * (1 + Math.cos((from / HALF) * Math.PI))) / 2 : 0);
      }),
    ];
  },
  spot(seed) {
    const { middle, flat } = bridge(seed);
    return [middle, flat + RISE, SPAN, 0];
  },
  city: { zoom: 1.28, base: () => SHORE },
  glsl: /* glsl */ `${WATER}
float brim(vec2 p){return uSnow*(2.6+3.4*noise(vec2(p.x*.05,4.))+1.*noise(vec2(p.x*.4,9.)));}

/* Арка мостика: r=1 — её край. Просвет чуть сдвинут — видна толщина свода */
float arch(vec2 p){
  vec2 q=vec2(mod(p.x-uSpot.x+uSpot.z*.5,uSpot.z)-uSpot.z*.5,p.y+6.);
  return length(q/vec2(118.,uSpot.y-17.));
}
float hole(vec2 p){return smoothstep(.006,-.006,arch(p-vec2(-7.,-5.))-1.)*step(arch(p),1.);}

/* За краями панорамы — тот же берег: обычные дома до самого края экрана */
vec2 along(vec2 w){return vec2(w.x<0.?808.+mod(w.x,76.):w.x>924.?808.+mod(w.x-924.,76.):w.x,w.y);}

/* Прогулочный кораблик: x — сколько закрывает, y — огни, z — светлое */
vec3 boat(vec2 q){
  if(abs(q.x)>34.||q.y<0.||q.y>17.)return vec3(0.);
  float s=.8/uPx;
  float hull=smoothstep(s,-s,max(abs(q.x)-(24.+q.y*.7),max(-q.y,q.y-4.6)));
  float cabin=smoothstep(s,-s,max(abs(q.x+3.)-17.+max(q.y-5.,0.)*.35,max(4.-q.y,q.y-10.4)));
  float roof=smoothstep(s,-s,max(abs(q.x+3.)-18.5,abs(q.y-10.8)-.55));
  float mast=smoothstep(s,-s,max(abs(q.x-9.)-.35,abs(q.y-13.)-3.));
  float glass=step(5.4,q.y)*step(q.y,9.2)*step(.22,fract((q.x+3.)*.21))*cabin;
  float beads=smoothstep(.9,.2,length(vec2(fract(q.x*.24)-.5,(q.y-11.8)*.24)*4.))*step(abs(q.x+3.),17.);
  return vec3(max(max(hull,cabin),max(roof,mast)),glass+beads*1.4+smoothstep(1.6,.4,length(q-vec2(9.,16.2)))*2.,max(cabin*.9,roof));
}
vec3 sail(vec2 q,vec3 c,vec3 fog){
  vec3 b=boat(q);
  vec3 body=mix(vec3(.03,.06,.14),vec3(.86,.87,.88),b.z)*(uAir*1.1+uLight*uSun.z*.5);
  c=mix(c,mix(body,fog,.14),min(b.x,1.));
  return c+vec3(1.,.66,.3)*b.y*(.16+1.1*dusk);
}

vec3 distant(vec2 p,vec3 c,vec3 fog){
  float y0=uHorizon;
  vec2 far=p+uDrift*vec2(.7,.5)+vec2(0.,uRise.x*.7);
  vec2 w=along((far-uCityBox.xy)/uCityZoom);
  float raw=(far.x-uCityBox.x)/uCityZoom;
  float span=step(313.,raw)*step(raw,349.);
  /* дальше от середины берег уходит в дымку */
  float shore=1.-.55*smoothstep(80.,-420.,raw)-.55*smoothstep(900.,1300.,raw);
  /* за словами шпиль бледнее: их читают */
  shore*=1.-.6*smoothstep(uWords.x+90.,uWords.x-60.,p.x)*smoothstep(uWords.y-30.,uWords.y+30.,p.y);
  float ship=mod(uTime*5.+uSeed*300.,2600.)-1300.,deck=y0-46.;
  if(w.y>=0.){
    c=mix(c,skyline(w,c,fog,1.,span),shore);
    /* пар над водой держит дома на берегу */
    c=mix(c,fog,.34*exp(-w.y/7.)*(1.-.5*dusk));
  }else{
    float deep=y0-far.y,k=clamp(deep/128.,0.,1.);
    float wave=ripple(p,deep);
    vec3 water=mirror(p,deep,k,wave);
    /* город в воде */
    vec3 streak=vec3(0.);float held=0.;
    for(int i=0;i<7;i++){
      float f=float(i);
      vec2 at=vec2(raw+wave*(1.2+deep*.05)*(1.+f*.2),deep/uCityZoom*(.82+f*.13)+wave*(1.+deep*.14)+f*.5);
      vec4 t=town(along(at),fog);
      streak+=t.rgb*t.a/7.;held+=t.a/7.;
    }
    float keep=(.86-.4*k)*shore;
    water=mix(water,streak/max(held,.01)*mix(.72,.95,dusk),held*keep);
    water+=shine(p,deep,k,wave);
    /* гранит того берега и спуски к воде */
    float wall=smoothstep(3.4,2.6,deep)*(1.-span);
    water=mix(water,vec3(.5,.42,.4)*(uAir*.8+uLight*uSun.z*.3)+WARM*.2*dusk*smoothstep(3.,0.,deep),wall*.6);
    /* зимой по реке идёт лёд */
    if(uSnow>0.)water=frozen(water,p,deep,k,0.);
    c=water;
  }
  if(uSnow<.5)c=gulls(p,c,vec2(uCityBox.x+300.*uCityZoom,y0+58.));
  vec2 q=(p+uDrift*.4-vec2(ship,deck))/1.6;q.y-=sin(uTime*.9)*.35;
  if(uSnow<.5&&abs(q.x)<40.){
    if(q.y>=0.)c=sail(q,c,fog);
    else if(q.y>-24.){
      float wob=(noise(vec2(p.x*.2+uTime*.5,q.y*.8-uTime))-.5)*4.;
      vec3 b=boat(vec2(q.x+wob,-q.y*.8+wob*.4));
      c=mix(c,c*.55,b.x*.7*exp(q.y/14.));c+=vec3(1.,.6,.26)*b.y*dusk*.8*exp(q.y/16.);
    }
  }
  return c;
}

/* Гранит: плита поверху, под ней — кладка; зимой на плите снег */
vec3 soil(vec2 p,float d,float sl,float drifts,float fine){
  float cap=11.,snow=uSnow*smoothstep(4.6+2.*noise(vec2(p.x*.09,2.)),2.6,d);
  float up=d-brim(p);
  /* ряды кладки лежат ровно, хоть мостик и горбатый; вокруг арки — клинья */
  float a=arch(p),level=uSpot.y+40.-p.y;
  float row=floor(level/19.),x=p.x+row*37.;
  float cell=up<cap?floor(p.x/64.):floor(x/58.)+row*71.;
  float seam=up<cap?abs(fract(p.x/64.)-.5)*64.:abs(fract(x/58.)-.5)*58.;
  seam=32.-seam;if(up>=cap)seam-=3.;
  float joint=min(seam,up<cap?20.:min(fract(level/19.),1.-fract(level/19.))*19.);
  if(up>=cap&&a<1.17){
    vec2 q=vec2(mod(p.x-uSpot.x+uSpot.z*.5,uSpot.z)-uSpot.z*.5,p.y+6.);
    float turn=atan(q.x,q.y*118./(uSpot.y-17.))*7.6;
    cell=floor(turn)+500.;joint=min(min(fract(turn),1.-fract(turn))*15.,(1.17-a)*90.);
  }
  float speck=hash2(floor(p*1.6))*.5+noise(p*.7)*.5;
  vec3 stone=mix(vec3(.42,.33,.32),vec3(.36,.35,.38),hash(cell+3.))*(.8+.34*hash(cell*1.7))*(.72+.56*speck);
  float face=up<cap?1.:a<1.?.3:a<1.17?.8:.62;
  stone*=face*(1.-.6*smoothstep(1.1,.2,joint))*(1.-.5*smoothstep(3.,0.,abs(up-cap-1.4)));
  vec3 g=slope(p,d,sl,stone*1.5,.3+.5*speck);
  g+=uLight*max(uSun.z,uMoon.z*.3)*.1*smoothstep(2.4,.6,up)*step(0.,up);
  g+=stone*1.5*pool(p)*(up<cap?1.3:.95);
  vec3 white=slope(p,d,sl,uGround,.5+.4*(drifts-.5))+uGround*pool(p);
  return mix(g,white,snow);
}`,
};
