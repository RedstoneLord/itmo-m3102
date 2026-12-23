import { seeded } from '../../../lib/landscape';
import { drawReef, REEF } from './deepDrawing';
import { line } from './line';
import { STRIP } from './strip';
import type { SceneView } from './view';

/** Толща воды: к поверхности светлее, сверху — лучи. Днём их даёт солнце, ночью — луна, а светятся медузы и планктон */
const BACKDROP = /* glsl */ `
float post(){return uLamp.y>0.?uLamp.x:min(410.,uRes.x/uPx*.5-20.);}
bool narrow(){return uRes.x/uPx<900.;}
float daylight(){return mix(.42*(1.-uNight),1.,uDay);}
vec3 depth(float y){
  float t=clamp((y-uHorizon+90.)/(uTop-uHorizon+90.),0.,1.),day=daylight();
  vec3 top=mix(vec3(.012,.045,.14),vec3(.03,.26,.46),day),mid=mix(vec3(.007,.024,.09),vec3(.012,.13,.33),day),low=mix(vec3(.004,.014,.055),vec3(.006,.062,.19),day);
  /* на закате вода у поверхности розовеет */
  top+=(uLight*vec3(.5,.24,.3)-vec3(.02))*uSun.z*(1.-uDay)*.34;
  vec3 c=mix(mix(low,mid,smoothstep(0.,.5,t)),top,smoothstep(.42,1.,t));
  return mix(c,c*(.55+1.5*uA),.22);
}
vec3 backdrop(vec2 p){
  float quiet=mix(1.,.3,smoothstep(uWords.x+110.,uWords.x-140.,p.x)*smoothstep(uWords.y-60.,uWords.y+30.,p.y)),day=daylight();
  vec3 c=depth(p.y);
  /* лучи расходятся от светлого пятна над самой водой */
  vec2 o=vec2(post()-(narrow()?150.:210.),uTop+190.);
  float far=max(o.y-p.y,1.),turn=(p.x-o.x)/far;
  float rays=pow(noise(vec2(turn*9.+uTime*.03,uTime*.11))*.62+noise(vec2(turn*23.-uTime*.05,uTime*.17+4.))*.5,2.4)*2.4;
  float spread=exp(-turn*turn*1.6)*exp(-far/430.);
  vec3 glow=mix(vec3(.3,.5,.95)*.34,mix(vec3(.45,.95,1.05),uLight*1.2,.35),day);
  c+=glow*rays*spread*quiet*1.15+glow*exp(-length((p-o)*vec2(.62,1.))/210.)*.8*mix(.5,1.,quiet);
  /* рябь поверхности — у самого верха */
  float near_=smoothstep(uTop-120.,uTop+6.,p.y);
  if(near_>0.){vec2 q=vec2(p.x*.012,(uTop+60.-p.y)*.05);float w=abs(noise(q+vec2(uTime*.12,uTime*.2))-noise(q*1.7-uTime*.15));c+=glow*pow(1.-w,14.)*near_*.34*quiet;}
  return c;
}
`;

