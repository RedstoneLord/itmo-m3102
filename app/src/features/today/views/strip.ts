/** GLSL: полоса своего рисунка вида (art в view.ts). q — место в ней от левого нижнего угла, n — которая снизу */
export const STRIP = /* glsl */ `
/* lod — явно: сама видеокарта на краю полосы берёт слишком мелкую копию, и в небе тянется линия */
vec4 strip(vec2 q,float n,float lod){
  if(q.y<.6||q.y>uArtBox.y-5.)return vec4(0.);
  vec4 t=textureLod(uArt,vec2(q.x/uArtBox.x,1.-(q.y+n*uArtBox.y)/(uArtBox.y*uArtBox.z)),lod);
  return vec4(t.rgb/max(t.a,.004),t.a);
}
`;
