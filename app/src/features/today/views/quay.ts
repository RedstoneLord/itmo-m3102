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

/** «Набережная»: гранит под ногами, вся ширина Невы с разводным мостом и город на том берегу — с отражением */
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
  arch(seed) {
    const { middle, flat } = bridge(seed);
    return { at: middle, step: SPAN, half: 118, top: flat + RISE - 23 };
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

/*
 * Разводной мост: пролёт — над горбатым мостиком. Разводят его сразу, как открыли страницу, дальше — раз в две с половиной минуты; с 01:10
 * до 04:55 в навигацию он стоит разведённым, как в жизни. В пролёт заходит парусник с алыми парусами, разворачивается и уходит.
 */
const float GAP=86.,DECK=30.,PIER=36.,LEAF=84.;
float turnOf(){return mod(uTime-40.,150.);}
float opened(){float t=turnOf();return max(uUp,smoothstep(1.,11.,t)*(1.-smoothstep(98.,109.,t)));}
/* Ферма: y от верхнего пояса, x вдоль, deep — высота; между поясами раскосы */
float truss(vec2 q,float deep,float s){
  float belt=max(-smoothstep(-s,s,q.y)+1.,0.)*smoothstep(-2.6-s,-2.6+s,q.y);
  float low=smoothstep(1.5+s,1.5-s,abs(q.y+deep-1.5));
  float in_=step(q.y,-1.)*step(-deep,q.y);
  float cell=9.,x=fract(q.x/cell),k=clamp(-q.y/max(deep,1.),0.,1.);
  float brace=smoothstep(.75+s,.75-s,min(abs(x-k*.5),abs(1.-x-k*.5))*cell)+smoothstep(.55+s,.55-s,min(x,1.-x)*cell);
  return clamp(belt+max(low,brace)*in_,0.,1.);
}
/* rgb — цвет, a — сколько закрывает; q — от середины пролёта, 0 — полотно */
vec4 drawbridge(vec2 q,vec3 fog){
  float s=.8/uPx,x=abs(q.x),up=opened(),a=0.;
  if(q.y>112.||q.y<-PIER-1.)return vec4(0.);
  vec3 iron=vec3(.19,.25,.31)*(uAir*1.05+uLight*uSun.z*.4),rock=vec3(.66,.58,.52)*(uAir*.95+uLight*uSun.z*.5),c=iron,glow=vec3(0.);
  /* неподвижные пролёты: снизу арка, быки через каждые 146 */
  float along=x-GAP-10.,near=mod(along,146.)-73.,u=near/66.;
  if(along>0.){
    float t=truss(vec2(along,q.y),5.+14.*u*u,s);
    a=t;glow+=WARM*.5*t*exp(q.y/9.)*step(q.y,0.);
    float body=smoothstep(s,-s,max(abs(abs(near)-73.)-6.-smoothstep(-24.,-34.,q.y)*3.,max(q.y+4.,-q.y-PIER)));
    c=mix(c,rock*(.7+.3*step(near*sign(q.x),0.)),body);glow+=WARM*.55*body*exp((-q.y-PIER)/16.);a=max(a,body);
  }
  /* главные быки с будками */
  float bx=x-GAP-6.,flare=smoothstep(-20.,-PIER,q.y)*5.;
  float pier=smoothstep(s,-s,max(abs(bx)-12.-flare,max(q.y-1.,-q.y-PIER)));
  float booth=smoothstep(s,-s,max(abs(bx-1.)-6.,max(q.y-15.,-q.y))),roof=smoothstep(s,-s,max(abs(bx-1.)-7.6+max(q.y-15.,0.)*1.4,abs(q.y-17.)-2.2));
  vec3 pale=rock*(.74+.3*step(bx*sign(q.x),0.));
  pale*=1.-.22*smoothstep(.8,.2,abs(fract((q.y+PIER)/7.5)-.5)*2.*3.75)*pier*step(q.y,0.);
  c=mix(c,pale,max(pier,booth));glow+=WARM*(.75*pier*exp((-q.y-PIER)/18.)+.3*booth);a=max(a,max(pier,booth));
  float pane=smoothstep(s,-s,max(abs(bx-1.)-2.2,abs(q.y-8.)-3.));c=mix(c,vec3(.12,.16,.22),pane);glow+=vec3(1.5,.95,.45)*pane;
  c=mix(c,iron*.7,roof);a=max(a,roof);
  /* крылья: у быка ферма выше, к середине сходит на нет */
  float turn=up*1.13;vec2 r=vec2(GAP-x,q.y),l=vec2(cos(turn)*r.x+sin(turn)*r.y,-sin(turn)*r.x+cos(turn)*r.y);
  if(l.x>-2.&&l.x<LEAF+2.&&l.y<18.&&l.y>-20.){
    float t=truss(l,3.2+13.*pow(1.-clamp(l.x/LEAF,0.,1.),1.4),s)*smoothstep(LEAF+s,LEAF-s,l.x)*smoothstep(-s,s,l.x);
    c=mix(c,iron*(.85+.35*step(-2.7,l.y)),t);
    glow+=mix(uA,vec3(1.,.8,.6),.35)*t*(.35+.75*up);a=max(a,t);
  }
  /* перила и фонари — и на пролётах, и на крыльях */
  vec2 top=x>GAP?vec2(x-GAP,q.y):l;float on_=x>GAP?step(24.,along):step(3.,l.x)*step(l.x,LEAF-2.);
  float rail=smoothstep(.45+s,.45-s,abs(top.y-3.6))*.8+smoothstep(.4+s,.4-s,abs(fract(top.x/4.)-.5)*4.)*step(0.,top.y)*step(top.y,3.6)*.45;
  float fx=(fract(top.x/28.)-.5)*28.,post=smoothstep(.55+s,.55-s,abs(fx))*step(0.,top.y)*step(top.y,14.);
  float bulb=length(vec2(fx,top.y-15.));
  float thin=max(rail,max(post,smoothstep(1.7,1.7-s*2.,bulb)))*on_;
  c=mix(c,mix(iron*.8,vec3(.95,.93,.86),smoothstep(1.7,1.2,bulb)),thin);a=max(a,thin);
  vec3 halo=vec3(1.,.72,.38)*(1.6*smoothstep(1.7,.6,bulb)+.34*exp(-bulb/4.))*on_*dusk;
  c=mix(c,fog,.05)+glow*dusk*.62;
  /* свет фонаря ложится и на воздух вокруг: цвет без закрытия */
  return vec4(c*a+halo,a);
}
/* Машины: пока мост сведён */
vec3 traffic(vec2 q,vec3 c){
  float still=1.-smoothstep(0.,.03,opened());
  if(still<.01||q.y<0.||q.y>7.)return c;
  for(float i=0.;i<2.;i++){
    float go=i<1.?1.:-1.,x=q.x*go-uTime*(15.+i*4.)-i*37.,id=floor(x/92.),w=hash(id+i*50.)>.72?11.:5.4,h=w>8.?6.4:4.;
    if(hash(id*3.+i)<.35)continue;
    vec2 d=vec2(fract(x/92.)*92.-46.,q.y);
    float body=step(abs(d.x),w)*step(d.y,h-max(abs(d.x)-w*.62,0.)*.7)*step(.8,d.y);
    vec3 paint_=mix(vec3(.75,.2,.16),vec3(.86,.87,.9),step(.4,hash(id*7.)))*(uAir+uLight*uSun.z*.5);
    c=mix(c,mix(paint_,vec3(.14,.18,.26)+vec3(.9,.6,.3)*dusk*.8,step(h*.45,d.y)*step(abs(d.x),w*.8)*step(d.y,h*.82)),body*still*.92);
    c+=(vec3(1.,.85,.6)*exp(-length(d-vec2(w+1.,1.8))/2.6)+vec3(1.,.08,.05)*exp(-length(d-vec2(-w-.6,1.8))/1.7))*dusk*still;
  }
  return c;
}
/* Парусник носом к нам: корпус, мачта, четыре яруса алых парусов */
vec4 brig(vec2 q,float turn){
  if(abs(q.x)>24.||q.y<0.||q.y>72.)return vec4(0.);
  float s=.9/uPx;q.x/=turn;
  float hull=smoothstep(s,-s,max(abs(q.x)-(4.6+q.y*.42),q.y-10.5)),mast=smoothstep(.5+s,.5-s,abs(q.x))*step(q.y,68.);
  vec4 o=vec4(mix(vec3(.2,.13,.1),vec3(.5,.34,.2),smoothstep(8.4,8.8,q.y))*(uAir+uLight*uSun.z*.5),hull);
  o=mix(o,vec4(vec3(.16,.11,.09)*(uAir*1.4+.2*dusk),1.),mast*(1.-hull));
  for(float i=0.;i<4.;i++){
    float low=14.+i*13.6-i*i*.5,tall=12.2-i*.9,k=(q.y-low)/tall,wide=20.-i*3.6-k*2.2,x=q.x/wide;
    float sag=.2*(1.-x*x);
    float sail=smoothstep(s,-s,max(abs(q.x)-wide,max((sag-k)*tall,(k-1.)*tall)));
    float round_=sqrt(max(0.,1.-x*x*.8)),fold=.93+.07*sin(x*13.+i);
    vec3 red=vec3(.93,.05,.075)*(uAir*(.55+.75*round_)+uLight*uSun.z*(.3+.7*round_))*fold*(.84+.22*k);
    red+=vec3(1.5,.13,.1)*dusk*(.34+.66*round_)*(1.05-.5*k)*fold;
    o=mix(o,vec4(red,1.),sail);
    float yard=smoothstep(.6+s,.6-s,abs(k-1.03)*tall)*step(abs(q.x),wide+1.6);
    o=mix(o,vec4(vec3(.2,.14,.1)*(uAir*1.2+.25*dusk),1.),yard);
  }
  o.rgb+=vec3(1.,.7,.35)*dusk*1.5*smoothstep(1.5,.4,length(q-vec2(0.,12.4)));
  return o;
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
  float ship=mod(uTime*5.+uSeed*300.,2600.)-1300.,deck=y0-94.;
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
  /* парусник идёт к пролёту, за мостом разворачивается и уходит: спереди и сзади паруса одинаковы */
  float t=turnOf(),there=smoothstep(8.,50.,t)-smoothstep(58.,100.,t),down=mix(5.,86.,there);
  if(uUp>.5){there=.62+.1*sin(uTime*.05);down=mix(5.,86.,there);}
  float big=.32+down*.0185,face=mix(1.,.3,smoothstep(50.,53.5,t)*(1.-smoothstep(54.5,58.,t))*(1.-uUp));
  float sails=max(step(8.,t)*step(t,100.),uUp);
  vec2 mid=p+uDrift*vec2(.52,.4)+vec2(0.,uRise.y*.6)-vec2(uSpot.x,y0),s_=(mid+vec2(0.,down))/big;s_.y-=sin(uTime*.8)*.3;
  vec2 b_=mid+vec2(0.,DECK);
  float foot=b_.y+PIER,wob=(noise(vec2(p.x*.11,foot*.35-uTime*1.1))-.5)*7.;
  bool passed=down>DECK+PIER;
  for(int pass=0;pass<2;pass++){
    if((pass==0)!=passed){
      /* парусник и его отражение */
      if(sails>0.&&abs(s_.x)<26.){
        if(s_.y<0.){vec4 m=brig(vec2(s_.x+wob*.35,-s_.y*1.1),face);c=mix(c,mix(m.rgb,c,.3),m.a*.62*exp(s_.y/34.)*smoothstep(3.,8.,down));}
        vec4 o=brig(s_,face);c=mix(c,mix(o.rgb,fog,.42*exp(-down/20.)),o.a*smoothstep(0.,.06,there));
        c+=vec3(.9,.95,1.)*(uAir+uLight*.2)*.5*exp(-abs(s_.y+.6)*1.7)*smoothstep(11.,5.,abs(s_.x))*(noise(vec2(p.x*.4,uTime*2.))*.7+.3)*there;
      }
    }else if(foot>=0.){
      vec4 o=drawbridge(b_,fog);c=c*(1.-o.a)+o.rgb;c=traffic(b_,c);
    }else if(foot>-62.){
      vec4 o=drawbridge(vec2(b_.x+wob,-2.*PIER-b_.y+wob*.3),fog);
      float keep=.6*exp(foot/30.);c=c*(1.-o.a*keep)+o.rgb*keep*.8;
    }
  }
  if(uSnow<.5)c=gulls(p,c,vec2(uCityBox.x+300.*uCityZoom,y0+58.));
  vec2 q=(p+uDrift*.4-vec2(ship,deck))/2.;q.y-=sin(uTime*.9)*.35;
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
