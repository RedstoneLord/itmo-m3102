/**
 * Рисунок сцены главной на видеокарте: небо, северное сияние, город, холмы со светом и туманом, снег, круг света от фонаря.
 * Единица — «пиксель рисунка» (LAND в lib/landscape.ts), начало — под серединой, у нижнего края холмов.
 */
export const VERTEX = `#version 300 es
in vec2 at;
void main(){gl_Position=vec4(at,0.,1.);}`;

export const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uRes;uniform float uPx,uBase,uTime,uSeed,uNight,uSnow,uDim,uLampOn,uPhase,uAurora,uTop,uBare,uGold,uDay,uAwake,uCityZoom;
uniform sampler2D uLand,uCity;
uniform vec4 uGrid,uCityBox,uWords;
uniform vec3 uSun,uMoon,uSkyTop,uSkyMid,uSkyLow,uLight,uAir,uGround,uA,uB,uPage;
uniform vec2 uLamp,uDrift,uFoot;
uniform vec4 uRise;
out vec4 color;

const vec3 WARM=vec3(1.,.56,.2);
float hash(float n){return fract(sin(n*127.1)*43758.5453);}
float hash2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+17.3;a*=.5;}return s;}

float ridge(float x,int i){float u=clamp((x+uGrid.x)/uGrid.y,0.,uGrid.z-1.01);int k=int(u);
  return mix(texelFetch(uLand,ivec2(k,0),0)[i],texelFetch(uLand,ivec2(k+1,0),0)[i],u-float(k));}

