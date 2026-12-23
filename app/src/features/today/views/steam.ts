import { line } from './line';
import { drawWorks, ROW, SHIP, STACKS, TOWER, TRAIN, WORKS } from './steamDrawing';
import { STRIP } from './strip';
import type { SceneView } from './view';

/** Небо общее, но через угольный дым: краски выцветают в сепию, облака — тяжёлые клубы */
const BACKDROP = /* glsl */ `
float post(){return uLamp.y>0.?uLamp.x:min(410.,uRes.x/uPx*.5-20.);}
bool narrow(){return uRes.x/uPx<900.;}
vec3 sepia(vec3 c,float k){float l=dot(c,vec3(.3,.55,.15));return mix(c,l*mix(vec3(1.22,.98,.74),vec3(1.34,.94,.6),uDay),k);}
vec3 soot(){return sepia(mix(uSkyLow,uSkyMid,mix(.45,.2,uDay)),.72)*mix(.85,.92,uDay)+vec3(.16,.07,.02)*dusk;}

vec3 backdrop(vec2 p){
  vec3 c=sepia(sky(p,uHorizon),.62);
  float t=clamp((p.y-uHorizon)/(uTop-uHorizon),0.,1.);
  float quiet=mix(1.,.45,smoothstep(uWords.x+110.,uWords.x-140.,p.x)*smoothstep(uWords.y-60.,uWords.y+30.,p.y));
  /* клубы дыма: край к свету горит, низ в тени */
  vec2 q=vec2(p.x*.0042+uTime*.007+uSeed,p.y*.0082),d=normalize(vec2(uSun.x-p.x,uSun.y-p.y+60.))*.09;
  float n=fbm(q+.5*fbm(q*2.1+3.)),lit=n-fbm(q+d+.5*fbm((q+d)*2.1+3.)),on=smoothstep(.56,.78,n)*smoothstep(1.02,.5,t)*smoothstep(0.,.1,t);
  vec3 smoke=soot()*.62+sepia(uLight,.4)*max(uSun.z,uMoon.z*.35)*clamp(.25+lit*3.4,0.,1.)*.75;
  smoke+=vec3(.3,.13,.05)*dusk*smoothstep(.7,.05,t);
  c+=vec3(.2,.085,.03)*dusk*smoothstep(.5,0.,t)*quiet;
  return mix(c,smoke,on*.72*quiet);
}
`;

const stacks = STACKS.map(([x, y]) => `vec2(${x}.,${y}.)`).join(',');

