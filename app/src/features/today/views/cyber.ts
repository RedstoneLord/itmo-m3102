import { seeded } from '../../../lib/landscape';
import { drawNeon, FAR, GAP, NEON } from './cyberDrawing';
import { line } from './line';
import { STRIP } from './strip';
import type { SceneView } from './view';

/** Небо мегаполиса: смог, который подсвечен снизу. Солнце днём — мутный диск, ночью звёзд нет: их заменяют прожекторы */
const BACKDROP = /* glsl */ `
float post(){return uLamp.y>0.?uLamp.x:min(410.,uRes.x/uPx*.5-20.);}
bool narrow(){return uRes.x/uPx<900.;}
/* Просвет между домами, где стоит голограмма */
float vista(){return narrow()?-uRes.x/uPx*.5+128.:post()-226.;}
vec3 hot(){return mix(vec3(1.,.08,.36),uB,.5);}
/* Холодный — всегда голубой: смешанный с янтарным акцентом он становился серым. Первый акцент — в жёлтых вывесках */
vec3 cold(){return mix(vec3(.02,.74,.95),uA,.12);}
vec3 sign_(){return mix(vec3(1.,.8,.06),uA,.55);}
vec3 smog(){return mix(mix(vec3(.008,.115,.15),hot()*.14,.2),mix(vec3(.62,.44,.3),vec3(.42,.5,.5),.35),uDay);}

vec3 backdrop(vec2 p){
  float t=clamp((p.y-uHorizon)/(uTop-uHorizon),0.,1.);
  vec3 top=mix(vec3(.006,.012,.03),vec3(.035,.085,.13),uDay),mid=mix(vec3(.01,.045,.085),vec3(.15,.22,.25),uDay);
  vec3 c=mix(smog()*1.15,mid,smoothstep(0.,.38,t));
  c=mix(c,top,smoothstep(.25,.95,t));
  /* свет города на низких тучах */
  vec2 q=vec2(p.x*.0032+uTime*.006,p.y*.0085);
  float n=fbm(q+vec2(uSeed,fbm(q*1.7-uTime*.004)));
  float under=exp(-pow((p.x-vista())/360.,2.));
  c+=mix(cold(),hot(),smoothstep(-300.,260.,p.x-vista()))*smoothstep(.42,.8,n)*(.05+.13*under)*mix(1.,.25,uDay)*smoothstep(.02,.3,t)*smoothstep(1.05,.4,t);
  c+=mix(smog(),hot()*.16,.35*under*(1.-uDay))*(.35+1.5*under)*exp(-max(p.y-uHorizon,0.)/90.)*mix(1.,.4,uDay);
  if(uSun.z>0.){float r=length(p-uSun.xy);c+=vec3(1.,.72,.42)*uSun.z*(.5*exp(-r/90.)+.55*smoothstep(27.,24.,r));}
  /* прожекторы шарят по тучам */
  if(uDay<1.)for(float i=0.;i<3.;i++){
    vec2 o=p-vec2(vista()+(i-1.)*330.+40.,uHorizon-30.);float a=sin(uTime*(.09+.03*i)+i*2.4)*.55;
    vec2 d=vec2(o.x*cos(a)-o.y*sin(a),o.x*sin(a)+o.y*cos(a));
    float w=2.+d.y*.055;
    c+=mix(cold(),vec3(.8,.95,1.),.5)*step(0.,d.y)*exp(-pow(d.x/w,2.))*.11*exp(-d.y/420.)*(1.-uDay)*(.7+.6*n);
  }
  return c;
}
`;