/* Ельник на гряде: x — сколько закрывает, y — снег на лапах, z — сторона к свету, w — своё у каждого дерева */
vec4 forest(vec2 p,int i,float low,float high,float seed){
  float hy=ridge(p.x,i);vec4 r=vec4(0.);
  if(p.y>hy+high*1.15||p.y<hy-high*.25)return r;
  float cell=high*.3,id0=floor(p.x/cell);
  for(float k=-2.;k<=2.;k++){
    float id=id0+k,a=hash(id+seed*17.),b=hash(id*1.7+seed*31.);
    float cx=(id+.5+(a-.5)*.9)*cell;
    float grove=smoothstep(.44,.82,noise(vec2(cx/(high*5.2)+seed*3.,seed*9.))*.72+a*.2+noise(vec2(cx/(high*1.4),seed))*.12);
    if(grove<=0.)continue;
    float h=mix(low,high,grove*(.25+.75*b*b));
    float v=(p.y-ridge(cx,i)+h*.06)/h;
    if(v<0.||v>1.)continue;
    float u=(p.x-cx)/h-sin(uTime*.8+id*1.3)*.014*v*v;
    float tier=fract(v*(4.6+b*1.6)+abs(u)*1.1);
    float w=(1.-v)*(.115+.105*(1.-tier))+.004;
    float soft=.9/(uPx*h);
    float c=smoothstep(soft,-soft,abs(u)-w);
    if(c<=0.)continue;
    float white=smoothstep(.62,.12,tier)*smoothstep(.2,.75,noise(vec2(u*26.+id*3.,v*17.)));
    float side=.5+.5*clamp(u/(w+.01)*sign(uSun.x-cx),-1.,1.);
    r=vec4(max(r.x,c),mix(r.yzw,vec3(white,side,b),c));
  }
  return r;
}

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
  if(x>868.&&x<886.)return vec3(.5,.74,1.2);
  float h=hash(floor(x/21.));
  return h<.3?vec3(.86,.62,.42):h<.55?vec3(.74,.5,.42):h<.8?vec3(.8,.74,.6):vec3(.5,.62,.64);
}
vec3 cityColor(vec4 t,vec2 w,vec3 fog,float dusk){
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

void main(){
  vec2 p=vec2((gl_FragCoord.x-uRes.x*.5)/uPx,gl_FragCoord.y/uPx-uBase);
  vec3 c=vec3(0.);float alpha=1.;
  float seen=uRes.y/uPx;
  vec2 near=p;near.y+=uRise.w;
  float hn=ridge(near.x,3),blade=0.;
  if(uBare>0.){float g=near.x*.42;blade=(noise(vec2(g,3.))*.6+abs(fract(g*1.7)-.5))*4.2*noise(vec2(near.x*.03,8.));}
  float dn0=hn+blade-near.y;
  float cover=smoothstep(-.7/uPx,.7/uPx,dn0);

  if(cover<1.){
    float horizon=228.;
    c=sky(p,horizon);
    vec3 fog=mix(uSkyLow,uSkyMid,mix(.34,.16,uDay))*mix(.92,1.02,uDay)+uLight*uSun.z*.2*exp(-abs(p.x-uSun.x)/300.);
    /* город и Нева */
    vec2 w=(p+uDrift*.95+vec2(0.,uRise.x)-uCityBox.xy)/uCityZoom;
    float dusk=1.-smoothstep(-2.,14.,uSun.y-horizon),shore=smoothstep(-70.,-6.,w.x)*smoothstep(1006.,926.,w.x),span=step(313.,w.x)*step(w.x,349.);
    if(w.y<0.&&w.y>-60.&&shore>0.){
      /* вода: небо в ней темнее, огни тянутся дорожками вниз и дрожат */
      float deep=-w.y;
      vec3 water=mix(uSkyLow,uSkyMid,.45)*mix(.66,.5,uNight)+uLight*uSun.z*.5*exp(-abs(p.x-uSun.x)/46.)*smoothstep(.35,.75,noise(vec2(p.x*.22,deep*1.5-uTime*.8)));
      float wob=(noise(vec2(p.x*.16+uTime*.35,deep*.9-uTime*.5))-.5)*(1.5+deep*.3);
      vec3 streak=vec3(0.);
      for(int k=0;k<6;k++){
        vec2 at=vec2(w.x+wob*(1.+float(k)*.3),deep*(1.+float(k)*.62)+float(k)*2.2);
        vec4 t=cityAt(at);
        streak+=(cityColor(t,at,fog,dusk)-water)*t.a/6.;
      }
      water+=streak*(1.-.5*smoothstep(4.,40.,deep));
      water*=.86+.28*noise(vec2(p.x*.05,deep*1.6-uTime*.4));
      /* гранит набережной */
      water=mix(water,uAir*.4+WARM*.12*dusk,smoothstep(1.5,.9,deep)*(1.-span));
      c=mix(c,water,shore);
    }
    if(w.y>=0.){
      vec4 t=cityAt(w);
      /* зарево над крышами — позади домов */
      c+=mix(WARM,uLight,.2)*.1*dusk*exp(-w.y/42.)*shore;
      c=mix(c,cityColor(t,w,fog,dusk),t.a);
      /* машины по набережной */
      if(w.y<3.4&&w.x>0.&&w.x<926.&&span<.5){
        float lane=step(1.7,w.y),go=mix(1.,-1.,lane),id=floor(w.x/23.-uTime*.32*go);
        float car=smoothstep(.055,.0,abs(fract(w.x/23.-uTime*.32*go)-.5))*smoothstep(.7,.2,abs(w.y-mix(.9,2.5,lane)))*step(.55,hash(id+lane*70.));
        c+=mix(vec3(1.,.8,.5),vec3(1.,.1,.06),lane)*car*dusk*.9;
      }
    }
    vec3 wood=mix(vec3(.05,.085,.075),vec3(.11,.09,.05),uBare*.25);
    for(int i=0;i<3;i++){
      float f=float(i);
      vec2 s=p+uDrift*(.85-f*.27);s.y+=uRise[i];
      float h=ridge(s.x,i),d=h-s.y,on=smoothstep(-.7/uPx,.7/uPx,d);
      float far=mix(vec3(.7,.46,.2),vec3(.6,.32,.09),uDay)[i];
      float mist=smoothstep(4.,118.,d)*(.5+.55*fbm(vec2(p.x*.0045+uTime*(.012+f*.006)+f*9.,p.y*.013)));
      if(on>0.){
        float sl=(ridge(s.x+7.,i)-ridge(s.x-7.,i))/14.;
        float dn=fbm(vec2(s.x*.013+f*31.,d*.045+sl*2.));
        vec3 g=slope(s,d,sl,uGround*mix(1.,.86,f*.5),dn);
        c=mix(c,mix(g,fog,clamp(far+(1.-far)*mist*mix(.8,.62,uDay),0.,.94)),on);
      }
      if(i>0){
        vec4 t=i==1?forest(s,1,11.,28.,uSeed+1.):forest(s,2,24.,60.,uSeed+2.);
        vec3 leaf=mix(wood,mix(vec3(.62,.3,.05),vec3(.5,.13,.05),fract(t.w*7.)),uGold*step(.62,fract(t.w*13.)));
        vec3 tc=leaf*(uAir*1.1+uLight*.62*t.z)+uGround*uSnow*t.y*(uAir*.55+uLight*.5*t.z);
        c=mix(c,mix(tc,fog,far*.86),t.x);
      }
    }
    c+=lamp(p)*.16+WARM*uLampOn*.9*exp(-length(p-uLamp)/13.);
  }

  if(cover>0.){
    float d=max(dn0,0.),sl=(ridge(near.x+9.,3)-ridge(near.x-9.,3))/18.;
    float drifts=fbm(vec2(near.x*.011+uSeed*7.,d*.034-sl*1.5)),fine=fbm(vec2(near.x*.07,d*.16));
    float dn=mix(drifts,fine,.3);
    vec3 mat=uGround;
    if(uBare>0.)mat*=.72+.6*noise(vec2(near.x*.9,d*.22))*exp(-d/26.)+.25*drifts;
    vec3 g=slope(near,d,sl,mat,dn)+mat*pool(p)*(.62+.8*dn)*(.7+.5*exp(-d/30.));
    if(uSnow>0.){float s=hash2(floor(near*1.15)+3.);
      g+=step(.9972,s)*(.5+.5*sin(uTime*2.+s*4e3))*(uLight*.55+pool(p)*1.6)*exp(-d/70.);}
    /* к содержанию страницы холм тает: дальше — сам лист */
    float melt=smoothstep(uGrid.w,-uBase*.5,p.y)*smoothstep(0.,40.,d);
    g=mix(g,mix(uSkyLow,uPage,.6),uDay*(1.-uSnow)*smoothstep(8.,86.,d)*.62);
    c=mix(c,g,cover);
    alpha=mix(1.,1.-melt,cover);
  }

  if(uSnow>0.){
    float quiet=mix(1.,.16,smoothstep(uWords.x+120.,uWords.x-60.,p.x)*smoothstep(uWords.y-30.,uWords.y+60.,p.y));
    float s=flakes(p,30.,17.,1.,1.)*.6+flakes(p,52.,27.,1.7,7.)*.8+flakes(p,110.,44.,3.2,13.)*.7*quiet;
    c+=s*quiet*(uAir*.9+uLight*.35+lamp(p)*3.4)*alpha;
  }
  c=mix(c,c*uDim,1.);
  c=min(c,vec3(1.));
  c=mix(c*12.92,1.055*pow(max(c,.0031),vec3(1./2.4))-.055,step(.0031,c));
  c+=(hash2(gl_FragCoord.xy+fract(uTime)*61.)-.5)*.026;
  color=vec4(clamp(c,0.,1.)*alpha,alpha);
}`;
