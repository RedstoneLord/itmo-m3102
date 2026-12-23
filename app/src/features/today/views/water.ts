/**
 * Вода для видов с Невой и заливом. deep — сколько px ниже берега или горизонта, k — то же долей 0–1: к нам волны крупнее,
 * отражение темнее. Порядок: ripple → mirror → своё поверх (город, пена) → shine.
 */
export const WATER = /* glsl */ `
float ripple(vec2 p,float deep){
  vec2 q=vec2(p.x/(1.+deep*.03),34.*log(1.+deep*.06));
  float r1=noise(vec2(q.x*.055+uTime*.1,q.y*.9-uTime*.42)),r2=noise(vec2(q.x*.17-uTime*.16,q.y*2.1-uTime*.8)),r3=noise(vec2(q.x*.5+uTime*.3,q.y*3.9-uTime*1.1));
  return (r1-.5)*1.2+(r2-.5)*.8+(r3-.5)*.35;
}
/* Небо в воде — перевёрнутое и вытянутое волной */
vec3 mirror(vec2 p,float deep,float k,float wave){
  vec3 up=sky(vec2(p.x+wave*(4.+deep*.12),uHorizon+4.+deep*1.5+wave*(3.+deep*.7)),uHorizon);
  vec3 body=mix(uSkyMid*vec3(.34,.42,.5),uAir*vec3(.1,.16,.2),.5);
  return mix(up*mix(.92,.8,uDay),body,mix(.12,.5,k)+wave*.3*k);
}
/* Дорожка от солнца или луны и гребни, которые ловят свет неба */
vec3 shine(vec2 p,float deep,float k,float wave){
  float day=step(.02,uSun.z),x=mix(uMoon.x,uSun.x,day),power=mix(uMoon.z*.42,uSun.z,day);
  float path=exp(-pow(abs(p.x-x+wave*8.)/(9.+deep*.46),1.7));
  vec3 c=mix(vec3(.62,.72,1.),uLight,day)*power*path*(.16+1.5*smoothstep(.12,.5,wave))*mix(.75,.5,k);
  return c+mix(uSkyLow,uLight,.3)*smoothstep(.36,.62,wave)*.2*(.3+k);
}
/* Льдины: x — расстояние до щели, y — своё у каждой */
vec2 floes(vec2 p){
  vec2 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 n=vec2(float(x),float(y));float h=hash2(i+n+.5);
    float r=length(n+vec2(h,fract(h*57.3))*.8+.1-f);
    if(r<a){b=a;a=r;id=h;}else b=min(b,r);
  }
  return vec2(b-a,id);
}
/* Лёд идёт по воде; full — насколько плотно, 0–1 */
vec3 frozen(vec3 water,vec2 p,float deep,float k,float full){
  vec2 g=vec2((p.x+uTime*2.4*(1.-full))/(20.+deep*.62),9.*log(1.+deep*.045)+uSeed);
  g+=.22*(vec2(noise(g*3.),noise(g*3.+9.))-.5);
  vec2 floe=floes(g);
  float here=smoothstep(.34,.6,noise(g*.3+3.)*.9+floe.y*.62-.26+full*.6),edge=mix(.24,.09-.05*full,here);
  /* сплошной лёд: щели местами замело */
  float swept=full*smoothstep(.36,.58,noise(g*.42+11.)),ice=max(smoothstep(edge,edge+.05,floe.x)*step(.3,here),swept*.94),snow=max(smoothstep(edge+.02,edge+.22,floe.x),swept);
  vec3 white=uGround*(uAir*(.5+.3*snow+.16*noise(g*9.))+uLight*max(uSun.z,uMoon.z*.35)*(.16+.3*snow));
  return mix(water,white,ice*mix(.55,.93,k)*smoothstep(3.,12.,deep));
}
/* Чайки: днём кружат над водой */
vec3 gulls(vec2 p,vec3 c,vec2 home){
  if(uDay<.05)return c;
  for(float i=0.;i<4.;i++){
    float t=uTime*(.09+.02*i)+i*2.1+uSeed;
    vec2 q=p-home-vec2(sin(t)*(70.+34.*i),cos(t*1.3)*13.+i*15.);
    float s=5.2+1.3*hash(i+3.),x=abs(q.x)/s;
    if(x>1.)continue;
    float flap=.42+.5*sin(uTime*(3.4+i*.4)+i*2.)*step(.2,sin(uTime*.31+i));
    float wing=(flap*x-.75*flap*x*x)*s*.9,d=abs(q.y-wing)-(.95*(1.-x)+.18);
    c=mix(c,mix(vec3(.16,.19,.28),vec3(.95),.35+.3*hash(i)),smoothstep(.7/uPx,-.7/uPx,d)*uDay*.9);
  }
  return c;
}
`;
