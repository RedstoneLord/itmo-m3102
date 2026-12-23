import { BANK, CEL, CROWN, drawCel, STOP, TOWER, TRAIN, TRUNK } from './animeDrawing';
import { line } from './line';
import { STRIP } from './strip';
import type { SceneView } from './view';

/** Небо гуще общего, в нём — облако до зенита; ночью — Млечный Путь и комета. Ниже горизонта — то же небо, отражённое в воде */
const BACKDROP = /* glsl */ `
float post(){return uLamp.y>0.?uLamp.x:min(410.,uRes.x/uPx*.5-20.);}
bool narrow(){return uRes.x/uPx<900.;}
vec3 vivid(vec3 c,float k){return max(mix(vec3(dot(c,vec3(.3,.55,.15))),c,k),0.);}
vec3 source(){return mix(uMoon,uSun,step(.02,uSun.z));}
float power(){return max(uSun.z,uMoon.z*.34);}
float lod(){return max(0.,log2(2.5/uPx));}

/* Груда шаров тремя тонами, как заливка на плёнке: свет, полутень, тень; границы неровные — кистью */
vec3 toned(vec4 t,vec2 p,vec3 lit,vec3 half_,vec3 dark,float rough){
  vec2 n=(t.rg-.5)*2.04;float z=sqrt(max(0.,1.-dot(n,n)));
  vec2 to=source().xy-p;
  vec3 l=normalize(vec3(to/(length(to)+40.),.34));
  float k=dot(vec3(n,z),l)+(t.b-.5)*.7+(fbm(p*rough)-.47)*.42-.1*uDay;
  vec3 c=mix(dark,half_,smoothstep(-.1,.08,k));
  c=mix(c,lit,smoothstep(.4,.52,k));
  /* край против солнца горит */
  return c+uLight*uSun.z*smoothstep(.45,1.,length(n))*exp(-length(to)/150.)*.7;
}
vec3 cloud(vec4 t,vec2 p,float up,vec3 c,float far){
  vec3 lit=min(uLight*power()*(1.05+.07*uDay)+uAir*.42,vec3(1.2)),half_=uAir*mix(.86,.92,uDay)+uLight*power()*mix(.27,.13,uDay),dark=mix(uAir*.62,uSkyMid,.35)+uLight*power()*.08;
  vec3 k=toned(t,p,lit,half_,dark,.045);
  vec3 haze=mix(uSkyLow,uSkyMid,.18)+uLight*uSun.z*.12;
  return mix(c,mix(k,haze,clamp(far+.75*exp(-up/46.),0.,.95)),smoothstep(.25,.75,t.a));
}
/* Млечный Путь наискось через всё небо */
vec3 galaxy(vec2 p){
  float s=p.y-(330.+p.x*.42),wide=exp(-s*s/14000.),n=fbm(p*.011+uSeed),rift=smoothstep(.35,.62,fbm(p*vec2(.009,.013)+7.)+.25*exp(-s*s/700.)-.12);
  vec3 c=mix(vec3(.12,.12,.52),mix(uB,vec3(.42,.6,1.),.6),n)*wide*(.08+.46*n)*(1.-.75*rift);
  for(int i=0;i<2;i++){
    float size=i<1?7.:12.;vec2 g=floor(p/size),q=(fract(p/size)-.5)*size;float h=hash2(g+3.+float(i)*50.);
    q-=(vec2(hash(h*311.),hash(h*173.))-.5)*size*.8;
    if(h>1.-(i<1?.24:.16)*wide)c+=mix(vec3(.75,.85,1.),vec3(1.,.9,.8),hash(h*41.))*smoothstep(1.,.15,length(q))*(.2+.8*hash(h*77.))*(.7+.3*sin(uTime*1.7+h*200.));
  }
  return c;
}
/* Комета: хвост — в двух акцентах, рядом летят осколки */
vec3 comet(vec2 p){
  vec2 head=narrow()?vec2(-90.,330.):vec2(post()-440.,500.),way=normalize(vec2(1.,.34)),q=p-head;
  float size=narrow()?.55:1.;q/=size;
  float a=dot(q,way),o=dot(q,vec2(-way.y,way.x))-a*a*.00016;
  vec3 c=vec3(1.,.98,.95)*(2.2*exp(-length(q)/3.4)+.5*exp(-length(q)/15.))+uA*.22*exp(-length(q)/52.);
  if(a>-8.){
    float on=smoothstep(-6.,6.,a),w=2.4+a*.05,rays=.55+.7*noise(vec2(o/w*3.4,a*.006-uTime*.35));
    c+=mix(vec3(1.),uA,smoothstep(0.,150.,a))*on*exp(-o*o/(w*w))*exp(-a/250.)*1.15*rays;
    float o2=o+a*.1+a*a*.00012,w2=1.8+a*.035;
    c+=mix(vec3(.8,.9,1.),uB,smoothstep(0.,110.,a))*on*exp(-o2*o2/(w2*w2))*exp(-a/330.)*.95*(.6+.6*noise(vec2(o2/w2*3.,a*.008-uTime*.5)));
  }
  for(int i=0;i<5;i++){
    float k=float(i),l=hash(k*5.+2.);
    vec2 d=q-way*(26.+k*37.)-vec2(-way.y,way.x)*(-14.-52.*l);float t=dot(d,way),s=dot(d,vec2(-way.y,way.x));
    c+=mix(uB,vec3(1.),.4)*(exp(-length(d)/1.7)*1.3+step(0.,t)*exp(-s*s/2.2)*exp(-t/(26.+30.*l))*.6);
  }
  return c;
}

vec3 backdrop(vec2 p){
  float deep=uHorizon-p.y,wet=step(0.,deep);
  if(deep>0.){
    /* вода: рябь мельче к горизонту, отражение вытянуто */
    p.x+=(noise(vec2(p.x*.05+uTime*.5,deep*.55-uTime*.7))-.5)*(1.+deep*.2);
    p.y=uHorizon+deep*2.3+(noise(vec2(p.x*.03,deep*.9+uTime*.4))-.5)*deep*.5;
  }
  float t=clamp((p.y-uHorizon)/(uTop-uHorizon),0.,1.);
  vec3 c=vivid(sky(p,uHorizon),mix(1.22,1.32,uDay));
  c+=vec3(0.,.075,.12)*uDay*(1.-t)*(1.-t)+vec3(.12,.0,.1)*(1.-uDay)*(1.-uNight)*smoothstep(.1,.4,t)*smoothstep(.9,.4,t);
  float quiet=mix(1.,.35,smoothstep(uWords.x+110.,uWords.x-140.,p.x)*smoothstep(uWords.y-60.,uWords.y+30.,p.y));
  if(uNight>0.)c+=(galaxy(p)*quiet+comet(p)*(1.-.6*wet))*uNight;
  /* самолёт тянет след */
  if(uDay>0.&&!narrow()){
    float go=mod(uTime*7.,1500.)-250.;vec2 a=vec2(-180.+go,470.+go*.17),d=p-a;
    float s=dot(d,normalize(vec2(-1.,-.17))),o=abs(dot(d,normalize(vec2(-.17,1.))));
    if(s>0.)c=mix(c,vec3(1.),smoothstep(1.+s*.011,.2,o-.3)*exp(-s/420.)*.75*uDay*quiet);
  }
  float up=p.y-uHorizon;
  /* дальняя гряда облаков: отражена через раз, чтобы стыка не было */
  vec2 b=vec2((p.x+uDrift.x*.95+uTime*.9)/.84,up/.84);float cell=floor(b.x/${BANK.width}.),x=b.x-cell*${BANK.width}.;
  if(mod(cell,2.)>.5)x=${BANK.width}.-x;
  if(b.y<${BANK.height}.){
    vec4 k=strip(vec2(clamp(x,1.,${BANK.width}.-1.)+${BANK.at}.,b.y),0.,lod());
    if(mod(cell,2.)>.5)k.r=1.-k.r;
    if(k.a>.01)c=cloud(k,p,up,c,.3);
  }
  /* облако до зенита: чуть клубится */
  float size=narrow()?.56:.86;
  vec2 q=(p+uDrift*.9-vec2(narrow()?-60.:post()-385.,uHorizon))/size;q.x-=6.*sin(uTime*.021);
  q+=(vec2(noise(p*.024+uTime*.05),noise(p*.024-uTime*.05+9.))-.5)*5.;
  if(q.x>1.&&q.x<${TOWER.width}.-1.){vec4 k=strip(q,0.,lod());if(k.a>.01)c=cloud(k,p,up,c,0.);}
  /* солнце в объективе: блики на прямой через середину кадра */
  if(uSun.z>0.&&wet<.5){
    vec2 mid=vec2(230.,330.),line_=mid-uSun.xy;
    for(int i=0;i<4;i++){
      float k=float(i),r=mix(9.,30.,hash(k*3.+1.));vec2 d=abs(p-uSun.xy-line_*(.7+k*.52));
      float hex=max(d.x*.866+d.y*.5,d.y)-r;
      c+=mix(uLight,vec3(.5,.9,1.),hash(k*7.))*smoothstep(.8,-.8,hex)*(.035+.05*smoothstep(-3.,0.,hex))*uSun.z*quiet;
    }
  }
  if(wet>.5){
    float near_=clamp(deep/100.,0.,1.);
    c=mix(c*mix(vec3(.9,.96,1.),vec3(.5,.66,.84),near_),mix(uSkyLow,uSkyMid,.3),.1);
  }
  return c;
}
`;