/** «Стимпанк»: Петербург на пару. Часы на башне показывают настоящее время, под ногами у ёжика крутится механизм */
export const steam: SceneView = {
  horizon: 168,
  layers() {
    const flat = line(() => 120);
    return [flat, flat, flat, line((x) => 84 + 20 * Math.cos(((x - 400) / 940) * 2 * Math.PI))];
  },
  noAurora: true,
  ground: [0.42, 0.24, 0.13],
  city: { zoom: 1.12, base: () => 176 },
  gear: { wear: 'goggles', things: ['rock', 'apple', 'badge'] },
  art: { ...WORKS, draw: drawWorks },
  backdrop: BACKDROP,
  glsl: /* glsl */ `${STRIP}
float brim(vec2 p){return 0.;}
float hole(vec2 p){return 0.;}
const vec2 STACK[${STACKS.length}]=vec2[${STACKS.length}](${stacks});

/* Латунь: в ней отражается небо сверху и земля снизу. h — высота по кругу бока, −1…1 */
vec3 metal(vec3 tint,float h,vec2 p){
  vec3 up=mix(uSkyLow,uSkyMid,.5)*.8+uAir*.35,hot_=uLight*max(uSun.z,uMoon.z*.35);
  float band=smoothstep(-.1,.75,h),line_=exp(-pow((h-.52)*5.,2.));
  return tint*(mix(uAir*.22+.012,up*1.15,band)+hot_*line_*1.1+WARM*(lamp(p)*.5+dusk*.05));
}
/* Шестерня: x — сколько закрывает, y — свет на ней, z — 1 на ободе и ступице */
vec3 gear(vec2 q,float r,float teeth,float turn){
  float l=length(q);
  if(l>r*1.16)return vec3(0.);
  float a=atan(q.y,q.x)-turn,s=.8/uPx,tooth=clamp(sin(a*teeth)*2.6,-1.,1.);
  float edge=r*(1.+.63/teeth*tooth),rim=r*.74,hub=r*.26;
  float spoke=abs(fract(a/6.2832*5.)-.5)*6.2832/5.*l;
  float body=smoothstep(s,-s,l-edge)*max(max(smoothstep(-s,s,l-rim),smoothstep(s,-s,l-hub)),smoothstep(-s,s,spoke-(6.2832/5.*l*.5-r*.085)));
  body*=smoothstep(-s,s,l-r*.09);
  float bevel=smoothstep(2.6,.2,abs(l-rim))+smoothstep(2.2,.2,abs(l-edge));
  float light=dot(q/max(l,.01),normalize(vec2(uSun.z>.02?sign(uSun.x):-.5,1.)));
  return vec3(body,.55+.45*light*mix(.35,1.,step(rim,l)),clamp(bevel*light,-1.,1.));
}

/* Рисунок: q — место в нём, size — крупнее во столько раз, far — сколько дымки */
vec3 made(vec2 q,float size,float far,vec3 c,vec3 fog,float foot){
  float lod=max(0.,log2(3./(size*uPx)));
  vec4 t=strip(q,0.,lod);
  if(t.a<=.01)return c;
  vec4 l=strip(q,1.,lod);
  vec3 mat=pow(t.rgb,vec3(2.2)),air=sepia(uAir,.35);
  vec3 wall=mat*(air*(.62+.4*smoothstep(0.,150.,q.y))*(1.+.9*uNight)+sepia(uLight,.25)*max(uSun.z,uMoon.z*.3)*.78);
  /* газовые фонари у подножия */
  wall+=mat*WARM*exp(-max(q.y,0.)/30.)*dusk*.9*foot;
  float fire=step(.5,l.b),on=max(fire,step(1.-uAwake,fract(l.g*7.+floor(uTime*.02+l.g*9.)*.137)));
  vec3 lamp_=mix(mix(vec3(1.,.5,.16),vec3(1.,.74,.36),l.g),vec3(1.4,.36,.06)*(.8+.3*noise(vec2(uTime*5.,l.g*40.))),fire);
  wall=mix(wall,lamp_*(.3+l.r),l.a*l.r*on*max(dusk,fire*.75)*(1.-far*.5));
  wall=mix(wall,fog,clamp(far+(1.-far)*foot*.6*exp(-max(q.y,0.)/26.),0.,.96));
  return mix(c,wall,t.a);
}
/* Пар из трубы: v — от её края */
vec3 plume(vec2 v,float tall,float seed,float far,vec3 c,vec3 fog){
  if(v.y<-2.||v.y>tall||v.x>tall*.8||v.x<-tall*.4)return c;
  float bend=v.y*.34+v.y*v.y*.0011+(noise(vec2(v.y*.02-uTime*.3,seed))-.5)*v.y*.42,w=5.+v.y*.2,x=(v.x-bend)/w;
  if(abs(x)>1.4)return c;
  float puff=fbm(vec2(x*1.5+seed,v.y*.034-uTime*.5)),k=smoothstep(1.,.15,abs(x)+(puff-.5)*1.3)*smoothstep(tall,tall*.3,v.y)*smoothstep(-2.,4.,v.y);
  vec3 lit=soot()*.95+sepia(uLight,.3)*max(uSun.z,uMoon.z*.3)*(.3+.5*clamp(-x*.7+puff-.2,0.,1.))+WARM*.24*dusk*exp(-v.y/24.);
  return mix(c,mix(lit+.05,fog,far),k*.82);
}
vec3 works(vec2 p,float size,float far,vec3 c,vec3 fog){
  vec2 q=p/size;float cell=floor(q.x/${ROW}.);q.x-=cell*${ROW}.;
  if(q.x>1.&&q.x<${ROW}.-1.)c=made(q,size,far,c,fog,1.);
  for(int i=0;i<${STACKS.length};i++)c=plume(q-STACK[i],mix(150.,110.,far)+30.*hash(float(i)+cell),float(i)*3.7+cell*5.+uSeed,far,c,fog);
  if(far<.3){vec3 g=gear(q-vec2(430.,60.),11.,12.,uTime*.4);c=mix(c,metal(vec3(1.,.66,.26),g.y,p)+.05*g.z,g.x);}
  return c;
}

/* Поезд по кирпичному виадуку: проходит раз в сорок секунд, дым ложится на вагоны */
vec3 rail(vec2 p,vec3 c,vec3 fog){
  const float DECK=172.;
  float y=p.y-DECK;
  if(y<7.&&y>-90.){
    float x=mod(p.x+20.,74.)-37.,open=length(vec2(x,max(y+22.,0.)*1.05))-27.,a=.8/uPx;
    float body=y>-6.?1.:smoothstep(-a,a,open);
    float level=floor(y/4.),joint=min(min(fract((p.x+mod(level,2.)*5.)/10.),1.-fract((p.x+mod(level,2.)*5.)/10.))*10.,min(fract(y/4.),1.-fract(y/4.))*4.);
    vec3 brick=mix(vec3(.34,.13,.075),vec3(.5,.23,.13),hash(floor((p.x+mod(level,2.)*5.)/10.)+level*31.))*(1.-.3*smoothstep(.9,.1,joint));
    brick=mix(brick,vec3(.75,.5,.3),smoothstep(5.,4.,abs(open-2.5)*2.)*step(y,-6.));
    vec3 g=brick*(sepia(uAir,.35)*(1.+.8*uNight)+sepia(uLight,.25)*max(uSun.z,uMoon.z*.3)*.7);
    if(y>-6.)g=metal(vec3(.62,.36,.17),(y-.5)/6.5,p);
    g=mix(g,fog,.3+.5*smoothstep(-20.,-80.,y));
    c=mix(c,g,body);
  }
  float go=mod(uTime-30.,40.)*62.-1160.,x=p.x-go;
  vec2 q=vec2(x+${TRAIN.at}.+${TRAIN.width}.,y-6.6);
  if(q.x>${TRAIN.at}.&&q.x<${TRAIN.at + TRAIN.width}.-1.&&q.y>0.&&q.y<${TRAIN.height}.)c=made(q,1.,.16,c,fog,0.);
  float back=${TRAIN.stack - TRAIN.width}.-x;
  if(back>-14.&&back<420.&&y>30.&&y<170.){
    float age=max(back,0.)/62.,h=${TRAIN.height + 6}.+7.*age+16.*(1.-exp(-age*1.6)),w=5.+7.*age;
    float n=fbm(vec2((p.x)*.032,y*.034-uTime*.12)),k=smoothstep(1.,.1,abs(y-h-(n-.5)*w*1.4)/w)*smoothstep(-14.,-2.,back)*exp(-age*.5)*(.55+.8*n);
    c=mix(c,soot()*1.05+.04+sepia(uLight,.3)*max(uSun.z,uMoon.z*.3)*.5*n+WARM*dusk*.2*exp(-back/30.),clamp(k,0.,.9));
  }
  return c;
}

/* Циферблат: идут настоящие стрелки */
vec3 dial(vec2 q,float k,vec3 c){
  float r=length(q),a=.8/(uPx*k);
  if(r>${TOWER.dialR}.5)return c;
  vec3 face=mix(vec3(.93,.85,.68)*(sepia(uAir,.3)*.95+sepia(uLight,.2)*max(uSun.z,.1)*.5),vec3(1.3,.82,.36)*(1.05-.45*r/${TOWER.dialR}.),dusk);
  float turn=atan(q.x,q.y)/6.2832,hour=(.5-abs(fract(turn*12.+.5)-.5))/12.*6.2832*r,quarter=(.5-abs(fract(turn*4.+.5)-.5))/4.*6.2832*r,minute=(.5-abs(fract(turn*60.+.5)-.5))/60.*6.2832*r;
  float ink=smoothstep(a,-a,max(hour-.8,abs(r-24.6)-2.6));
  ink=max(ink,smoothstep(a,-a,max(quarter-1.5,abs(r-23.6)-3.6)));
  ink=max(ink,smoothstep(a,-a,max(minute-.24,abs(r-28.6)-.9)));
  ink=max(ink,smoothstep(a,-a,abs(r-30.4)-.5)*.8);
  float h=uHour/12.*6.2832,m=uHour*6.2832;
  for(int i=0;i<2;i++){
    float t=i<1?h:m,reach=i<1?15.5:24.5,w=i<1?1.9:1.25;
    vec2 d=vec2(q.x*cos(t)-q.y*sin(t),q.x*sin(t)+q.y*cos(t));
    float s=max(abs(d.x)-w*(1.15-.8*d.y/reach),abs(d.y-reach*.5+2.5)-reach*.5-2.5);
    ink=max(ink,smoothstep(a,-a,s));
  }
  ink=max(ink,smoothstep(a,-a,r-2.8));
  face=mix(face,vec3(.05,.025,.02)+.03*uAir,ink);
  return mix(c,face,smoothstep(${TOWER.dialR}.+a,${TOWER.dialR}.-a,r));
}
vec3 clock(vec2 p,vec3 c,vec3 fog){
  float k=narrow()?.66:1.,x=narrow()?-uRes.x/uPx*.5+86.:post()-222.;
  vec2 q=(p-vec2(x,90.))/k+vec2(${TOWER.width / 2}.,0.);
  if(q.x<-90.||q.x>${TOWER.width}.+90.||q.y<0.||q.y>${WORKS.height}.)return c;
  vec2 o=q-vec2(${TOWER.width / 2}.,${TOWER.dial}.);
  c+=vec3(1.,.6,.22)*dusk*.3*exp(-max(length(o)-30.,0.)/34.)*smoothstep(125.,50.,length(o));
  if(q.x>1.&&q.x<${TOWER.width}.-1.)c=made(q+vec2(${TOWER.at}.,0.),k,.03,c,fog,.6);
  c=dial(o,k,c);
  /* окно механизма: внутри светло, шестерни сцеплены */
  vec2 w=q-vec2(${TOWER.width / 2}.,${TOWER.works}.);float r=length(w),a=.8/(uPx*k);
  if(r<${TOWER.worksR}.+1.){
    vec3 in_=mix(vec3(.05,.022,.014),vec3(.95,.42,.1)*(.75-.018*r),mix(.35,1.,dusk));
    float t=uTime*.5,shut=mix(1.,.4,dusk);
    vec3 g1=gear(w-vec2(-7.,-6.),14.,14.,t),g2=gear(w-vec2(11.6,7.),9.,9.,-t*14./9.+.2),g3=gear(w-vec2(-9.,16.4),8.,8.,-t*14./8.);
    in_=mix(in_,metal(vec3(.8,.42,.18),g3.y,p)*.8*shut,g3.x);
    in_=mix(in_,metal(vec3(1.,.66,.26),g1.y,p)*shut+vec3(.1,.06,.03)*g1.z,g1.x);
    in_=mix(in_,metal(vec3(.95,.5,.24),g2.y,p)*shut+vec3(.1,.06,.03)*g2.z,g2.x);
    in_+=vec3(.9,1.,1.)*.12*smoothstep(3.,0.,abs(w.x+w.y*.6+6.))*(.4+.6*uDay);
    c=mix(c,in_,smoothstep(${TOWER.worksR}.+a,${TOWER.worksR}.-a,r));
  }
  return c;
}

vec3 ship(vec2 p,vec3 c,vec3 fog,vec2 at,float k,float far,float seed){
  vec2 q=(p-at-vec2(0.,5.*sin(uTime*.35+seed)))/k;
  float lean=.018*sin(uTime*.28+seed);q=vec2(q.x+q.y*lean,q.y-q.x*lean);
  q+=vec2(${SHIP.width / 2}.,${SHIP.height / 2}.);
  if(q.x<2.||q.x>${SHIP.width}.-2.||q.y<2.||q.y>${SHIP.height}.-2.)return c;
  c=made(q+vec2(${SHIP.at}.,${SHIP.y}.),k,far,c,fog,0.);
  /* винт */
  vec2 v=q-vec2(${SHIP.width / 2 + 61}.,27.5);
  float blade=exp(-pow(v.x/1.3,2.))*smoothstep(13.,11.5,abs(v.y))*(.35+.4*abs(sin(uTime*31.+v.y*.12)));
  return mix(c,vec3(.75,.55,.32)*(uAir+uLight*uSun.z*.5),blade*(1.-far)*.8);
}

vec3 distant(vec2 p,vec3 c,vec3 fog){
  fog=soot();
  float half_=uRes.x/uPx*.5,wide=2.*half_+700.;
  /* дальние дирижабли */
  c=ship(p+uDrift*.9,c,fog,vec2(mod(uTime*3.4+half_*1.5,wide)-half_-350.,uHorizon+176.),.24,.62,1.);
  vec2 w=(p+uDrift*.92-uCityBox.xy)/uCityZoom;
  if(w.y>=0.)c=mix(c,sepia(skyline(w,c,fog,1.,0.),.55),.96);
  c=mix(c,fog,.34*exp(-abs(p.y-uHorizon)/50.));
  c=works(p+vec2(uDrift.x*.7+330.,uRise.x+uDrift.y*.7-146.),.56,.56,c,fog);
  if(!narrow()){
    float x=mod(post()-96.-(uTime-40.)*7.+half_+350.,wide)-half_-350.;
    c=ship(p+uDrift*.6,c,fog,vec2(x,uHorizon+306.),.92,.06,4.);
  }else c=ship(p+uDrift*.6,c,fog,vec2(mod(60.-(uTime-40.)*5.+half_+150.,2.*half_+300.)-half_-150.,uHorizon+150.),.36,.12,4.);
  c=rail(p+vec2(uDrift.x*.5,uRise.x),c,fog);
  c=works(p+vec2(uDrift.x*.32-(narrow()?-half_+20.:post()-1010.),uRise.y-88.),1.,.14,c,fog);
  c=clock(p+vec2(uDrift.x*.2,uRise.z),c,fog);
  /* мостовая перед заводами */
  float y=94.-p.y;
  if(y>0.)c=mix(c,mix(fog,vec3(.09,.05,.035)*(uAir*2.+WARM*dusk*.5+uLight*uSun.z*.5),smoothstep(0.,30.,y)),smoothstep(0.,1.5,y));
  return c;
}

/* Земля — корпус машины: по краю медная труба, ниже листы на заклёпках, в прорезях крутятся шестерни */
vec3 soil(vec2 p,float d,float sl,float drifts,float fine){
  float worn=smoothstep(.5,.76,fbm(p*.03+uSeed)),dust_=.86+.22*fine;
  float cell=300.,id=floor((p.x+90.)/cell),x=mod(p.x+90.,cell)-cell*.5,line_=p.y-ridge(p.x-x,3);
  float a=.8/uPx;
  /* листы: шов каждые 100 px и поперёк */
  float s=mod(p.x+40.,100.),v=min(s,100.-s),h=abs(d-46.),plate_=hash(floor((p.x+40.)/100.)+step(46.,d)*31.);
  vec3 tint=mix(vec3(.6,.3,.13),vec3(.46,.24,.12),plate_)*dust_;
  tint=mix(tint,vec3(.27,.4,.2),worn*.42);
  vec3 g=slope(p,d+10.,sl,tint*1.1,.35+.4*drifts)+tint*pool(p)*1.1;
  g*=1.-.55*smoothstep(1.3,.2,min(v,h));
  g+=tint*.5*(uAir+uLight*.4)*smoothstep(1.2,.3,abs(min(v,h)-2.))*.6;
  /* заклёпки */
  vec2 k=vec2(v-7.,mod(d+3.,12.)-6.),k2=vec2(mod(p.x+46.,12.)-6.,h-7.);
  if(abs(k2.y)<3.)k=k2;
  float r=length(k);
  if(r<4.&&d>17.)g=mix(g*(1.-.35*smoothstep(4.,2.2,r)),metal(vec3(.95,.6,.28),clamp((k.y*(h<12.?1.:-1.)+k.x*.3)/2.4,-1.,1.),p),smoothstep(2.2+a,2.2-a,r));
  /* прорезь с механизмом */
  if(hash(id+uSeed)>.12){
    vec2 q=vec2(x,p.y-(ridge(p.x-x,3)-47.));
    float slot=length(vec2(max(abs(q.x)-54.,0.),q.y))-24.;
    g*=1.-.5*smoothstep(12.,3.5,slot)*step(0.,slot);
    if(slot<5.){
      vec3 rim=metal(vec3(1.,.68,.28),clamp(1.-abs(slot-2.2)*.8+q.y*.012,-1.,1.),p);
      vec3 in_=vec3(.028,.014,.012)+vec3(1.1,.36,.07)*(.1+.3*dusk+.06*sin(uTime*1.7+id))*exp(-abs(q.y+18.)/20.);
      float t=uTime*(.35+.2*hash(id))*(mod(id,2.)*2.-1.);
      vec3 g1=gear(q-vec2(-30.,-5.),29.,22.,t),g2=gear(q-vec2(16.4,4.),19.,14.,-t*22./14.+.1),g3=gear(q-vec2(50.,-8.),18.,14.,t*22./14.);
      float shut=mix(1.,.34,dusk);
      in_=mix(in_,metal(vec3(.6,.3,.14),g3.y,p)*1.1*shut+.05*g3.z,g3.x);
      in_=mix(in_,metal(vec3(1.,.62,.24),g1.y,p)*1.15*shut+vec3(.12,.075,.05)*g1.z,g1.x);
      in_=mix(in_,metal(vec3(.9,.46,.2),g2.y,p)*1.15*shut+vec3(.12,.075,.05)*g2.z,g2.x);
      in_+=pool(p)*vec3(.5,.3,.14)*(g1.x+g2.x+g3.x)*.4;
      in_*=1.-.6*smoothstep(-7.,0.,slot)*smoothstep(-30.,20.,q.y);
      g=mix(g,mix(in_,rim,smoothstep(-a,a,slot)),smoothstep(5.+a,5.-a,slot));
    }
  }
  /* труба по краю, на ней фланцы */
  if(d<15.){
    float bend=(7.-d)/7.,joint=abs(mod(p.x+75.,150.)-75.),cuff=smoothstep(9.+a,9.-a,joint),wide=mix(6.6,7.6,cuff);
    vec3 pipe=metal(mix(vec3(.98,.52,.26),vec3(.42,.66,.36),worn*.45),bend*.95,p);
    pipe=mix(pipe,metal(vec3(1.,.72,.3),bend,p),cuff);
    pipe*=1.-.5*smoothstep(1.4,.3,abs(joint-9.));
    pipe+=pool(p)*vec3(.6,.36,.18)*smoothstep(-.4,.7,bend);
    g*=1.-.55*smoothstep(15.,12.,d);
    g=mix(g,pipe,smoothstep(7.+wide+a,7.+wide-a,d));
  }
  return g;
}`,
};