/** «Киберпанк»: Петербург, где дождь не кончился и через пятьдесят лет. На площади — голограмма ёжика, под ней лавки, над ней машины */
export const cyber: SceneView = {
  horizon: 150,
  layers(seed) {
    const shift = seeded(seed)() * 60;
    // Площадки и пандусы между ними: углы скруглены, иначе ёжик на них щёлкает
    const level = (x: number) => {
      const at = Math.abs(((((x - 440 - shift) % 920) + 920) % 920) - 460);
      return 66 + 36 * Math.max(0, Math.min(1, (at - 120) / 170));
    };
    const deck = (x: number) => [-36, -18, 0, 18, 36].reduce((sum, near) => sum + level(x + near) / 5, 0);
    const flat = line(() => 120);
    return [flat, flat, flat, line(deck)];
  },
  ground: [0.09, 0.11, 0.15],
  gear: { wear: 'visor', things: ['snail', 'apple', 'badge'] },
  art: { ...NEON, draw: drawNeon },
  backdrop: BACKDROP,
  glsl: /* glsl */ `${STRIP}
float brim(vec2 p){return 0.;}
float hole(vec2 p){return 0.;}

vec3 tube(float tone){return tone<.17?hot():tone<.5?vec3(1.,.62,.3):tone<.83?sign_():cold();}

/* Дальние башни: в дымке остаются силуэт и окна */
vec3 megacity(vec2 q,float size,float far,vec3 c){
  q/=size;q.x=mod(q.x,${FAR}.);
  float lod=max(0.,log2(2./(size*uPx)));
  vec4 t=q.x<1.||q.x>${FAR}.-1.?vec4(0.):strip(q,2.,lod);
  if(t.a<=.01)return c;
  vec3 wall=mix(vec3(.01,.02,.035),vec3(.05,.09,.12),t.b)*mix(1.,3.4,uDay);
  float on=step(1.-uAwake,fract(t.g*7.+floor(uTime*.03+t.g*9.)*.137));
  wall+=(t.g>.985?mix(cold(),hot(),step(.5,t.b))*1.5:mix(vec3(1.,.66,.36),cold(),step(.45,fract(t.g*5.)))*on)*t.r*mix(.75,.14,uDay);
  /* внизу смог гуще */
  return mix(c,mix(wall,smog()*mix(1.25,1.05,uDay)+c*.25,clamp(far+(1.-far)*exp(-q.y/60.),0.,1.)),t.a);
}

/* Ближний ряд: стены мокрые, свет — из полосы огней. y — от земли: у подножия стоит светящийся туман */
vec3 street(vec2 q,vec3 c,float wet){
  q.x=mod(q.x,uArtBox.x);
  float lod=max(wet,log2(2./uPx));
  if(q.x<1.||q.x>uArtBox.x-1.)return c;
  vec4 t=strip(q,0.,lod);
  if(t.a<=.01)return c;
  vec4 l=strip(q,1.,lod);
  vec3 mat=pow(t.rgb,vec3(2.2));
  vec3 wall=mat*(mix(vec3(.7,1.,1.2),vec3(2.6,2.5,2.4),uDay)+hot()*exp(-q.y/50.)*2.4*(1.-uDay)+cold()*smoothstep(60.,240.,q.y)*1.2*(1.-uDay));
  if(l.a>.01){
    float warm=step(.17,l.b)*step(l.b,.5),bad=step(.95,l.g),blink=step(l.g,.05)*step(.5,1.-l.b);
    float on=mix(1.,step(1.-uAwake,fract(l.g*7.+floor(uTime*.03+l.g*9.)*.137)),warm*step(l.g,.93));
    on*=mix(1.,step(.36,noise(vec2(uTime*2.6,4.)))*(.7+.3*sin(uTime*47.)),bad)*mix(1.,.25+.75*step(.5,fract(uTime*.4)),blink);
    vec3 glow=tube(l.b)*1.25+.22*smoothstep(.85,1.,l.r);
    wall=mix(wall,glow*l.r*on*mix(1.,.62,uDay)+wall*.3,l.a*mix(1.,.75,uDay));
  }
  wall=mix(wall,smog()*1.3,.1+.62*exp(-q.y/22.));
  return mix(c,wall,t.a);
}
/* Сияние вывесок в мокром воздухе — та же полоса огней, сильно размытая */
vec3 halo(vec2 q){
  q.x=mod(q.x,uArtBox.x);
  vec3 s=vec3(0.);
  for(float k=0.;k<2.;k++){
    vec4 l=textureLod(uArt,vec2(q.x/uArtBox.x,1.-(clamp(q.y,2.,uArtBox.y-6.)+uArtBox.y)/(uArtBox.y*uArtBox.z)),4.2+k*1.3);
    s+=mix(hot(),cold(),smoothstep(.25,.75,l.b/max(l.a,.01)))*l.r*(1.-.35*k);
  }
  return s*exp(-max(-q.y,0.)/14.)*smoothstep(uArtBox.y,uArtBox.y-60.,q.y);
}

/* Машины в воздухе: полоса y, dir — куда летят, size — насколько близко */
vec3 traffic(vec2 p,vec3 c,float y,float dir,float size,float speed,float seed){
  float lane=y+5.*sin(p.x*.006+seed);
  if(abs(p.y-lane)>15.*size)return c;
  float gap=150.*size,x=p.x*dir-uTime*speed,id=floor(x/gap),h=hash(id*3.7+seed);
  if(h>.66)return c;
  vec2 q=vec2((fract(x/gap)-.5-(hash(id*9.1+seed)-.5)*.5)*gap,p.y-lane-(hash(id*5.3+seed)-.5)*9.*size-sin(uTime*1.3+id)*.8)/size;
  float a=.8/(uPx*size);
  /* корпус — клин с кабиной */
  float body=max(abs(q.x)-11.,abs(q.y+.4)-2.2+.13*abs(q.x)),cabin=max(abs(q.x+1.5)-5.+q.y*.6,abs(q.y-2.4)-1.9);
  c=mix(c,mix(vec3(.02,.03,.05),smog(),.25+.2*uDay),smoothstep(a,-a,min(body,cabin)));
  c=mix(c,cold()*.5+.08,smoothstep(a,-a,cabin+1.)*.6);
  float power=mix(1.,.45,uDay);
  c+=cold()*exp(-abs(q.y+3.4)*1.3)*exp(-pow(q.x/8.,2.))*.7*power;
  c+=vec3(1.,.95,.8)*(exp(-length((q-vec2(11.,-.4))*vec2(1.,1.2))*.9)*1.6+step(11.,q.x)*exp(-(q.x-11.)/16.)*exp(-pow((q.y+.4)/(1.+(q.x-11.)*.11),2.))*.32)*power;
  c+=vec3(1.,.04,.05)*(exp(-length((q+vec2(11.,.2))*vec2(1.,1.2))*.9)*1.5+step(q.x,-11.)*exp((q.x+11.)/20.)*exp(-pow((q.y+.2)*1.1,2.))*.6)*power;
  return c;
}

/* Поезд по эстакаде: проходит раз в полминуты */
vec3 rail(vec2 p,vec3 c){
  float y=p.y-188.;
  float pier=abs(mod(p.x+60.,250.)-125.);
  if(y<0.&&pier<5.)c=mix(c,mix(vec3(.015,.025,.04),smog(),.35+.5*smoothstep(0.,-70.,y)),smoothstep(5.,4.2,pier));
  if(abs(y)<3.5)c=mix(vec3(.02,.03,.05),smog(),.3)+cold()*exp(-abs(y+2.6)*1.6)*.75*mix(1.,.5,uDay);
  float run=mod(uTime,31.)*210.-1500.,x=p.x-run;
  if(y>3.&&y<21.&&x>-420.&&x<20.){
    float nose=x>-20.?pow(max(0.,(x+20.)/40.),2.)*14.:0.,top=18.-nose;
    float car=mod(x+2.,100.),on=smoothstep(.6,-.6,(y-top))*step(4.2,y)*step(1.6,car);
    vec3 g=mix(vec3(.09,.12,.17),vec3(.3,.36,.42),smoothstep(4.,18.,y))*mix(.8,1.6,uDay);
    float pane=step(9.,y)*step(y,14.4)*step(3.,mod(car,12.));
    g=mix(g,vec3(1.,.86,.62)*1.15,pane*step(x,-18.));
    g=mix(g,vec3(.06,.1,.16),step(-18.,x)*step(8.,y));
    g+=hot()*exp(-abs(y-6.6)*2.)*.9;
    c=mix(c,g,on);
  }
  c+=vec3(1.,.95,.85)*exp(-length((p-vec2(run+17.,196.))*vec2(.4,1.))/7.)*.9;
  return c;
}

/* Голограмма ёжика: дышит, по ней бегут строки, изредка сбоит */
vec3 ghost(vec2 p,vec3 c){
  float k=narrow()?.62:1.,x=vista();
  vec2 q=(p-vec2(x,150.+(k<1.?-6.:0.)))/k;
  if(q.y<-6.||q.y>190.||abs(q.x)>130.)return c;
  /* луч проектора */
  float cone=smoothstep(1.,.55,abs(q.x)/(13.+max(q.y,0.)*.66))*smoothstep(-2.,8.,q.y);
  float pulse=.86+.14*sin(uTime*2.1),tear=step(.965,noise(vec2(uTime*3.1,1.)));
  c+=cold()*cone*(.13*exp(-q.y/90.)+.03)*(.7+.5*noise(vec2(q.x*.12,q.y*.03-uTime*.6)))*mix(1.,.5,uDay);
  float row=floor(q.y/3.2),slip=(hash(row+floor(uTime*14.))-.5)*26.*tear*step(.6,hash(row*3.+floor(uTime*9.)));
  vec2 a=vec2(q.x+slip+100.,q.y-22.-3.*sin(uTime*.9));
  if(a.x>1.&&a.x<199.&&a.y>0.){
    float lod=max(0.,log2(2./(k*uPx)));
    vec3 s=strip(a+vec2(${FAR}.,0.),2.,lod).rgb*strip(a+vec2(${FAR}.,0.),2.,lod).a;
    float ghostly=textureLod(uArt,vec2((a.x+2.4+${FAR}.)/uArtBox.x,1.-(a.y+2.*uArtBox.y)/(uArtBox.y*uArtBox.z)),lod).r;
    float soft=textureLod(uArt,vec2((a.x+${FAR}.)/uArtBox.x,1.-(clamp(a.y,2.,uArtBox.y-6.)+2.*uArtBox.y)/(uArtBox.y*uArtBox.z)),4.).r;
    float lines=.62+.38*step(.42,fract(q.y/3.2-uTime*.5)),wave=1.+1.2*exp(-abs(fract(uTime*.16)*230.-20.-q.y)/7.);
    vec3 tint=mix(cold(),hot(),smoothstep(30.,150.,a.y+a.x*.25));
    float show=pulse*lines*wave*mix(1.,.8,uDay);
    c=mix(c,c*.45,s.g*.7);
    c+=tint*(s.r*1.35+s.g*.26)*show+hot()*max(ghostly-s.r,0.)*.5*show+tint*soft*.55*pulse;
  }
  return c;
}

float rain(vec2 p,float size,float speed,float seed){
  p.x+=p.y*.13;p.y+=uTime*speed;
  vec2 cell=vec2(size,size*11.),g=floor(p/cell);
  p.y+=hash(g.x+seed)*cell.y;g=floor(p/cell);
  float h=hash2(g+seed);if(h>.42)return 0.;
  vec2 f=fract(p/cell);
  return smoothstep(.9/uPx,.2/uPx,abs(f.x-.2-.6*hash(h*71.))*size)*smoothstep(0.,.05,f.y)*smoothstep(.34,.05,f.y);
}

vec3 distant(vec2 p,vec3 c,vec3 fog){
  float at=vista();
  c=megacity(p+vec2(uDrift.x*.9-at+520.,uRise.x+uDrift.y*.8-112.),1.34,.8,c);
  c=traffic(p+uDrift*.8,c,uHorizon+214.,-1.,.7,26.,3.);
  c=megacity(p+vec2(uDrift.x*.7-at+850.,uRise.x+uDrift.y*.65-104.),.98,.52,c);
  c=traffic(p+uDrift*.6,c,uHorizon+158.,1.,1.,46.,11.);
  c=rail(p+uDrift*.55,c);
  vec2 q=p+uDrift*.36+vec2(0.,uRise.y);
  vec2 s=q-vec2(at-${GAP.at + GAP.width / 2}.,94.);
  c+=halo(s)*mix(1.,.3,uDay)*.55;
  c=street(s,c,0.);
  c=ghost(q,c);
  c=traffic(p+uDrift*.24,c,uHorizon+92.,-1.,1.7,84.,23.);
  /* площадь перед домами */
  float y=s.y;
  if(y<0.){
    vec3 g=mix(vec3(.012,.022,.03),vec3(.1,.12,.13),uDay);
    vec2 m=vec2(s.x+(noise(vec2(p.x*.09,y*.7))-.5)*7.,-y*2.2);
    g+=halo(vec2(m.x,m.y*.8))*.8*mix(1.,.35,uDay)+cold()*exp(-abs(p.x-at)/70.)*.14;
    c=mix(smog()*1.2,g,smoothstep(0.,-26.,y));
  }
  /* пар из люков */
  for(float i=0.;i<2.;i++){
    vec2 v=p-vec2(at+(i<1.?-330.:404.),96.);
    if(v.y<0.||v.y>150.||abs(v.x)>90.)continue;
    float bend=v.y*.22+(noise(vec2(v.y*.03-uTime*.4,i*7.))-.5)*v.y*.5,w=9.+v.y*.24;
    float f=smoothstep(w,0.,abs(v.x-bend))*(.3+.9*fbm(vec2(v.x*.045,v.y*.03-uTime*.5)))*smoothstep(150.,10.,v.y)*smoothstep(0.,8.,v.y);
    c=mix(c,smog()*1.6+mix(hot(),cold(),i)*.12*(1.-uDay),clamp(f*.8,0.,.8));
  }
  return c;
}

/* Мокрая крыша: листы настила, светящаяся кромка, а в лужах — вся улица вверх ногами */
vec3 soil(vec2 p,float d,float sl,float drifts,float fine){
  float dim=mix(1.,.45,uDay),near_=1.+d*.012;
  float u=(p.x-vista())/(92.*near_),seam=(.5-abs(fract(u)-.5))*92.*near_,row=pow(d+3.,.7)/4.6,across=(.5-abs(fract(row)-.5))*(d+3.)*.42;
  float plate_=hash(floor(u)+floor(row)*17.);
  vec3 mat=uGround*(.75+.5*plate_)*(.8+.4*fine);
  vec3 g=mat*(mix(vec3(.24,.4,.5),vec3(1.9,1.8,1.7),uDay)+uLight*uSun.z*.3);
  /* лужи: где ниже — гладко, вокруг — просто мокро */
  float pool_=smoothstep(.46,.56,fbm(vec2(p.x*.0105+uSeed*3.,d*.036))+.1*exp(-d/20.));
  vec2 ring=vec2(p.x,d*2.6);float drop=0.;
  for(float i=0.;i<2.;i++){
    vec2 cell=vec2(46.,46.)*(1.+.5*i),k=floor(ring/cell+i*.37),f=fract(ring/cell+i*.37)-.5;float born=hash2(k+i*7.),age=fract(uTime*.9+born*7.);
    float r=length(f-(vec2(born,fract(born*57.))-.5)*.5)*cell.x;
    drop+=smoothstep(1.6,.2,abs(r-age*15.))*(1.-age)*step(.35,fract(born*13.));
  }
  float ripple=(noise(vec2(p.x*.07,d*.32+uTime*.5))-.5)*(2.+d*.05)+drop*3.;
  vec2 s=vec2(p.x+uDrift.x*.36-vista()+${GAP.at + GAP.width / 2}.+ripple*2.4,d*2.1+4.+ripple*2.);
  vec3 up=halo(s)*1.15+street(s,smog()*.9,1.9)*.9;
  float ghost_=exp(-pow((p.x-vista()+ripple*3.)/74.,2.))*exp(-pow((d-46.)/34.,2.));
  up+=mix(cold(),hot(),smoothstep(20.,70.,d))*ghost_*.5;
  float shine=mix(.16,.86,pool_)*mix(.8,.5,smoothstep(0.,110.,d))*mix(1.,.6,uDay);
  g=mix(g,up*dim+g*.35,shine);
  g+=mix(cold(),vec3(.8,.95,1.),.5)*drop*.12*(.3+pool_);
  g*=1.-.5*smoothstep(1.4,.3,min(seam,across))*(1.-pool_*.8);
  /* кромка: металл и светодиодная нить под ним */
  g=mix(g,mat*3.+smog()*.5,smoothstep(3.4,2.6,d));
  g+=cold()*(exp(-abs(d-4.6)*1.15)*1.15+exp(-abs(d-4.6)/9.)*.2)*mix(1.,.55,uDay);
  g*=1.-.6*smoothstep(1.2,.2,abs(d-2.9));
  /* жёлтые насечки у шва — там, где край опасный */
  float mark=step(8.,d)*step(d,13.)*step(.72,hash(floor(u)+4.));
  g=mix(g,vec3(.95,.72,.08)*(.25+.5*uDay+1.2*uLampOn*exp(-abs(p.x-uFoot.x)/120.)),mark*step(.5,fract((p.x+d)/14.))*.75);
  return g+vec3(1.,.72,.42)*pool(p)*.55*(mat*4.+.12+pool_*.25);
}`,
  finish: /* glsl */ `
/* Дождь перед всем: у фонаря и вывесок капли светятся */
vec3 finish(vec3 c,vec2 p){
  float r=rain(p,9.,520.,2.)*.35+rain(p,17.,760.,5.)*.6+rain(p,34.,1050.,9.)*.9;
  return c+r*(mix(vec3(.1,.15,.18),vec3(.3,.33,.35),uDay)+c*.9+lamp(p)*.8);
}
`,
};
