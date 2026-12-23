import { landscape } from '../../../lib/landscape';
import type { SceneView } from './view';

/** «Холмы»: долина с ельником, за ней — город и Нева */
export const hills: SceneView = {
  horizon: 228,
  layers: landscape,
  // Город виден в низине за дальней грядой
  city: { zoom: 1.16, base: (far) => Math.min(...far) + 21 },
  glsl: /* glsl */ `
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

float brim(vec2 p){
  if(uBare<=0.)return 0.;
  float g=p.x*.42;return (noise(vec2(g,3.))*.6+abs(fract(g*1.7)-.5))*4.2*noise(vec2(p.x*.03,8.));
}
float hole(vec2 p){return 0.;}
vec3 distant(vec2 p,vec3 c,vec3 fog){
  /* город и Нева */
  vec2 w=(p+uDrift*.95+vec2(0.,uRise.x)-uCityBox.xy)/uCityZoom;
  float shore=smoothstep(-70.,-6.,w.x)*smoothstep(1006.,926.,w.x),span=step(313.,w.x)*step(w.x,349.);
  if(w.y<0.&&w.y>-60.&&shore>0.){
    /* вода: небо в ней темнее, огни тянутся дорожками вниз и дрожат */
    float deep=-w.y;
    vec3 water=mix(uSkyLow,uSkyMid,.45)*mix(.66,.5,uNight)+uLight*uSun.z*.5*exp(-abs(p.x-uSun.x)/46.)*smoothstep(.35,.75,noise(vec2(p.x*.22,deep*1.5-uTime*.8)));
    float wob=(noise(vec2(p.x*.16+uTime*.35,deep*.9-uTime*.5))-.5)*(1.5+deep*.3);
    vec3 streak=vec3(0.);
    for(int k=0;k<6;k++){
      vec2 at=vec2(w.x+wob*(1.+float(k)*.3),deep*(1.+float(k)*.62)+float(k)*2.2);
      vec4 t=town(at,fog);
      streak+=(t.rgb-water)*t.a/6.;
    }
    water+=streak*(1.-.5*smoothstep(4.,40.,deep));
    water*=.86+.28*noise(vec2(p.x*.05,deep*1.6-uTime*.4));
    /* гранит набережной */
    water=mix(water,uAir*.4+WARM*.12*dusk,smoothstep(1.5,.9,deep)*(1.-span));
    c=mix(c,water,shore);
  }
  if(w.y>=0.)c=skyline(w,c,fog,shore,span);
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
  return c;
}
vec3 soil(vec2 near,float d,float sl,float drifts,float fine){
  float dn=mix(drifts,fine,.3);
  vec3 mat=uGround;
  if(uBare>0.)mat*=.72+.6*noise(vec2(near.x*.9,d*.22))*exp(-d/26.)+.25*drifts;
  vec3 g=slope(near,d,sl,mat,dn)+mat*pool(near)*(.62+.8*dn)*(.7+.5*exp(-d/30.));
  if(uSnow>0.){float s=hash2(floor(near*1.15)+3.);
    g+=step(.9972,s)*(.5+.5*sin(uTime*2.+s*4e3))*(uLight*.55+pool(near)*1.6)*exp(-d/70.);}
  /* днём к странице светлеет: лист под холмом белый */
  return mix(g,mix(uSkyLow,uPage,.6),uDay*(1.-uSnow)*smoothstep(8.,86.,d)*.62);
}`,
};