/** «Аниме»: лето, которое не кончается. Электричка идёт по мелкой воде, на станции «Кронва» ждёт кошка, ночью над ней — комета */
export const anime: SceneView = {
  horizon: 196,
  layers() {
    const flat = line(() => 120);
    return [flat, flat, flat, line((x) => 88 + 15 * Math.cos(((x - 560) / 1150) * 2 * Math.PI) + 4 * Math.cos((x / 410) * 2 * Math.PI))];
  },
  noAurora: true,
  blue: true,
  orbit: { sun: [0.06, 0.27], moon: 0.16 },
  city: { zoom: 0.72, base: () => 196 },
  gear: { wear: 'band', things: ['flower', 'apple', 'mush', 'rock', 'badge'] },
  art: { ...CEL, draw: drawCel },
  backdrop: `${STRIP}${BACKDROP}`,
  glsl: /* glsl */ `
const float WATER=142.;
float bare(){return step(.5,uGround.r)*uBare;}
/* Лепестки весной и летом, клён осенью, иней зимой */
vec3 leaf(){return mix(mix(vec3(.95,.4,.56),vec3(.95,.2,.05),bare()),vec3(.84,.74,.9),uSnow);}

float gust(float x){return smoothstep(.35,.85,noise(vec2(x*.0075-uTime*.42,uTime*.07)));}
/* Травинки одного ряда: верх травы над его низом */
float blades(float x,float row){
  float u=x/3.4+row*17.3,id=floor(u),h=(5.+10.*hash(id+row*31.))*(.45+.75*noise(vec2(x*.02,row*5.)));
  return h*pow(max(0.,1.-abs(fract(u)-.5)*2.),.75);
}
float brim(vec2 p){
  float lean=(gust(p.x)*7.+1.5*sin(uTime*1.3+p.x*.05))*clamp((p.y-ridge(p.x,3))/12.,0.,1.);
  return max(blades(p.x+lean,1.),blades(p.x*.93+lean,2.))*mix(1.,.45,uSnow)+uSnow*2.;
}
float hole(vec2 p){return 0.;}

/* Цветное из рисунка: q — место, far — сколько дымки */
vec3 made(vec2 q,vec2 p,float far,vec3 c,vec3 fog){
  vec4 t=strip(q,1.,lod());
  if(t.a<=.01)return c;
  vec4 l=strip(q,2.,lod());
  vec3 mat=mix(pow(t.rgb,vec3(2.2)),mix(uA,vec3(dot(uA,vec3(.33))),.12)*.75,l.b*l.a);
  vec3 k=mat*(vivid(uAir,1.2)*(1.15+.6*uNight)+uLight*power()*.75);
  /* окно светит само, табличка (зелёный — ноль) — своими красками */
  vec3 glow=mix(mat*vec3(1.3,1.12,.86),mix(vec3(1.25,.92,.52),vec3(1.2,1.05,.8),l.g)*1.1,step(.08,l.g));
  k=mix(k,glow*l.r,l.a*step(.02,l.r)*dusk*.95);
  return mix(c,mix(k,fog,far),t.a);
}
/* Столбы вдоль пути и провода между ними */
vec3 wires(vec2 q,vec3 c,vec3 fog){
  if(q.y<0.||q.y>112.)return c;
  const float GAP=236.;
  float v=fract((q.x-post()+60.)/GAP),x=(v<.5?v:v-1.)*GAP,a=.8/uPx,ink=smoothstep(a,-a,max(abs(x)-2.1+q.y*.007,q.y-104.));
  ink=max(ink,smoothstep(a,-a,max(abs(q.y-92.)-1.1,abs(x)-15.)));
  ink=max(ink,smoothstep(a,-a,max(abs(q.y-80.)-1.,abs(x+5.)-10.)));
  ink=max(ink,smoothstep(a,-a,max(abs(q.y-94.8)-1.8,abs(abs(x)-12.)-1.1)));
  ink=max(ink,smoothstep(a,-a,max(abs(x-4.6)-2.7,abs(q.y-69.)-5.)));
  float sag=4.*v*(1.-v);
  float wire=min(min(abs(q.y-96.4+sag*13.),abs(q.y-95.8+sag*16.)),min(abs(q.y-80.+sag*11.),abs(q.y-59.)));
  ink=max(ink,smoothstep(.42+a,.42-a,wire)*.8);
  vec3 dark=mix(uAir*.2,fog,.16)+vec3(.012,.014,.03);
  return mix(c,dark,ink);
}
/* Путь, поезд и станция; q.y — над водой */
vec3 stop(vec2 q,vec2 p,vec3 c,vec3 fog){
  c=wires(q,c,fog);
  float a=.8/uPx;
  /* эстакада едва над водой */
  if(q.y<11.&&q.y>0.){
    float pile=abs(mod(q.x,26.)-13.);
    vec3 k=mix(vec3(.13,.14,.2),vec3(.3,.32,.4),step(7.6,q.y))*(uAir*1.4+uLight*power()*.7);
    c=mix(c,k,max(smoothstep(5.-a,5.+a,q.y),smoothstep(2.2+a,2.2-a,pile)));
    c+=uLight*power()*.5*smoothstep(1.,.2,abs(q.y-10.2));
  }
  float mid=narrow()?-80.:post()-318.;
  /* приходит, стоит, уходит */
  float t=mod(uTime-28.,52.),go=t<12.?pow(1.-t/12.,2.)*1900.:t<21.?0.:-pow((t-21.)/12.,2.)*1900.;
  vec2 k=vec2(q.x-mid-go+${TRAIN.width / 2}.,q.y-9.);
  if(t<33.&&k.x>0.&&k.x<${TRAIN.width}.&&k.y>0.&&k.y<${TRAIN.height}.)c=made(k+vec2(${TRAIN.at}.,0.),p,.06,c,fog);
  /* свет фар и окон на воде и в дымке */
  if(t<33.)c+=vec3(1.,.78,.4)*dusk*.1*exp(-length(vec2(max(abs(q.x-mid-go)-${TRAIN.width / 2}.,0.),q.y-30.))/30.);
  vec2 s=vec2(q.x-mid+${STOP.width / 2}.,q.y);
  if(s.x>0.&&s.x<${STOP.width}.&&s.y<${STOP.height}.)c=made(s+vec2(${STOP.at}.,0.),p,.02,c,fog);
  c+=vec3(1.,.78,.42)*dusk*.2*exp(-length(s-vec2(223.,96.))/20.);
  return c;
}
/* Летящие лепестки: кувыркаются, поэтому то широкие, то ребром */
float petals(vec2 p,float size,float speed,float big,float seed){
  p.x+=uTime*speed;p.y+=uTime*speed*.36+sin(uTime*.6+p.x*.012+seed)*14.;
  vec2 g=floor(p/size);float r=hash2(g+seed);if(r>.34)return 0.;
  vec2 o=(vec2(hash(r*71.),hash(r*113.))-.5)*.6,q=(fract(p/size)-.5-o)*size;
  float t=uTime*(1.1+r*3.)+r*60.,s=sin(t),k=cos(t*.7);
  q=vec2(q.x*k-q.y*s,q.x*s+q.y*k);
  return smoothstep(1.,.65,length(q/vec2(big,big*(.25+.45*abs(k)))));
}

vec3 distant(vec2 p,vec3 c,vec3 fog){
  float a=.8/uPx,deep=uHorizon-p.y;
  vec3 haze=mix(fog,uSkyLow,.4);
  /* город на горизонте и он же в воде */
  vec2 w=(p+uDrift*.92-uCityBox.xy)/uCityZoom;
  if(deep>0.)w=vec2(w.x+(noise(vec2(p.x*.1+uTime*.4,deep*.8-uTime*.6))-.5)*(1.5+deep*.16),-w.y*1.25);
  vec4 t=town(w,haze);
  c=mix(c,mix(t.rgb,haze,mix(.32,.5,uDay)),t.a*(deep>0.?.55:1.));
  c=mix(c,haze,.5*exp(-abs(deep)/9.));
  if(deep>0.){
    /* дорожка от солнца и луны, строчки ряби */
    vec3 from=source();
    float lane=exp(-abs(p.x-from.x)/(12.+deep*.55)),row=noise(vec2(p.x*.045+uTime*.25,deep*1.15-uTime*.55));
    c+=uLight*power()*lane*smoothstep(.5,.78,noise(vec2(p.x*.2,deep*1.3+uTime*1.1)))*1.1;
    c=mix(c,mix(uSkyLow,vec3(1.),.35*uDay)*mix(.7,1.,uDay),smoothstep(.78,.9,row)*.32);
  }
  /* станция: выше уреза — сама, ниже — отражение */
  vec2 q=p+vec2(uDrift.x*.4,uRise.x);float y=q.y-WATER;
  if(y>0.)c=stop(vec2(q.x,y),p,c,haze);
  else{
    float wob=(noise(vec2(p.x*.09+uTime*.5,y*.6-uTime*.8))-.5)*(1.4-y*.09);
    c=mix(c,stop(vec2(q.x+wob,-y*1.12),p,c,haze)*vec3(.8,.88,.96),.62);
  }
  /* дерево у фонаря */
  if(!narrow()){
    float foot=post()+186.;vec2 k=p+vec2(uDrift.x*.12,uRise.z)-vec2(foot,ridge(foot,3)-6.);
    vec2 b=k+vec2(${TRUNK.root}.,0.);
    if(b.x>0.&&b.x<${TRUNK.width}.&&b.y<${TRUNK.height}.){
      vec4 l=strip(b+vec2(${TRUNK.at}.,0.),1.,lod());
      vec3 mat=pow(l.rgb,vec3(2.2));
      c=mix(c,mat*(uAir*1.1+uLight*power()*.8+WARM*(lamp(p)*1.6+pool(p)*.9)),l.a);
    }
    float sway=sin(uTime*.7+k.y*.012)*2.2+gust(p.x)*3.;
    vec2 r=k-vec2(-262.+sway*smoothstep(120.,420.,k.y),142.);
    r+=(vec2(noise(p*.09+uTime*.5),noise(p*.09-uTime*.4+5.))-.5)*2.4;
    if(r.x>1.&&r.x<${CROWN.width}.-1.&&r.y>1.&&r.y<${CROWN.height}.-1.){
      vec4 l=strip(r+vec2(${CROWN.at}.,${CROWN.y}.),0.,lod());
      if(l.a>.01){
        vec3 tint=leaf(),air=vivid(uAir,1.1);
        vec3 lit=tint*(uLight*power()*1.15+air*.75)+uLight*power()*.12,half_=tint*(air*.85+uLight*power()*.32),dark=tint*vec3(.62,.5,.78)*(air*.72+uLight*power()*.12);
        vec3 k3=toned(l,p,lit,half_,dark,.11);
        float d=length((p-uLamp)*vec2(1.,1.1));
        k3+=tint*WARM*uLampOn*(1.5*exp(-d/62.)+.34*exp(-d/170.))*(.45+.55*smoothstep(-.4,.7,dot((l.rg-.5)*2.,normalize(uLamp-p))));
        c=mix(c,k3,smoothstep(.3,.7,l.a));
      }
    }
  }
  float quiet=mix(1.,.12,smoothstep(uWords.x+120.,uWords.x-60.,p.x)*smoothstep(uWords.y-30.,uWords.y+60.,p.y));
  if(uSnow<.5){
    float f=max(petals(p,74.,26.,3.,1.)*.8,petals(p,128.,44.,4.6,5.));
    c=mix(c,leaf()*(uAir*1.1+uLight*power()*.9+lamp(p)*2.)+.02,f*quiet*.92);
  }
  return c;
}

/* Луг: ряды травинок друг за другом, по ним бежит ветер */
vec3 soil(vec2 p,float d,float sl,float drifts,float fine){
  float blow=gust(p.x+d*.6);
  vec3 low=mix(uGround*vec3(.5,.62,.8),vec3(.62,.72,.95),uSnow),high=mix(mix(uGround*1.35,vec3(.62,.72,.14),.3),vec3(1.),uSnow),mat=low;
  if(uSnow<.5){
    /* ближний ряд закрывает дальние */
    for(int i=3;i>=0;i--){
      float row=ceil(d/8.)+float(i),y=row*8.-d;
      float x=p.x+(blow*8.+1.5*sin(uTime*1.3+p.x*.05+row))*clamp(y/16.,0.,1.),top=blades(x*(.9+.05*mod(row,3.)),row+3.)*1.7;
      if(y<top){float v=y/18.;mat=mix(low*(.75+.3*hash(row)),high,clamp(v+blow*.35,0.,1.));break;}
    }
  }else mat=mix(low,high,smoothstep(.3,.7,drifts+.2*fine));
  vec3 g=slope(p,d,sl,mat,.35+.4*drifts)+mat*pool(p);
  g+=mat*uLight*power()*blow*.35*exp(-d/50.);
  /* цветы в траве и осыпавшиеся лепестки */
  vec2 k=vec2(p.x,d+sl*0.),cell=floor(k/vec2(19.,13.)),q=(fract(k/vec2(19.,13.))-.5)*vec2(19.,13.);
  float h=hash2(cell+uSeed);
  q-=(vec2(hash(h*31.),hash(h*57.))-.5)*vec2(11.,6.);
  if(h<.2&&uSnow<.5){
    float star=length(q)-1.7-.7*cos(atan(q.y,q.x)*5.);
    vec3 tint=h<.09?vec3(.95,.93,.85):leaf()*1.1;
    g=mix(g,tint*(uAir*1.1+uLight*power()*.75+pool(p)*1.2),smoothstep(.5,-.5,star));
    g=mix(g,vec3(.95,.66,.12)*(uAir+uLight*power()*.7+pool(p)),smoothstep(1.1,.5,length(q)));
  }
  float by=exp(-abs(p.x-post()-150.)/190.);
  vec2 e=vec2(p.x+d*.4,d*1.6),f=floor(e/9.),z=(fract(e/9.)-.5)*9.;float m=hash2(f+3.);
  if(m<.42*by&&!narrow())g=mix(g,leaf()*(uAir*1.1+uLight*power()*.8+pool(p)*1.1),smoothstep(1.,.6,length((z-(vec2(hash(m*91.),hash(m*17.))-.5)*4.)/vec2(2.5,1.7))));
  return g;
}`,
};
