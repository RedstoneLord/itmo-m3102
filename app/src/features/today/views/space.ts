import { seeded } from '../../../lib/landscape';
import { line } from './line';
import { BASE, drawBase, ROCKET } from './spaceDrawing';
import { STRIP } from './strip';
import type { SceneView } from './view';

/** Гряда из волн и острых гребней: [размах, длина, острота] */
function range(random: () => number, base: number, waves: [number, number, number][], crest?: number) {
  const shifts = waves.map(() => random() * 7);
  return line((x) =>
    waves.reduce((sum, [size, length, sharp], at) => {
      const turn = crest !== undefined && at === 0 ? ((x - crest) / length) * 2 * Math.PI : (x / length) * 2 * Math.PI + shifts[at]!;
      const wave = Math.cos(turn);
      return sum + size * (wave * (1 - sharp) + (1 - 2 * Math.abs(Math.sin(turn / 2 + shifts[at]!))) * sharp);
    }, base),
  );
}

/** Небо без воздуха: туманность в двух акцентах сайта, звёзды и Земля. Половина картинки — здесь */
const BACKDROP = /* glsl */ `
float post(){return uLamp.y>0.?uLamp.x:min(410.,uRes.x/uPx*.5-20.);}
bool narrow(){return uRes.x/uPx<900.;}
/* Земля: где стоит и какого размера */
vec3 globe(){return narrow()?vec3(-uRes.x/uPx*.5+84.,uHorizon+82.,40.):vec3(post()-214.,uHorizon+212.,94.);}
/* Свет на Луне: днём — солнце, ночью — сама Земля */
vec3 source(){return mix(vec3(globe().xy,.62),uSun,step(.02,uSun.z));}

float n3(vec3 p){float z=floor(p.z),f=fract(p.z);f=f*f*(3.-2.*f);return mix(noise(p.xy+z*37.7),noise(p.xy+(z+1.)*37.7),f);}
float f3(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.07+11.7;a*=.5;}return s;}

const vec4 SIGN[14]=vec4[14](vec4(1.,1.38,1.001,1.38),vec4(0.,1.,0.,0.),vec4(0.,0.,1.,1.),vec4(1.,1.,1.,0.),vec4(1.75,1.,2.75,1.),vec4(2.25,1.,2.25,0.),vec4(3.5,0.,3.5,1.),vec4(3.5,1.,4.05,.42),vec4(4.05,.42,4.6,1.),vec4(4.6,1.,4.6,0.),vec4(5.3,.5,5.8,1.),vec4(5.8,1.,6.3,.5),vec4(6.3,.5,5.8,0.),vec4(5.8,0.,5.3,.5));
vec3 stars(vec2 p,float size,float share,float power,float seed){
  vec2 g=floor(p/size),q=fract(p/size)-.5;float s=hash2(g+seed);
  if(s<share)return vec3(0.);
  vec2 o=q-(vec2(hash(s*91.),hash(s*47.))-.5)*.8;
  float tw=.7+.3*sin(uTime*(.8+2.*hash(s*13.))+s*90.),big=hash(s*31.),r=length(o)*size;
  vec3 tint=mix(vec3(.72,.82,1.),vec3(1.,.86,.7),step(.7,hash(s*7.)));
  float core=smoothstep(1.35,.1,r/(.55+big*.75)),cross_=big>.9?exp(-abs(o.x)*size*2.4)*exp(-abs(o.y)*size*.34)+exp(-abs(o.y)*size*2.4)*exp(-abs(o.x)*size*.34):0.;
  return tint*tw*power*(core*(.4+big)+cross_*.5);
}

vec3 earth(vec2 p,vec3 c){
  vec3 g=globe();vec2 q=(p-g.xy)/g.z;float r=length(q);
  bool day=uSun.z>.02;
  vec3 to=day?normalize(vec3((uSun.xy-g.xy)/220.,.18)):normalize(vec3(-.62,.34,.62));
  if(r>1.7)return c;
  float side=dot(q/max(r,.001),to.xy);
  /* воздух: голубая кайма, гаснет на ночной стороне */
  c+=vec3(.16,.42,1.)*exp(-max(r-1.,0.)*13.)*smoothstep(-.55,.7,side)*.75;
  float on=smoothstep(1.,1.-1.6/(g.z*uPx),r);
  if(on<=0.)return c;
  vec3 n=vec3(q,sqrt(max(0.,1.-r*r)));
  /* ось наклонена, планета медленно поворачивается */
  float ca=.92,sa=.39;vec3 m=vec3(ca*n.x-sa*n.y,sa*n.x+ca*n.y,n.z);
  float turn=uTime*.018+uSeed*2.,ct=cos(turn),st=sin(turn);
  vec3 w=vec3(ct*m.x+st*m.z,m.y,-st*m.x+ct*m.z);
  float land=f3(w*1.75+vec3(3.1,1.7,8.2)),high=f3(w*5.+20.);
  float shore=smoothstep(.5,.525,land+.1*(high-.5));
  vec3 sea=mix(vec3(.006,.045,.15),vec3(.02,.16,.3),smoothstep(.4,.5,land));
  vec3 soil_=mix(vec3(.06,.17,.05),vec3(.42,.3,.14),smoothstep(.42,.66,high+.35*(.5-abs(w.y))));
  vec3 mat=mix(sea,soil_,shore);
  mat=mix(mat,vec3(.86,.92,1.),smoothstep(.76,.86,abs(w.y)+.16*(high-.5)));
  vec3 e=vec3(ct*m.x+st*m.z,m.y,-st*m.x+ct*m.z)+.22*vec3(f3(w*2.4+40.),f3(w*2.4+60.),0.);
  float cloud=smoothstep(.5,.74,f3(e*vec3(2.6,4.6,2.6)+vec3(uTime*.006,0.,0.)));
  mat=mix(mat*(1.-.4*smoothstep(.44,.62,f3((e+.03)*vec3(2.6,4.6,2.6)+vec3(uTime*.006,0.,0.)))),vec3(.95,.97,1.),cloud*.94);
  float lit=dot(n,to),light=smoothstep(-.1,.75,lit);
  vec3 half_=normalize(to+vec3(0.,0.,1.));
  vec3 g3=mat*light*1.35+vec3(1.,.9,.7)*pow(max(dot(n,half_),0.),60.)*(1.-shore)*(1.-cloud)*.7*step(0.,lit);
  /* огни городов на ночной стороне */
  g3+=vec3(1.,.62,.25)*shore*(1.-cloud)*smoothstep(.05,-.2,lit)*smoothstep(.62,.8,n3(w*44.))*smoothstep(.45,.6,high)*.9;
  float rim=pow(1.-n.z,2.4);
  g3+=vec3(.2,.5,1.)*rim*smoothstep(-.35,.6,lit)*.85;
  return mix(c,g3+vec3(.004,.008,.022),on);
}

vec3 backdrop(vec2 p){
  float t=clamp((p.y-uHorizon)/(uTop-uHorizon),0.,1.);
  float quiet=mix(1.,.34,smoothstep(uWords.x+110.,uWords.x-140.,p.x)*smoothstep(uWords.y-60.,uWords.y+30.,p.y));
  vec3 a=mix(uA,vec3(dot(uA,vec3(.33))),.12),b=mix(uB,vec3(.2,.24,.9),.3);
  vec3 c=mix(vec3(.02,.026,.07),vec3(.005,.007,.024),smoothstep(0.,.8,t))+mix(a,b,.5)*.02;
  /* Млечный Путь — наискосок, от горизонта слева к правому верхнему углу */
  vec2 q=p-vec2(70.,uHorizon+190.);q=vec2(q.x*.93+q.y*.37,-q.x*.37+q.y*.93);
  vec2 bend=vec2(q.x,q.y+46.*(fbm(q*.0042+uSeed)-.5)*2.);
  float band=exp(-pow(abs(bend.y)/92.,1.7)),wide=exp(-pow(abs(bend.y)/230.,2.));
  float gas=fbm(bend*vec2(.0052,.0088)+vec2(uTime*.002,uSeed)),fine=fbm(bend*.021+gas*2.4);
  float dust=smoothstep(.34,.62,fbm(bend*vec2(.0068,.017)+7.+gas*.8));
  vec3 cloud=mix(a,b,smoothstep(.36,.62,gas+.0005*q.x))*(wide*smoothstep(.38,.8,gas)*.42+band*(.06+1.36*gas*fine));
  cloud+=mix(vec3(.9,.85,1.),a,.35)*band*band*pow(fine,2.)*.62;
  c+=cloud*mix(.32,1.,dust)*quiet*.82;
  c+=stars(p,7.,.86,.36*(.5+band),3.)*mix(.6,1.,quiet)+stars(p+31.,19.,.8,.8,9.)*mix(.5,1.,quiet)+stars(p+90.,74.,.72,1.35,21.)*quiet;
  /* созвездие: знак ИТМО с точкой над стойкой, линии между звёздами то видны, то нет */
  if(!narrow()){
    vec2 q=(p-vec2(min(post()+44.,uRes.x/uPx*.5-184.),uHorizon+268.))/vec2(26.,30.);
    if(q.x>-.4&&q.x<6.6&&q.y>-.5&&q.y<1.8){
      float line_=99.,dot_=99.;
      for(int i=0;i<14;i++){
        vec2 a_=SIGN[i].xy,b_=SIGN[i].zw,k=(b_-a_),o=q-a_;float h=clamp(dot(o,k)/dot(k,k),0.,1.);
        line_=min(line_,length((o-k*h)*26.));dot_=min(dot_,min(length(o*vec2(26.,30.)),length((q-b_)*vec2(26.,30.))));
      }
      float on=.35+.65*smoothstep(-.2,.7,sin(uTime*.35));
      c+=vec3(.62,.76,1.)*(smoothstep(1.1,.2,line_)*.3*on+smoothstep(2.1,.3,dot_)*1.1+exp(-dot_/3.4)*.3);
    }
  }
  /* падающая звезда — раз в несколько секунд, каждый раз в новом месте */
  float turn=uTime/7.,id=floor(turn),k=fract(turn)*7.;
  if(k<1.1){
    vec2 from=vec2(mix(-.1,.95,hash(id*3.1))*uRes.x/uPx*.5,mix(uHorizon+230.,uTop,hash(id*5.7))),dir=normalize(vec2(-1.,-.36-.3*hash(id)));
    vec2 d=p-from-dir*k*330.;float along=dot(d,-dir),off=abs(dot(d,vec2(-dir.y,dir.x)));
    c+=vec3(.85,.92,1.)*smoothstep(1.5,.2,off)*step(0.,along)*exp(-along/46.)*smoothstep(0.,.15,k)*smoothstep(1.1,.6,k)*quiet;
  }
  if(uSun.z>0.){
    /* солнце без воздуха: маленький слепящий диск и лучи */
    vec2 d=p-uSun.xy;float r=length(d),ray=atan(d.y,d.x);
    vec3 hot=mix(uLight,vec3(1.),.6)*uSun.z;
    c+=hot*(.9*exp(-r/16.)+.2*exp(-r/70.)+.07*exp(-r/260.));
    c+=hot*exp(-r/90.)*.4*(pow(abs(cos(ray*3.+.4)),40.)+.5*pow(abs(cos(ray*4.+1.1)),60.));
    c=mix(c,vec3(1.3),smoothstep(20.+.8/uPx,20.-.8/uPx,r)*uSun.z);
  }
  return earth(p,c);
}
`;