/** «Морское дно»: затонувший парусник, рыбы и кораллы; ночью светятся медузы и планктон — в цветах сайта */
export const deep: SceneView = {
  horizon: 176,
  layers(seed) {
    const random = seeded(seed);
    const wave = (base: number, waves: [number, number][], crest?: number) => {
      const shifts = waves.map(() => random() * 7);
      return line((x) =>
        waves.reduce(
          (sum, [size, length], at) =>
            sum +
            size * Math.cos(((x - (crest !== undefined && !at ? crest : 0)) / length) * 2 * Math.PI + (crest !== undefined && !at ? 0 : shifts[at]!)),
          base,
        ),
      );
    };
    return [
      wave(176, [
        [26, 720],
        [12, 210],
        [5, 74],
      ]),
      wave(142, [
        [10, 860],
        [5, 290],
      ]),
      wave(112, [
        [13, 700],
        [6, 240],
      ]),
      wave(
        78,
        [
          [32, 690],
          [7, 300],
        ],
        390,
      ),
    ];
  },
  ground: [0.62, 0.56, 0.42],
  gear: { helmet: true, things: ['rock', 'snail', 'badge'], bubbles: true },
  art: { ...REEF, draw: drawReef },
  backdrop: BACKDROP,
  glsl: /* glsl */ `${STRIP}
float brim(vec2 p){return 0.;}
float hole(vec2 p){return 0.;}

/* Солнечная сетка, которая бежит по дну */
float caustic(vec2 p){
  float t=uTime*.16;
  float a=abs(noise(p+vec2(t,t*.6))-noise(p*1.31+vec2(-t*.8,5.+t*.4))),b=abs(noise(p*1.9-vec2(t*.7,t))-noise(p*2.3+vec2(t,9.)));
  return pow(1.-a,9.)*.75+pow(1.-b,11.)*.45;
}
vec3 lightAt(vec2 p){float day=daylight();return mix(vec3(.10,.17,.42),vec3(.42,.86,.98),day)*(.62+.3*day);}

/* Ламинария: длинные ленты, качаются с течением. x — сколько закрывает, y — светлее к верхушке, z — своё число */
vec3 kelp(vec2 p,int i,float low,float high,float seed){
  float cell=high*.13,id0=floor(p.x/cell);vec3 r=vec3(0.);
  if(p.y>ridge(p.x,i)+high*1.05)return r;
  for(float k=-3.;k<=3.;k++){
    float id=id0+k,a=hash(id+seed*17.),b=hash(id*1.7+seed*31.),cx=(id+.5+(a-.5)*.8)*cell;
    float grove=smoothstep(.5,.72,noise(vec2(cx/(high*2.4)+seed*3.,seed*9.)));
    if(grove<=0.)continue;
    float h=mix(low,high,grove*(.3+.7*b)),v=(p.y-ridge(cx,i)+4.)/h;
    if(v<0.||v>1.)continue;
    float bend=(sin(v*4.2-uTime*.7+id*.9)*.05+sin(uTime*.33+id)*.07+.05)*v*h;
    float w=h*.018*(1.-v*.7)*(1.+.7*sin(v*46.+a*9.))+1.1,c=smoothstep(.8/uPx,-.8/uPx,abs(p.x-cx-bend)-w);
    r=mix(r,vec3(max(r.x,c),v,a),c);
  }
  return r;
}
/* Стайка: рыбки держатся вместе, каждая чуть по-своему */
vec3 school(vec2 p,vec3 c,vec2 at,float dir,float size,float seed,vec3 back,vec3 belly,float haze){
  vec2 r=p-at;if(abs(r.x)>size*17.||abs(r.y)>size*8.)return c;
  for(float i=0.;i<15.;i++){
    float a=hash(i*3.1+seed),b=hash(i*7.7+seed);
    vec2 o=vec2((a-.5)*26.+sin(uTime*(.3+.2*b)+i)*1.6,(b-.5)*10.*(1.-abs(a-.5))+sin(uTime*(.5+.3*a)+i*2.)*.8)*size;
    vec2 q=(r-o)/(size*(.8+.5*b))*vec2(dir,1.);
    if(abs(q.x)>1.7||abs(q.y)>.8)continue;
    q.y-=sin(q.x*2.6+uTime*9.+i*2.)*.07*smoothstep(.6,-1.4,q.x);
    float body=length(vec2(q.x*(q.x>0.?.95:1.05),q.y*(2.5+.7*step(0.,-q.x)*abs(q.x))))-1.;
    float tail=max(abs(q.y)-(-q.x-.82)*.8,max(q.x+.8,-1.45-q.x+abs(q.y)*.5)),f=min(body,tail),on=smoothstep(1.2/(size*uPx),-1.2/(size*uPx),f);
    if(on<=0.)continue;
    vec3 mat=mix(belly,back,smoothstep(-.16,.12,q.y));
    mat=mix(mat,vec3(.01),smoothstep(.11,.05,length(q-vec2(.62,.05))));
    vec3 g=mat*lightAt(p)*(1.05+.7*smoothstep(0.,.3,q.y))+belly*.5*pow(max(0.,sin(uTime*1.3+i*1.7)),12.)*smoothstep(.0,-.2,q.y)*daylight();
    c=mix(c,mix(g,depth(p.y),haze),on);
  }
  return c;
}
/* Медуза: купол сжимается — и она подрастает вверх, щупальца отстают */
vec3 jelly(vec2 p,vec3 c,vec2 at,float size,float seed){
  float beat=uTime*1.5+seed*9.,pulse=pow(.5+.5*sin(beat),1.6);
  at.y+=sin(beat-.9)*size*.12+sin(uTime*.13+seed*5.)*26.;at.x+=sin(uTime*.09+seed*11.)*34.;
  vec2 q=(p-at)/size;if(abs(q.x)>4.||q.y<-4.6||q.y>4.)return c;
  vec3 tone=mix(mix(uA,uB,fract(seed*3.7)),vec3(.55,.8,1.),.22),glow=tone*(.18+1.05*dusk);
  c+=glow*(.34*exp(-length(q-vec2(0.,.2))*1.15)+.12*exp(-length(q)*.5)*smoothstep(4.,2.4,length(q)))*(.3+.7*dusk);
  float wide=1.06-.2*pulse,tall=.74+.2*pulse,a=1.3/(size*uPx);
  float dome=length(vec2(q.x/wide,q.y/(q.y>0.?tall:.26+.05*sin(q.x*13.)))),in_=smoothstep(1.+a,1.-a,dome);
  float rib=.5+.5*cos(asin(clamp(q.x/wide/max(sqrt(max(0.,1.-pow(q.y/tall,2.))),.2),-1.,1.))*9.);
  float thick=.22+.6*pow(dome,5.)+.2*rib*dome;
  if(in_>0.)c=mix(c,c*.6+glow*1.1+tone*lightAt(p)*.34,in_*thick)+glow*in_*(.5*exp(-length(q-vec2(0.,.22))*4.5)+.3*pow(dome,9.));
  /* бахрома и щупальца */
  if(q.y<.1){
    float v=-q.y,t=0.;
    for(float i=0.;i<7.;i++){
      float x=(i-3.)*.27*wide*(1.-.08*v),len=(i==3.?2.4:3.2+hash(i+seed*7.)*1.2),sway=sin(v*2.1-beat*.8+i*.7)*.13*v*(.4+.3*sin(uTime*.4+i));
      float thin=abs(q.x-x-sway)-(i>1.&&i<5.?.075*(1.-v/len)*(1.+.5*sin(v*15.+i*2.)):.016);
      t=max(t,smoothstep(a*1.2,-a*.4,thin)*smoothstep(len,len*.35,v)*(i>1.&&i<5.?.55:.75));
    }
    c+=glow*t*(.62+.3*dusk)*smoothstep(0.,.12,v);
  }
  return c;
}

float wreck(){return post()-(narrow()?236.:298.);}

vec3 distant(vec2 p,vec3 c,vec3 fog){
  float day=daylight();
  vec3 lit=lightAt(p);
  /* кит — далеко, один проход за пару минут */
  {
    float go=mod(uTime*7.+uSeed*300.+(narrow()?200.:900.),1900.)-950.;
    vec2 q=(p-vec2(-go,uHorizon+mix(150.,196.,.5+.5*sin(uSeed*9.))+sin(uTime*.21)*12.))/(narrow()?.62:.9)+vec2(180.,92.);
    q.y+=sin(uTime*.95-q.x*.012)*pow(smoothstep(170.,350.,q.x),1.4)*19.-sin(uTime*.95-1.4)*3.;
    if(q.x>4.&&q.x<366.){
      vec4 t=strip(q,3.,max(0.,log2(3./uPx)));
      if(t.a>.01){vec3 mat=pow(t.rgb,vec3(2.2));c=mix(c,mix(mat*lit*(.5+.9*smoothstep(70.,130.,q.y)),depth(p.y),.58),t.a);}
    }
  }
  for(int i=0;i<3;i++){
    float f=float(i);
    vec2 s=p+uDrift*(.8-f*.25);s.y+=uRise[i];
    float d=ridge(s.x,i)-s.y,haze=mix(vec3(.8,.56,.3),vec3(.76,.48,.24),day)[i];
    if(i==1){
      /* корабль стоит на второй гряде, песок замёл его снизу */
      float k=narrow()?.6:1.06,x=wreck();
      vec2 q=(s-vec2(x,ridge(x,1)-20.))/k+vec2(170.,0.);
      if(q.x>1.&&q.x<345.){
        float lod=max(0.,log2(3./(k*uPx)));vec4 t=strip(q,0.,lod);
        if(t.a>.01){
          vec4 l=strip(q,1.,lod);
          vec3 mat=pow(t.rgb,vec3(2.2)),g=mat*lit*(.55+.95*smoothstep(10.,120.,q.y))*(1.+1.1*day*caustic(q*.03)*smoothstep(20.,70.,q.y));
          g=mix(g,depth(p.y),.34+.3*exp(-q.y/20.));
          float flick=.8+.2*sin(uTime*1.7+l.g*9.)*sin(uTime*.6+l.g*4.);
          g=mix(g,mix(vec3(.12,.95,.7),mix(uA,uB,.5),.3)*(.18+.62*l.r)*flick,l.a*dusk*smoothstep(.02,.3,l.r));
          c=mix(c,g,t.a);
        }
      }
      /* из трюма поднимаются пузыри */
      vec2 b=s-vec2(x+16.*k,ridge(x,1)+40.*k);
      if(b.y>0.&&b.y<330.&&abs(b.x)<40.){
        float up=b.y-uTime*34.,cell=floor(up/15.),r=hash(cell+3.),wob=sin(b.y*.045+r*20.)*7.*smoothstep(0.,60.,b.y);
        vec2 o=vec2(b.x-wob-(r-.5)*18.,(fract(up/15.)-.5)*15.);float size=(1.+2.6*r*r)*(.8+b.y*.002),l=length(o)-size;
        if(r>.25)c+=mix(vec3(.12,.2,.4),vec3(.4,.75,.85),day)*(smoothstep(1.1,.0,abs(l))*.8+smoothstep(.6,-.6,l)*.14)*smoothstep(330.,210.,b.y)*smoothstep(0.,10.,b.y);
      }
    }
    float on=smoothstep(-.7/uPx,.7/uPx,d);
    if(on>0.){
      float sl=(ridge(s.x+7.,i)-ridge(s.x-7.,i))/14.,dn=fbm(vec2(s.x*.013+f*31.,d*.05+sl*2.)),grit=fbm(vec2(s.x*.06,d*.16)+f*9.);
      vec3 mat=i==0?mix(vec3(.1,.16,.2),vec3(.22,.3,.3),grit):uGround*(.7+.5*dn);
      vec3 g=mat*lit*(.45+.75*exp(-d/42.)+.3*(dn-.5));
      g+=mat*lit*caustic(vec2(s.x*.035,d*.09)+f*7.)*day*.9*exp(-d/60.);
      c=mix(c,mix(g,depth(p.y),clamp(haze+.2*smoothstep(0.,60.,d)*(1.-f*.4),0.,1.)),on);
    }
    if(i!=1){
      vec3 k=kelp(s,i,i==0?40.:54.,i==0?112.:176.,uSeed+f*2.+1.);
      if(k.x>0.){
        vec3 leaf=mix(vec3(.03,.13,.08),vec3(.22,.36,.1),k.y)*(.7+.6*k.z);
        c=mix(c,mix(leaf*lit*(.5+1.1*k.y),depth(p.y),haze*.86),k.x*.96);
      }
    }
    if(i==1){
      float go=mod(uTime*17.+uSeed*500.+300.,1700.)-850.;
      c=school(p,c,vec2(go,uHorizon+66.+sin(uTime*.23)*24.),1.,8.,3.,vec3(.1,.28,.5),vec3(.8,.9,.95),.4);
    }
  }
  float x0=post();
  if(narrow()){
    c=jelly(p,c,vec2(-uRes.x/uPx*.5+74.,uHorizon+96.),17.,.31);
    c=jelly(p,c,vec2(x0-150.,uHorizon+74.),11.,.77);
  }else{
    c=jelly(p,c,vec2(x0-150.,uHorizon+236.),34.,.31);
    c=jelly(p,c,vec2(x0+206.,uHorizon+262.),25.,.77);
    c=jelly(p,c,vec2(x0-300.,uHorizon+178.),15.,.52);
    c=jelly(p,c,vec2(x0+96.,uHorizon+318.),13.,.09);
  }
  float go=mod(-uTime*23.+uSeed*700.+900.,1800.)-900.;
  c=school(p,c,vec2(go,uHorizon+26.+sin(uTime*.31+2.)*18.),-1.,12.,8.,vec3(.95,.42,.06),vec3(1.,.78,.36),.12);
  /* планктон: днём — взвесь, ночью светится */
  float quiet=mix(1.,.3,smoothstep(uWords.x+110.,uWords.x-140.,p.x)*smoothstep(uWords.y-60.,uWords.y+30.,p.y));
  float specks=flakes(vec2(p.x,-p.y),46.,5.,1.,3.)+flakes(vec2(p.x+30.,-p.y),92.,8.,1.8,11.)*.8;
  c+=specks*quiet*mix(vec3(.2,.34,.4)*day,mix(uA,uB,step(.5,noise(p*.01)))*.9,dusk)*(.45+.3*sin(uTime+p.x*.02));
  /* кораллы — на нашей гряде, по краям и за фонарём */
  for(float e=0.;e<6.;e++){
    float step_=narrow()?330.:372.,x=(e-3.)*step_+(narrow()?-6.:148.)+(hash(e+uSeed)-.5)*50.,pickd=mod(e,4.)*208.;
    float size=narrow()?.72:.94;vec2 q=(p-vec2(x,ridge(x,3)-9.))/size+vec2(103.,0.);
    if(q.x<1.||q.x>206.||q.y>130.||q.y<0.)continue;
    q.x+=sin(uTime*.8+q.y*.05+e)*q.y*q.y*.00035;
    vec4 t=strip(vec2(q.x+pickd,q.y),2.,max(0.,log2(3./(size*uPx))));
    if(t.a<.01)continue;
    vec3 mat=pow(t.rgb,vec3(2.2)),g=mat*lit*(.75+.7*smoothstep(0.,90.,q.y))*(1.+.8*day*caustic(p*.03));
    g+=mat*(lamp(p)*1.6+pool(p)*1.1)+mat*mix(uA,uB,.5)*dusk*.4;
    c=mix(c,mix(g,depth(p.y),.1),t.a);
  }
  return c;
}

/* Песок: рябь от волн, солнечная сетка, ракушки */
vec3 soil(vec2 p,float d,float sl,float drifts,float fine){
  float day=daylight();
  /* у дна вода тоньше: песок остаётся песочным, а не зелёным */
  vec3 lit=lightAt(p);lit=mix(lit,dot(lit,vec3(.33))*vec3(1.25,1.02,.74),.6*day);
  float wave=d*.36+2.6*noise(vec2(p.x*.018,d*.03))+p.x*sl*.02,ribs=sin(wave*3.+1.8*noise(vec2(p.x*.04,d*.1)))*smoothstep(4.,18.,d);
  vec3 mat=mix(vec3(.62,.54,.38),vec3(.78,.7,.52),drifts)*(1.+.16*ribs+.2*(fine-.5)+.06*(hash2(floor(p*1.4))-.5));
  float slant=clamp(.72-sl*.5*clamp((post()-210.-p.x)/140.,-1.,1.),.3,1.2);
  vec3 g=mat*lit*(.5+.6*exp(-d/70.))*slant*(1.+.12*ribs);
  g+=mat*mix(vec3(.6,.95,1.),uLight,.4)*caustic(vec2(p.x*.03,d*.062+sl))*day*.85*exp(-d/110.);
  g+=lit*exp(-d/2.2)*.3;
  g+=mat*pool(p)*(.8+.3*ribs)+mat*mix(uA,uB,.4)*dusk*.05;
  /* ракушки и камешки */
  vec2 k=vec2(26.,15.),e=floor(p/k);float s=hash2(e+7.);
  if(s>.84){
    vec2 o=(fract(p/k)-.5-(vec2(hash(s*71.),hash(s*37.))-.5)*.5)*k;float r=1.4+2.*hash(s*19.),l=length(o*vec2(1.,1.5)),turn=atan(o.y+r*.5,o.x);
    vec3 shell=mix(mix(vec3(.9,.75,.66),vec3(.72,.5,.52),hash(s*5.)),vec3(.34,.38,.42),step(.6,hash(s*11.)))*(.75+.25*cos(turn*11.));
    g*=1.-.4*smoothstep(1.6,.5,length((o+vec2(-1.,r*.6))*vec2(.8,1.7))/r);
    g=mix(g,shell*(lit*(.8+.4*o.y/r)+pool(p)),smoothstep(r+.5,r-.5,l)*smoothstep(3.,8.,d));
  }
  return g;
}`,
};
