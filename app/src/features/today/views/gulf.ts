import { seeded } from '../../../lib/landscape';
import { drawPine, PINE } from './gulfDrawing';
import { line } from './line';
import type { SceneView } from './view';
import { WATER } from './water';

/** Горизонт залива; через сколько дюна повторяется */
const SEA = 196;
const PERIOD = 690;

/** «Залив»: дюны с травой, прибой, на том берегу — Кронштадт с маяком и Лахта Центр */
export const gulf: SceneView = {
  horizon: SEA,
  layers(seed) {
    const random = seeded(seed);
    // Гребень — под фонарём; с моря дюна пологая, за гребнем круче
    const crest = 384 + random() * 26;
    const shift = random() * 7;
    const sea = line(() => SEA);
    return [
      sea,
      sea,
      sea,
      line((x) => {
        const at = ((((x - crest) / PERIOD) % 1) + 1) % 1;
        const up = at < 0.38 ? (1 + Math.cos((at / 0.38) * Math.PI)) / 2 : (1 - Math.cos(((at - 0.38) / 0.62) * Math.PI)) / 2;
        return 68 + up * 48 + Math.sin(x / 74 + shift) * 3.4 + Math.sin(x / 31 + shift * 2) * 1.2;
      }),
    ];
  },
  art: { ...PINE, draw: drawPine },
  glsl: /* glsl */ `${WATER}
/* Трава: ниже нуля — мимо, выше — внутри травинки. y — от земли, size — рост */
float blades(vec2 q,float size,float seed){
  if(q.y<-size*.4||q.y>size*1.1)return -3.;
  float best=-3.,wind=sin(uTime*1.1+q.x*.018+seed)*.09+sin(uTime*2.7+q.x*.06)*.03;
  for(float side=0.;side<2.;side++){
    float cell=mix(3.4,5.3,side),id0=floor(q.x/cell);
    for(float k=-4.;k<=4.;k++){
      float id=id0+k,a=hash(id+seed*13.+side*70.),b=hash(id*1.9+seed*7.),x=(id+a)*cell;
      float clump=smoothstep(.44,.78,noise(vec2(x*.017+seed*3.,seed+2.))+.16*(noise(vec2(x*.09,seed))-.5));
      float h=size*clump*(.35+.65*b);
      /* у каждой травинки своё место: пучок не обрезан по линейке */
      float y=q.y+(b-.35)*size*.42;
      if(h<3.||y>h||y<0.)continue;
      float v=y/h,lean=(a-.42)*.95+wind;
      best=max(best,.95*(1.-v*.86)-abs(q.x-x-lean*v*v*h));
    }
  }
  return best;
}
float brim(vec2 p){
  float snow=uSnow*(2.+2.6*noise(vec2(p.x*.04,4.))),y=p.y-ridge(p.x,3);
  if(y<=snow||y>34.)return snow;
  float b=blades(vec2(p.x,y-3.),30.,uSeed+1.);
  return b>-1.5?y+b:snow;
}
float hole(vec2 p){return 0.;}

float box(vec2 q,vec2 mid,vec2 half_){vec2 d=abs(q-mid)-half_;return max(d.x,d.y);}
float post(){return uLamp.y>0.?uLamp.x:min(410.,uRes.x/uPx*.5-20.);}
/* Табличка на телефоне висит слева от столба — башня стоит ещё левее, чтобы не прятаться за ней */
float spire(){return post()-(uFoot.x<uLamp.x?232.:136.);}

/* Всё, что стоит на горизонте: лес мыса, Кронштадт, маяк, Лахта. y — от горизонта; рисуется и в воде */
vec3 coast(vec2 p,vec3 c,vec3 fog){
  float a=.7/uPx,x0=post();
  vec2 q=vec2(p.x,p.y-uHorizon);
  vec3 air=uAir*(.7+.5*uNight),sun=uLight*max(uSun.z,uMoon.z*.3);
  /* мыс с соснами — слева, уходит в дымку */
  float cape=smoothstep(x0-560.,x0-900.,q.x);
  if(cape>0.&&q.y<44.){
    float tops=cape*(13.+9.*noise(vec2(q.x*.02,3.)))+smoothstep(0.,.3,cape)*(5.*noise(vec2(q.x*.16,1.))+4.*abs(fract(q.x*.11)-.5)*noise(vec2(q.x*.05,7.))*2.);
    vec3 wood=mix(vec3(.035,.07,.075),vec3(.05,.075,.06),uDay)*(air*1.6+sun*.8);
    c=mix(c,mix(wood,fog,.42),smoothstep(a,-a,q.y-tops));
  }
  /* низкий берег справа: дома в дымке и огни */
  float town=smoothstep(x0-300.,x0-120.,q.x);
  if(town>0.&&q.y<16.){
    float id=floor(q.x/9.),h=town*(2.6+7.*hash(id+5.)*hash(id*1.3));
    float in_=smoothstep(a,-a,q.y-h);
    vec3 wall=mix(vec3(.42,.4,.44),vec3(.6,.5,.42),hash(id))*(air+sun*.6);
    c=mix(c,mix(wall,fog,.5),in_);
    vec2 g=floor(q/vec2(2.2,2.4));
    c+=vec3(1.,.66,.32)*in_*step(.62,hash2(g+3.))*step(1.-uAwake,hash2(g+9.))*dusk*.7;
  }
  /* Лахта Центр: здесь она ближе, чем из центра города */
  vec2 l=vec2(q.x-spire(),q.y/158.);
  if(l.y>=0.&&abs(l.x)<120.){
    c+=towerHalo(vec2(l.x*.8,l.y));
    c=mix(c,glass(vec2(l.x/1.32,l.y),fog,uSun.x-p.x,1.32),smoothstep(a,-a,max(abs(l.x)-towerHalf(l.y)*1.32,q.y-158.)));
  }
  /* Кронштадт: Морской собор — купол, полукупола, колоколенки */
  vec2 k=(q-vec2(x0-480.,0.))/1.3;
  if(abs(k.x)<64.&&k.y<42.){
    float body=box(k,vec2(0.,7.),vec2(17.,7.)),drum=box(k,vec2(0.,18.),vec2(9.4,4.6));
    float dome=max(length((k-vec2(0.,22.))/vec2(1.,.94))-10.,22.-k.y);
    float half1=max(length(k-vec2(-12.,13.4))-6.6,13.4-k.y),half2=max(length(k-vec2(12.,13.4))-6.6,13.4-k.y);
    float lamp1=min(box(k,vec2(0.,33.2),vec2(1.5,2.2)),max(length(k-vec2(0.,35.4))-1.8,35.4-k.y)),cross_=min(box(k,vec2(0.,39.),vec2(.34,2.2)),box(k,vec2(0.,39.4),vec2(1.3,.3)));
    float bells=min(box(k,vec2(-15.4,18.),vec2(1.9,4.2)),box(k,vec2(15.4,18.),vec2(1.9,4.2)));
    float caps=min(max(length(k-vec2(-15.4,22.2))-2.4,22.2-k.y),max(length(k-vec2(15.4,22.2))-2.4,22.2-k.y));
    float roofs=min(min(dome,min(half1,half2)),min(caps,min(lamp1,cross_))),walls=min(body,min(drum,bells));
    float near_=box(k,vec2(0.,2.2),vec2(60.,2.2+1.6*hash(floor(k.x/8.))));
    float side=.5+.5*clamp(k.x/11.*sign(uSun.x-p.x),-1.,1.);
    vec3 stone=vec3(.78,.6,.42)*(air*.9+sun*(.25+.7*side)),lead=mix(vec3(.4,.5,.56),vec3(1.,.72,.26),step(min(lamp1,min(cross_,caps)),roofs+.001))*(air*.95+sun*(.2+.9*side));
    float ribs=.86+.14*step(.35,fract(asin(clamp(k.x/10.,-1.,1.))*2.6));
    c=mix(c,mix(stone,fog,.24)*(1.-.35*step(drum,0.)*step(.5,fract(k.x*.42))),smoothstep(a,-a,walls*1.1));
    c=mix(c,mix(lead*ribs,fog,.2),smoothstep(a,-a,roofs*1.1));
    c=mix(c,mix(vec3(.4,.32,.32)*(air+sun*.5),fog,.34),smoothstep(a,-a,near_*1.1));
    /* подсветка собора и окна города */
    c+=vec3(1.,.68,.34)*dusk*(step(walls,0.)*(.16+.4*exp(-k.y/13.))+step(roofs,0.)*.2*side);
    c+=vec3(1.,.62,.28)*dusk*step(near_,-.3)*step(.7,hash2(floor(k/vec2(2.1,2.))+2.));
  }
  return c;
}
/* Маяк на каменном островке — ближе всего остального. x — закрывает, дальше цвет */
const vec2 LIGHT=vec2(-318.,59.);
vec3 beacon(vec2 p,vec3 c,vec3 fog){
  vec2 q=p-vec2(post()+LIGHT.x,uHorizon-9.);
  if(abs(q.x)>46.||q.y<-1.||q.y>70.)return c;
  float a=.7/uPx,side=.5+.5*clamp(q.x/5.*sign(uSun.x-p.x),-1.,1.);
  vec3 air=uAir*(.8+.5*uNight),sun=uLight*max(uSun.z,uMoon.z*.35);
  /* островок: гранитная стенка форта и камни */
  float fort=max(box(q,vec2(0.,4.),vec2(26.,5.)),abs(q.x)-27.+q.y*.4),stones=q.y-(5.4*sqrt(max(0.,1.-pow((abs(q.x)-30.)/13.,2.)))*(.6+.6*noise(vec2(q.x*.3,2.))));
  vec3 rock=vec3(.36,.31,.31)*(.7+.5*noise(q*.5))*(air+sun*.55);
  c=mix(c,mix(rock,fog,.1),smoothstep(a,-a,stones)*step(abs(abs(q.x)-30.),13.));
  float brick=step(.12,fract(q.y/2.6))*step(.1,fract((q.x+step(1.,mod(q.y/2.6,2.))*2.4)/5.));
  vec3 wall=vec3(.52,.4,.34)*(.74+.26*brick)*(air+sun*.7);
  wall*=1.-.7*step(length((vec2(mod(q.x,10.)-5.,q.y-3.4))/vec2(1.5,2.)),1.);
  wall+=uGround*uSnow*step(8.2,q.y)*(air+sun*.5);
  c=mix(c,mix(wall,fog,.08),smoothstep(a,-a,fort));
  /* домик смотрителя */
  float home=box(q,vec2(13.,12.),vec2(5.6,3.4)),gable=max(abs(q.x-13.)*.62+q.y-20.4,15.-q.y);
  c=mix(c,mix(vec3(.8,.74,.66)*(air+sun*(.3+.5*side)),fog,.08),smoothstep(a,-a,home));
  c=mix(c,mix(mix(vec3(.42,.13,.09),uGround,uSnow*.9)*(air+sun*.6),fog,.08),smoothstep(a,-a,gable));
  float pane=min(box(q,vec2(10.8,12.2),vec2(.9,1.2)),box(q,vec2(15.2,12.2),vec2(.9,1.2)));
  c=mix(c,mix(vec3(.1,.13,.2),vec3(1.2,.72,.3),dusk),smoothstep(a,-a,pane));
  /* башня: белая с красными поясами, балкон, фонарь, купол */
  float w=5.6-q.y*.042,tower=max(abs(q.x)-w,abs(q.y-31.)-22.);
  vec3 paint=mix(vec3(.9,.89,.87),vec3(.66,.1,.07),step(.5,fract((q.y-9.)/22.+.02)));
  vec3 t=paint*(air*.9+sun*(.16+.85*side))*(.72+.28*sqrt(max(0.,1.-q.x*q.x/(w*w))));
  t*=1.-.75*step(box(q,vec2(0.,mod(q.y,11.)>5.5?q.y:q.y+9.),vec2(.7,1.6)),0.)*step(20.,q.y)*step(q.y,46.);
  c=mix(c,mix(t,fog,.06),smoothstep(a,-a,tower));
  float rail=min(box(q,vec2(0.,53.6),vec2(6.4,.7)),max(box(q,vec2(0.,55.4),vec2(6.2,1.5)),.3-abs(fract(q.x*.5)-.5)*2.+.25));
  float cap=max(max(abs(q.x)-4.6+(q.y-62.)*.9,62.-q.y),q.y-66.8),room=box(q,vec2(0.,58.),vec2(3.3,4.)),spike=box(q,vec2(0.,68.),vec2(.3,2.));
  vec3 iron=vec3(.12,.1,.12)*(air*1.3+sun);
  c=mix(c,mix(mix(uSkyLow,vec3(.7,.8,.9),.4)*(.4+.5*uDay),vec3(1.6,1.25,.7),dusk),smoothstep(a,-a,room));
  c=mix(c,iron,smoothstep(a,-a,min(rail,spike)));
  c=mix(c,mix(vec3(.6,.1,.07),uGround,uSnow*.7)*(air+sun*(.3+.6*side)),smoothstep(a,-a,cap));
  return c;
}
/* Луч: два конца, медленный оборот; когда смотрит на нас — вспышка */
vec3 beam(vec2 p){
  if(dusk<=0.)return vec3(0.);
  vec2 q=p-vec2(post()+LIGHT.x,uHorizon-9.+LIGHT.y-1.);
  float turn=uTime*.42,along_=cos(turn),to=sin(turn),quiet=mix(1.,.3,smoothstep(uWords.x+110.,uWords.x-80.,p.x)*smoothstep(uWords.y-40.,uWords.y+20.,p.y));
  vec3 warm=vec3(1.,.83,.55);float r=length(q);
  float reach=40.+430.*abs(along_),s=0.;
  for(float e=-1.;e<=1.;e+=2.){
    float x=q.x*sign(along_)*e;
    if(x<0.)continue;
    float y=q.y+x*.05*to*e,wide=1.5+x*(.028+.06*abs(to));
    s+=exp(-pow(y/wide,2.))*exp(-x/(reach*.5))*smoothstep(reach*1.4,reach*.5,x)*(.6+.4*noise(vec2(x*.012-uTime*.1,y*.05)));
  }
  float flash=pow(max(0.,to),26.)+pow(max(0.,-to),26.);
  return warm*dusk*quiet*(s*.42*smoothstep(0.,.25,abs(along_))+exp(-r/9.)*(.7+1.6*flash)+.3*flash*exp(-r/80.));
}
/* Яхта под парусами: q — от ватерлинии */
vec3 yacht(vec2 q,vec3 c,vec3 fog){
  if(abs(q.x)>13.||q.y<-1.||q.y>32.)return c;
  float a=.7/uPx;
  float hull=max(abs(q.x)-(7.+q.y*.8),max(-q.y,q.y-2.6)),main_=max(max(-q.x-.5+q.y*.0,q.x-8.6*(1.-(q.y-4.)/24.)),4.-q.y),jib=max(max(q.x+1.2,-q.x-7.6*(1.-(q.y-4.)/20.)),4.-q.y),mast=box(q,vec2(-.7,16.),vec2(.35,13.));
  vec3 light=uAir*1.05+uLight*uSun.z*.75;
  c=mix(c,mix(vec3(.93,.92,.9)*light*(.84+.16*smoothstep(8.,0.,q.x)),fog,.12),smoothstep(a,-a,main_));
  c=mix(c,mix(vec3(.93,.9,.86)*light*.86,fog,.12),smoothstep(a,-a,jib));
  c=mix(c,mix(vec3(.12,.14,.22)*light*1.4,fog,.12),smoothstep(a,-a,min(hull,mast)));
  return c+vec3(1.,.9,.7)*dusk*1.4*exp(-length(q-vec2(-.7,29.5))/1.1)+vec3(1.,.6,.26)*dusk*exp(-length(q-vec2(0.,4.))/1.6);
}

/* Торосы: гряда битого льда, которую прижало к берегу; грани к солнцу белые, от него — голубые */
vec3 hummocks(vec2 p,vec3 c){
  float to=clamp((uSun.x-p.x)/90.,-1.,1.);
  for(float i=0.;i<3.;i++){
    float y=152.-i*13.+6.*noise(vec2(p.x*.013,i*3.+uSeed)),heap=smoothstep(.42,.8,noise(vec2(p.x*.0062+i*3.7,uSeed+i*2.))),up=p.y-y;
    if(heap<.02||up>30.||up<-6.)continue;
    float h=0.,tilt=0.;
    for(float o=0.;o<2.;o++){
      float cell=mix(21.+i*5.,8.,o),x=p.x/cell+.7*noise(vec2(p.x*.03,o+i*5.)),n=floor(x),f=fract(x),l=hash(n+i*31.+o*77.),r=hash(n+1.+i*31.+o*77.),size=mix(14.+i*3.,6.,o);
      h+=mix(l,r,f)*size*heap;tilt+=(r-l)*mix(1.,.55,o);
    }
    h-=5.*heap;
    float cover=smoothstep(-.7/uPx,.7/uPx,h-up)*smoothstep(-5.,1.,up);
    if(cover<=0.)continue;
    /* грани внутри гряды: куски стоят под разными углами */
    vec2 g=vec2((p.x+up*(.5+.4*sin(floor(p.x/19.)*4.)))/9.,(up+p.x*.22)/8.);
    float piece=hash2(floor(g)+i*9.),lit=clamp(.5-tilt*to*.75+(piece-.5)*.55,0.,1.);
    vec3 ice=mix(vec3(.5,.7,.9),vec3(.97,.98,1.),.25+.75*lit)*(uAir*(.6+.45*lit)+uLight*max(uSun.z,uMoon.z*.4)*(.08+.72*lit*lit));
    ice+=vec3(.03,.16,.24)*(uAir+uLight*uSun.z*.3)*(1.-lit)*smoothstep(-3.,8.,up);
    ice+=uLight*max(uSun.z,uMoon.z*.4)*.4*smoothstep(1.8,.2,h-up);
    c=mix(c*(1.-.2*smoothstep(-5.,0.,up)*(1.-cover)),ice,cover);
  }
  return c;
}

vec3 distant(vec2 p,vec3 c,vec3 fog){
  vec2 far=p+uDrift*vec2(.7,.5)+vec2(0.,uRise.x*.6);
  float deep=uHorizon-far.y,x0=post();
  if(deep<0.){
    c=coast(far,c,fog);
    c=mix(c,fog,.3*exp(deep/6.)*(1.-.5*dusk));
  }else{
    float k=clamp(deep/76.,0.,1.),wide=deep*1.5,wave=ripple(far,wide);
    vec3 water=mirror(far,wide,k,wave);
    water=mix(water,coast(vec2(far.x+wave*(1.5+deep*.1),uHorizon+deep*1.15+wave*(1.+deep*.2)+1.),water,fog),.72*(1.-.7*k)*(1.-uSnow*.6));
    /* от маяка по воде бежит дорожка */
    float path=abs(far.x-x0-LIGHT.x+wave*(3.+deep*.12));
    water+=vec3(1.,.78,.44)*dusk*exp(-path/(2.+deep*.09))*(.2+.9*smoothstep(.1,.5,wave))*(1.-uSnow*.7);
    if(uSnow>0.){
      water=frozen(water,far,wide,k,1.);
      c=hummocks(far,water);
    }else{
      water+=shine(far,wide,k,wave);
      /* барашки вдали */
      water+=(uAir*.8+uLight*uSun.z*.35)*smoothstep(.74,.86,noise(vec2(far.x*.045-uTime*.12,deep*.42-uTime*.16))*.7+wave*.42)*smoothstep(8.,30.,deep)*.5;
      /* берег: мокрый песок, на него набегает волна */
      float bay=5.*sin(far.x*.0076+uSeed)+4.*noise(vec2(far.x*.013,2.)),edge=74.+bay-5.*sin(uTime*.42+noise(vec2(far.x*.006,uTime*.03))*5.);
      vec3 dry=vec3(.84,.6,.34)*(uAir*1.02+uLight*uSun.z*.5)*(.86+.24*noise(far*vec2(.12,.5)));
      float wet=smoothstep(26.,0.,deep-74.-bay);
      vec3 sand=mix(dry,dry*.36+mix(uSkyLow,uSkyMid,.4)*.36,wet);
      float on=smoothstep(-1.,1.,deep-edge);
      for(float i=0.;i<3.;i++){
        float turn=fract(uTime*.052+i/3.+.2*noise(vec2(far.x*.0042,i*5.))),at=mix(36.,72.,turn*turn*.4+turn*.6)+bay*turn+2.4*noise(vec2(far.x*.03+i*7.,uTime*.2));
        float size=mix(.5,4.6,turn),d=deep-at,power=smoothstep(0.,.3,turn)*smoothstep(1.,.86,turn);
        /* гребень: спереди тень волны, на верху пена, за ней — кружево */
        water*=1.-.34*power*smoothstep(0.,1.,d)*smoothstep(size*1.9,0.,d);
        float lace=noise(vec2(far.x*.16+i*9.,d*.5+uTime*.3));
        float foam=smoothstep(-size*(1.4+2.*lace),-size*.2,d)*smoothstep(.8,-.2,d)*smoothstep(.2,.5,lace+.55*smoothstep(-size,0.,d)+.4*(turn-.5));
        water=mix(water,vec3(.93,.96,1.)*(uAir*1.05+uLight*max(uSun.z,uMoon.z*.4)*.6),foam*power*.94);
      }
      c=mix(water,sand,on);
      float line_=abs(deep-edge);
      c=mix(c,vec3(.95,.97,1.)*(uAir*1.05+uLight*uSun.z*.55),smoothstep(2.6,.6,line_+1.6*noise(vec2(far.x*.2,uTime*.4)))*.8);
      c+=sand*pool(p)*1.2*on;
    }
  }
  c=beacon(far+uDrift*vec2(-.12,-.1),c,fog);
  if(uSnow<.5){
    float go=mod(uTime*2.2+uSeed*170.,1500.)-750.,other=mod(-uTime*1.5+uSeed*330.+500.,1700.)-850.;
    c=yacht((far-vec2(go,uHorizon-17.-sin(uTime*.8)*.5))/1.25,c,fog);
    c=yacht((far-vec2(other,uHorizon-4.-sin(uTime*.7+2.)*.3))/.62*vec2(-1.,1.),c,fog);
    c=gulls(p,c,vec2(x0-250.,uHorizon+54.));
  }else{
    /* рыбаки на льду: палатка, ящик, фонарик */
    vec2 q=(far-vec2(x0-214.,uHorizon-31.))/1.15;
    if(abs(q.x)<44.&&q.y>-16.&&q.y<26.){
      float edge_=smoothstep(44.,30.,abs(q.x))*smoothstep(-16.,-6.,q.y)*smoothstep(26.,16.,q.y);
      float a=.7/uPx,tent=max(q.y-12.+abs(q.x)*1.05,-q.y),man=min(box(q,vec2(17.,3.4),vec2(1.7,2.6)),length(q-vec2(17.2,7.4))-1.5),seat=box(q,vec2(17.4,.8),vec2(2.4,1.));
      vec3 glow=vec3(1.,.55,.2)*dusk*exp(-length(q-vec2(0.,3.))/6.);
      c=mix(c,mix(vec3(.8,.2,.08),vec3(.92,.36,.12),step(q.x,0.))*(uAir*1.1+uLight*uSun.z*.6)+glow*1.5,smoothstep(a,-a,tent));
      c=mix(c,vec3(.08,.1,.17)*(uAir*1.3+.05),smoothstep(a,-a,min(man,seat)));
      c+=edge_*glow*.5+edge_*vec3(1.,.7,.36)*dusk*(exp(-length(q-vec2(21.,1.4))/1.)*1.6+.24*exp(-length(q-vec2(21.,0.))/9.));
    }
  }
  c+=beam(far);
  /* сосны — по краям, ближе всего к нам */
  for(float e=0.;e<2.;e++){
    float foot=e<.5?x0+238.:-x0-330.;
    vec2 q=p-vec2(foot,ridge(foot,3)-14.);
    q.x+=sin(uTime*.6+e*2.)*q.y*q.y*2.2e-5;
    if(e>.5)q.x=-q.x;
    q.x+=206.;
    if(q.x<2.||q.x>uArtBox.x-2.||q.y<1.||q.y>uArtBox.y-2.)continue;
    vec4 t=textureLod(uArt,vec2(q.x/uArtBox.x,1.-q.y/uArtBox.y),max(0.,log2(2./uPx)));
    if(t.a<.01)continue;
    vec3 mat=pow(t.rgb/t.a,vec3(2.2)),light=uAir*(.95+.5*uNight)+uLight*max(uSun.z,uMoon.z*.35)*(.3+.45*smoothstep(120.,330.,q.y));
    c=mix(c,mat*light+mat*(lamp(p)*2.+pool(p)*1.2),t.a);
  }
  return c;
}

/* Дюна: песок с рябью, трава на гребне и пучками по склону */
vec3 soil(vec2 p,float d,float sl,float drifts,float fine){
  float up=p.y-ridge(p.x,3),land=max(-up,0.);
  vec3 straw=mix(vec3(.32,.36,.12),vec3(.62,.46,.18),.35+.5*uGold+.3*uSnow);
  vec3 light=uAir*.95+uLight*max(uSun.z,uMoon.z*.35)*.62;
  if(up>uSnow*4.8)return straw*(light*(.55+.55*smoothstep(0.,26.,up))+pool(p)*1.2+lamp(p)*.5);
  vec3 sand=mix(vec3(.95,.66,.35),vec3(.78,.52,.27),drifts);
  float wavy=land*.62+3.4*noise(vec2(p.x*.02,land*.05))+p.x*sl*.02,ribs=sin(wavy*3.1+1.4*noise(vec2(p.x*.05,land*.12)));
  float patch_=smoothstep(.42,.7,noise(vec2(p.x*.009+4.,land*.03)));
  sand*=1.+.05*ribs*patch_*smoothstep(4.,16.,land)*smoothstep(90.,40.,land)+.16*(fine-.5)+.05*(hash2(floor(p*1.4))-.5);
  vec3 mat=mix(sand,uGround,uSnow);
  float dn=mix(.5,.42+.7*(drifts-.4),uSnow)+.05*ribs*patch_*(1.-uSnow);
  vec3 g=slope(p,d,sl,mat,dn)+mat*pool(p)*(.75+.4*dn);
  if(uSnow>0.){
    /* ветер сдул снег — видно песок */
    float bald=smoothstep(.6,.74,noise(vec2(p.x*.014+3.,land*.05))+.12*fine-.1)*smoothstep(8.,22.,land);
    g=mix(g,slope(p,d,sl,sand*.8,.5)+sand*pool(p),bald*.75);
    float s=hash2(floor(p*1.15)+3.);
    g+=step(.9975,s)*(.5+.5*sin(uTime*2.+s*4e3))*(uLight*.5+pool(p)*1.4)*exp(-d/70.);
  }
  /* пучки ниже гребня: чем ближе, тем крупнее */
  for(float i=0.;i<3.;i++){
    float base=ridge(p.x,3)-20.-i*19.-5.*noise(vec2(p.x*.02,i*3.)),b=blades(vec2(p.x,p.y-base),26.+i*5.,uSeed+4.+i*2.3);
    g*=1.-.22*smoothstep(-3.,0.,b)*smoothstep(6.,0.,p.y-base);
    if(b>-1.)g=mix(g,straw*(light*(.5+.5*smoothstep(0.,24.,p.y-base))+pool(p)*1.1),smoothstep(-.6,.5,b)*.94);
  }
  return g;
}`,
};