/** «Космос»: база на Луне. Над ней — Земля и Млечный Путь в цветах сайта, раз в полторы минуты стартует и садится ракета */
export const space: SceneView = {
  horizon: 176,
  layers(seed) {
    const random = seeded(seed);
    return [
      range(random, 196, [
        [15, 640, 0.7],
        [9, 230, 0.8],
        [3, 90, 0.6],
      ]),
      range(random, 162, [
        [4, 900, 0],
        [2, 310, 0.2],
      ]),
      range(random, 118, [
        [16, 760, 0.1],
        [5, 260, 0.2],
      ]),
      range(
        random,
        80,
        [
          [34, 690, 0],
          [6, 290, 0],
        ],
        390,
      ),
    ];
  },
  ground: [0.5, 0.5, 0.53],
  orbit: { sun: [0.9, 1.12], moon: 0.36 },
  gear: { helmet: true, things: ['rock', 'flower', 'badge'], prints: true },
  art: { ...BASE, draw: drawBase },
  backdrop: BACKDROP,
  glsl: /* glsl */ `${STRIP}
float brim(vec2 p){return 0.;}
float hole(vec2 p){return 0.;}

/* Кратеры — овалы в наклонённой к нам земле. x — борт повёрнут вправо или влево, y — дно, z — дальний борт: он смотрит на нас */
vec3 crater(vec2 p,vec2 cell,float share,float seed){
  vec2 g=floor(p/cell);float a=hash2(g+seed),b=hash2(g+seed+31.);
  if(a<share)return vec3(0.);
  float r=mix(.15,.35,b*b);
  vec2 o=(vec2(hash(a*91.),hash(b*57.))-.5)*(1.-r*2.9),q=(fract(p/cell)-.5-o)/r;
  float l=length(q),bowl=smoothstep(1.03,.84,l),lip=smoothstep(.86,1.04,l)*smoothstep(1.5,1.06,l);
  float side=q.x/max(l,.001),up=q.y/max(l,.001);
  return vec3(side*(lip*1.25-bowl*(.25+.75*l)*1.6),bowl,(up*bowl*l-up*lip*.5));
}
/* Реголит: без воздуха тени густые, а свет резкий */
vec3 regolith(vec2 p,float d,float s,vec3 mat,vec3 dent){
  vec3 from=source();
  vec2 n=normalize(vec2(-s*1.7+dent.x*1.5,1.)),l=normalize(vec2(from.x-p.x,(from.y-p.y)*.55+34.));
  float direct=max(dot(n,l),0.)*(1.+.5*dent.z)*(1.-.35*dent.y),face=exp(-d/80.);
  vec3 sunny=mix(uLight,vec3(dot(uLight,vec3(.33))),.45)*from.z,air=mix(vec3(.05,.062,.125),uAir*.34,uDay)+mix(uA,uB,.5)*.022;
  vec3 c=mat*(air*(.7+.3*face)*(1.-.3*dent.y)+sunny*direct*direct*(.3+.85*face));
  return c+sunny*exp(-d/1.8)*(.1+.45*exp(-abs(p.x-from.x)/260.));
}

/* Рисунок базы: n — полоса цвета, за ней огни; size — крупнее рисунка во столько раз */
vec3 build(vec2 q,float size,float hide,vec3 c){
  float lod=max(0.,log2(3./(size*uPx)));
  vec4 t=strip(q,0.,lod);
  if(t.a<=.01)return c;
  vec4 l=strip(q,1.,lod);
  vec3 from=source(),mat=pow(t.rgb,vec3(2.2)),sunny=mix(uLight,vec3(dot(uLight,vec3(.33))),.45)*from.z;
  vec3 wall=mat*(mix(vec3(.075,.09,.17),uAir*.5,uDay)+sunny*(.3+.55*smoothstep(0.,60.,q.y)));
  wall+=mat*WARM*exp(-q.y/16.)*dusk*.35;
  if(l.a>.3){
    float id=floor(l.g*24.+.5),late=step(1.-min(1.,uAwake*1.35),hash(id)),inside=step(.25,l.b)*step(l.b,.75),accent=step(.5,l.b),red=step(.95,l.r)*step(l.g,.02)*(1.-accent);
    vec3 lamp_=mix(mix(vec3(1.,.62,.28),vec3(1.,.86,.62),hash(id+7.)),mix(uA,vec3(1.),.35)*1.7,accent);
    lamp_=mix(lamp_,vec3(1.7,.12,.08)*step(.5,fract(uTime*.5+id*.3)),red);
    /* под стеклом купола видно сад, поэтому свет ложится на него, а не закрашивает */
    lamp_=mix(lamp_,mat*vec3(4.2,3.,1.7)*l.r+vec3(.2,.11,.035)*l.r,inside);
    late=max(late,inside);
    wall=mix(wall,wall*.35+lamp_*(.25+l.r)*.95,smoothstep(.3,.7,l.a)*max(late,max(accent,red))*dusk*smoothstep(.05,.2,l.r));
  }
  return mix(c,wall,t.a*hide);
}

/* Ракета: стоит, взлетает и через минуту садится. Ответ — высота над площадкой и тяга двигателя */
vec2 flight(){
  float t=mod(uTime-6.,96.);
  if(t<48.)return vec2(0.,smoothstep(46.,48.,t)*.8);
  if(t<64.){float k=t-48.;return vec2(k*k*3.2,1.);}
  if(t<78.)return vec2(2000.,0.);
  if(t<92.){float k=92.-t;return vec2(k*k*3.6,smoothstep(0.,.4,k));}
  return vec2(0.);
}
float pad(){return post()-(narrow()?150.:292.);}

vec3 distant(vec2 p,vec3 c,vec3 fog){
  vec3 haze=mix(uA,uB,.6)*.05+vec3(.02,.026,.06)+uAir*uDay*.05,from=source();
  for(int i=0;i<3;i++){
    float f=float(i);
    vec2 s=p+uDrift*(.85-f*.27);s.y+=uRise[i];
    float d=ridge(s.x,i)-s.y;
    if(i==1){
      /* городок и ракета стоят на средней равнине, за ближним валом */
      float x=pad(),y=ridge(x,1)-9.,k=narrow()?.62:1.;
      vec2 fly=flight();
      vec2 b=(s-vec2(x-(narrow()?36.:62.)-${ROCKET}.*k-(narrow()?150.:452.)*k,ridge(x-250.,1)-7.))/k;
      if(!narrow()&&b.x>${ROCKET}.&&b.x<uArtBox.x-66.)c=build(b,k,1.,c);
      vec2 r=(s-vec2(x-40.*k,y+fly.x))/k;
      if(fly.y>0.){
        /* пламя и свет от него */
        vec2 e=r-vec2(40.,8.);float len=(46.+10.*noise(vec2(uTime*17.,1.)))*fly.y,v=clamp(-e.y/len,0.,1.);
        float w=mix(6.5,1.5,v)*(.85+.3*noise(vec2(e.y*.2+uTime*26.,2.)));
        float jet=e.y<2.?smoothstep(w,w*.2,abs(e.x))*smoothstep(1.,.3,v):0.;
        c+=mix(vec3(1.7,1.4,1.),vec3(1.5,.42,.08),v)*jet*1.4+vec3(1.,.5,.18)*fly.y*.5*exp(-length(e+vec2(0.,14.))/26.);
      }
      if(r.x>1.&&r.x<${ROCKET}.-1.)c=build(r,k,1.,c);
    }
    if(i==2){
      /* флаг — на соседнем бугре, справа от фонаря */
      float x=narrow()?-uRes.x/uPx*.5+34.:min(post()+162.,uRes.x/uPx*.5-68.),k=narrow()?.7:1.1;
      vec2 r=(s-vec2(x,ridge(x,2)-5.))/k;
      if(r.x>-3.&&r.x<56.)c=build(r+vec2(uArtBox.x-62.,0.),k,1.,c);
    }
    float on=smoothstep(-.7/uPx,.7/uPx,d);
    if(on<=0.)continue;
    float sl=(ridge(s.x+6.,i)-ridge(s.x-6.,i))/12.,big=fbm(vec2(s.x*.012+f*31.,d*.05+sl*2.)),small=fbm(vec2(s.x*.09,d*.2)+f*7.);
    /* дальние горы — в складках, которые расходятся от вершин вниз */
    float fold=i==0?fbm(vec2(s.x*.034+sl*3.+(noise(vec2(s.x*.05,d*.05))-.5)*1.6,d*.024+3.))+.4*noise(vec2(s.x*.13-d*.05,d*.09))-.68:0.;
    vec3 dent=vec3((small-.5)*.8+fold*3.4,0.,0.);
    if(i>0){
      dent+=crater(vec2(s.x,s.y-ridge(s.x,i)),vec2(120.,20.)*(f*.6+.4),.45,f*11.+uSeed)*smoothstep(3.,8.,d);
      dent+=crater(vec2(s.x+40.,s.y-ridge(s.x,i)+4.),vec2(44.,9.)*(f*.6+.4),.5,f*17.+uSeed)*.8*smoothstep(3.,6.,d);
    }
    vec3 g=regolith(s,d,sl*(i==0?1.5:1.),uGround*(.72+.5*big),dent);
    if(i==1){
      vec2 fly=flight();float x=pad();
      /* площадка: круг света, а при старте — пыль и отсвет пламени */
      float near_=exp(-abs(s.x-x)/70.)*exp(-d/26.);
      g+=uGround*WARM*near_*dusk*.5;
      g+=uGround*vec3(1.,.55,.2)*fly.y*2.4*exp(-length(vec2(s.x-x,(d+fly.x)*1.4))/60.);
    }
    c=mix(c,mix(g,haze,mix(vec3(.5,.26,.08),vec3(.42,.2,.05),uDay)[i]),on);
    if(i==1){
      vec2 fly=flight();float x=pad(),low=fly.y*exp(-fly.x/90.);
      if(low>.02){
        vec2 e=vec2(abs(s.x-x),s.y-ridge(x,1)+4.);
        float puff=fbm(vec2(e.x*.03-uTime*1.6,e.y*.05+uTime*.3))*smoothstep(150.,20.,e.x)*exp(-max(e.y,0.)/(10.+e.x*.12))*smoothstep(-26.,-6.,e.y);
        c=mix(c,mix(vec3(.5,.47,.5)*(uAir*.5+uLight*.35),vec3(1.,.62,.32),exp(-e.x/36.)*.8),clamp(puff*low*2.4,0.,.92));
      }
    }
  }
  return c;
}

vec3 soil(vec2 p,float d,float sl,float drifts,float fine){
  vec2 q=vec2(p.x,p.y-ridge(p.x,3));
  float in_=smoothstep(5.,14.,d);
  vec3 dent=crater(q+vec2(0.,8.),vec2(230.,62.),.35,uSeed+2.)*in_;
  dent+=crater(q*vec2(1.,1.)+vec2(70.,20.),vec2(96.,27.),.42,uSeed+5.)*.9*in_*(1.-dent.y*.6);
  dent+=crater(q+vec2(20.,3.),vec2(37.,11.),.5,uSeed+8.)*.75*in_;
  dent.x+=(fine-.5)*.7+(noise(p*.45)-.5)*.34;
  /* камешки */
  vec2 g=floor(p/vec2(17.,9.));float s=hash2(g+5.);
  if(s>.8){
    vec2 o=(fract(p/vec2(17.,9.))-.5-(vec2(hash(s*71.),hash(s*37.))-.5)*.6)*vec2(17.,9.);
    float r=.7+1.7*hash(s*19.),l=length(o*vec2(1.,1.3));
    dent.x+=o.x/r*1.1*smoothstep(r+.5,r-.5,l);
    dent.y+=.9*smoothstep(1.4,.2,length((o+vec2(sign(source().x-p.x)*r*1.3,r*.4))*vec2(.8,1.7))/r)*step(r,l);
  }
  vec3 mat=uGround*(.72+.5*drifts)*mix(vec3(1.),vec3(1.04,1.,.94),fine);
  vec3 c=regolith(p,d,sl,mat,dent)+mat*pool(p)*(.8+.5*fine)*(1.+dent.x*.5)*(1.-.4*dent.y);
  /* стеклянная крошка блестит */
  float k=hash2(floor(p*1.1)+3.);
  return c+step(.9982,k)*(.5+.5*sin(uTime*1.6+k*4e3))*(uLight*.5*source().z+pool(p))*exp(-d/80.);
}`,
};
