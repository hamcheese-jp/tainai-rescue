'use strict';
// ───────── シェーダー（光・組織・物・人・粒・液体・カメラの仕上げ） ─────────
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler3D; precision highp sampler2DShadow;
`;

// 組織の動き（呼吸・脈・ぜん動・ふくらみ・あご）。壁と、壁に生えている毛で同じ式を使う
const DEFORM = `
uniform float uT; uniform vec4 uBre;            // 呼吸の幅・脈の幅・けいれん・脈の位相
uniform vec4 uWv[4], uWp[4];                     // 波：向き(または中心),位置 / 幅,深さ,形(0面 1球),-
uniform vec4 uDC[4], uDV[4];                     // 局所のふくらみ：中心,半径 / 動かす量
uniform vec4 uJaw;                               // 角度・軸のy・軸のz・使うか
uniform highp sampler3D uNz; uniform vec4 uPt[2], uPn[2]; // つなぎ目：まん中,太さ / 向き,強さ
vec3 deform(vec3 p, inout vec3 n){
  vec3 q = p;
  if(uJaw.w > .5){ float w = smoothstep(3., -4., p.y); float a = uJaw.x*w, c = cos(a), s = sin(a); vec2 r = vec2(p.y-uJaw.y, p.z-uJaw.z); q.y = uJaw.y + r.x*c - r.y*s; q.z = uJaw.z + r.x*s + r.y*c; }
  float nz = textureLod(uNz, p*.021, 0.).w;
  float a = uBre.x*(.6+nz) + uBre.y*uBre.w*(.5+nz*1.6);
  if(uBre.z > .001) a += uBre.z*textureLod(uNz, p*.03+vec3(0., uT*.35, uT*.21), 0.).w*2.;
  for(int i=0;i<4;i++){ if(uWp[i].y == 0.) continue; float s = uWp[i].z < .5 ? dot(p, uWv[i].xyz) - uWv[i].w : length(p-uWv[i].xyz) - uWv[i].w; s /= uWp[i].x; a += uWp[i].y*exp(-s*s); }
  float cm = 1.; for(int i=0;i<2;i++) if(uPn[i].w > 0.) cm *= mix(1., smoothstep(uPt[i].w+.4, uPt[i].w+7., distance(p,uPt[i].xyz)), uPn[i].w);
  q += n*a*cm;
  for(int i=0;i<4;i++){ if(uDC[i].w <= 0.) continue; vec3 d = p-uDC[i].xyz; q += uDV[i].xyz*exp(-dot(d,d)/(uDC[i].w*uDC[i].w))*cm; }
  return q;
}`;

const LIGHT = `
uniform vec3 uCam; uniform vec3 uLp, uLd, uLcol; uniform vec4 uLs;   // 頭のライト：場所・向き・色 / 外側cos,内側cos,強さ,距離²
uniform vec3 uCl0; uniform vec4 uCs;                                  // カメラのライト：場所 / 強さ,距離²,-,-
uniform vec3 uCcol;
uniform vec3 uPo, uPa, uPcol; uniform float uPl;                      // 体の外からの光：入口・奥への向き・色・とどく深さ
uniform vec3 uAmb; uniform vec4 uFog, uFc, uFp; uniform vec4 uLiq; uniform vec3 uLiqC, uLqU; // かすみ(色,濃さ)・液面(高さ,濃さ,-,あるか)
uniform mat4 uSm; uniform highp sampler2DShadow uSh; uniform float uShOn;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056,.00583715)))); }
float shadow(vec3 P, vec3 N, float d){
  if(uShOn < .5) return 1.;
  vec4 c = uSm*vec4(P + N*(.035+d*.006), 1.); if(c.w <= 0.) return 1.; vec3 s = c.xyz/c.w*.5+.5;
  if(s.x<.004||s.y<.004||s.x>.996||s.y>.996||s.z>1.) return 1.;
  s.z -= .00035; float a = ign(gl_FragCoord.xy)*6.283, r = .0011+.0016*clamp(d*.05,0.,1.), o = 0.;
  vec2 e = vec2(cos(a),sin(a))*r, f = vec2(-e.y,e.x);
  o += texture(uSh, s+vec3(e,0.)); o += texture(uSh, s-vec3(e*.55,0.)); o += texture(uSh, s+vec3(f*.8,0.)); o += texture(uSh, s-vec3(f,0.));
  return o*.25;
}
float gJ = 0.; vec3 gA = vec3(0.); // つなぎ目の そばで、となりの 場所と 明るさを そろえる
float ggx(vec3 N, vec3 H, float r){ float a = r*r, a2 = a*a, d = max(dot(N,H),0.); d = d*d*(a2-1.)+1.; return a2/(3.1416*d*d+1e-6); }
float spec1(vec3 N, vec3 V, vec3 L, float r, float f0){
  vec3 H = normalize(V+L); float nl = max(dot(N,L),0.), nv = max(dot(N,V),.04), k = (r+1.)*(r+1.)*.125, F = f0+(1.-f0)*pow(1.-max(dot(V,H),0.),5.);
  return min(ggx(N,H,r)*F*nl/((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.+1e-4), 40.);
}
// ss：赤くにじむ強さ、co：ぬれた膜のつや
vec3 lit(vec3 P, vec3 G, vec3 N, vec3 C, vec3 alb, float r, float f0, vec3 ss, float ao, float co, float cr){
  vec3 V = normalize(uCam-P), o = vec3(0.);
  { vec3 L = uLp-P; float d = length(L); L /= max(d,.001); float sp = smoothstep(uLs.x,uLs.y,dot(-L,uLd)); float at = uLs.z/(1.+d*d/uLs.w)*(sp*.97+.03)*mix(.34,1.,smoothstep(.8,11.,d));
    if(at > .002){ float sh = sp > .004 ? shadow(P,G,d) : 1., nl = dot(N,L); vec3 df = max(vec3(0.),(nl+ss)/(1.+ss)); vec3 s3 = mix(vec3(sh), vec3(1.), ss*.22*vec3(1.,.5,.4));
      o += uLcol*at*(alb*df*s3*mix(.55,1.,ao) + (spec1(N,V,L,r,f0) + co*spec1(C,V,L,cr,.03))*sh); } }
  { vec3 L = uCl0-P; float d = length(L); L /= max(d,.001); float at = uCs.x/(1.+d*d/uCs.y), nl = dot(N,L); vec3 df = max(vec3(0.),(nl+ss)/(1.+ss));
    o += uCcol*at*(alb*df*mix(.35,1.,ao) + (spec1(N,V,L,r,f0) + co*spec1(C,V,L,cr,.03))*mix(.4,1.,ao)); }
  if(uPl > 0.){ float s = dot(P-uPo,uPa), k = (s > 0. ? exp(-s/uPl) : 1.)*(1.-gJ); vec3 L = normalize(mix(-uPa+vec3(.25,.55,.1), uPo-uPa*3.-P, smoothstep(-2.,3.,s))); float nl = dot(N,L);
    vec3 df = max(vec3(0.),(nl*.75+.25+ss)/(1.+ss)); o += uPcol*k*(alb*df*ao + (spec1(N,V,L,max(r,.3),f0) + co*.5*spec1(C,V,L,max(cr,.28),.03))*ao);
    o += uPcol*alb*vec3(.85,.16,.07)*exp(-max(s,0.)/(uPl*1.9))*(1.-gJ)*.35*step(0.,s)*ss.x*2.; }
  o += mix(uAmb,gA,gJ)*alb*ao*ao;
  return o;
}
vec3 fogged(vec3 c, vec3 P){
  vec3 rd = P-uCam; float t = length(rd); rd /= max(t,.001);
  if(uLiq.w > .5){ float y0 = dot(uCam,uLqU)-uLiq.x, y1 = dot(P,uLqU)-uLiq.x, m = 0.; if(y0<0.&&y1<0.) m = t; else if(y0<0.||y1<0.){ float k = abs(min(y0,y1))/max(abs(y0-y1),.001); m = t*k; }
    vec3 ab = exp(-m*uLiq.y*(1.15-uLiqC)); vec3 lk = uLiqC*(uAmb*2.+uCcol*uCs.x*.16/(1.+m*.12)); c = c*ab + lk*(1.-exp(-m*uLiq.y*.75)); }
  vec4 fg = uFog; if(uFc.w >= 0.){ float a = max(dot(uFp.xyz,uCam)+uFp.w,0.), b2 = max(-dot(uFp.xyz,P)-uFp.w,0.); fg = mix(uFc, uFog, b2/(a+b2+.001)); } // かすみは、光が 通った 場所ごとの 濃さで
  float d = fg.w; if(d > 0.){
    float f = exp(-t*d); vec3 q = uCam-uLp; float b = dot(q,rd), cc = sqrt(max(dot(q,q)-b*b,.02)); float I = (atan((t+b)/cc)-atan(b/cc))/cc;
    vec3 s = fg.xyz*(uLcol*uLs.z*d*.55*min(I,2.5) + uCcol*uCs.x*(1.-f)*.12 + uPcol*(uPl>0.?exp(-max(dot(uCam-uPo,uPa),0.)/uPl)*.05*(1.-f):0.));
    c = c*f + s; }
  return c;
}`;

const SH = {};

// ── 壁（粘膜・皮ふ） ──
SH.worldV = HEAD + `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aM; uniform mat4 uVP; out vec3 vP, vW, vN; out vec4 vM;` + DEFORM + `
void main(){ vec3 n = aN; vP = aP; vN = aN; vM = aM; vW = deform(aP, n); gl_Position = uVP*vec4(vW,1.); }`;

SH.worldF = HEAD + `in vec3 vP, vW, vN; in vec4 vM; out vec4 o; uniform highp sampler3D uNz, uCe; uniform sampler2D uVt; uniform float uT; uniform vec4 uBre;
uniform int uKind; uniform vec3 uCz; uniform vec4 uX; uniform vec3 uA0, uA1, uA2, uSkin; uniform vec4 uB, uF, uVs, uWet; uniform vec4 uW[12]; uniform float uAng; uniform float uDry; uniform vec3 uUp; uniform vec4 uMuc; uniform float uMuT; uniform vec4 uDrum[2]; uniform float uFin; uniform vec4 uPt[2], uPn[2]; uniform vec3 uPc[2], uPe[2];
` + LIGHT + `
#ifdef PHOTO
// 写真の絵を 二方向から はる（biplanar）。sg は 凹凸の かたむき
uniform sampler2D uPhC, uPhN; uniform vec4 uPh; uniform vec3 uPhM;
// 細かさ（lod）は 先に 1回だけ 計算する：点ごとに 傾きを わたす読みかた（textureGrad）は、スマホや ノートPCでは 遅い
void photo(vec3 p, float lod, vec3 n, vec2 of, bool nr, out vec3 col, out vec4 sg){
  n = abs(n); ivec3 ma = (n.x>n.y&&n.x>n.z) ? ivec3(0,1,2) : (n.y>n.z) ? ivec3(1,2,0) : ivec3(2,0,1), mi = (n.x<n.y&&n.x<n.z) ? ivec3(0,1,2) : (n.y<n.z) ? ivec3(1,2,0) : ivec3(2,0,1), me = clamp(ivec3(3)-mi-ma, 0, 2);
  vec2 w = clamp((vec2(n[ma.x],n[me.x])-.5773)/.4227, 0., 1.); w = w*w*w; w.x += 1e-5; w /= w.x+w.y;
  vec2 u1 = vec2(p[ma.y],p[ma.z])+of+float(ma.x)*.37, u2 = vec2(p[me.y],p[me.z])+of+float(me.x)*.37; // ずらす量は 軸で 決める（順番で 決めると 境目に 線が 出る）
  if(w.y < .02) w = vec2(1.,0.); // 見えない分は 読まない（軽くする）
  bool b2 = w.y > 0.; col = textureLod(uPhC,u1,lod).rgb*w.x; if(b2) col += textureLod(uPhC,u2,lod).rgb*w.y; sg = vec4(0.,0.,0.,.5);
  if(nr){ vec3 g1 = textureLod(uPhN,u1,lod).rgb, g = vec3(0.); vec2 q1 = (g1.xy-.5)*w.x; g[ma.y] = q1.x; g[ma.z] = q1.y; float h = g1.z*w.x; if(b2){ vec3 g2 = textureLod(uPhN,u2,lod).rgb; vec2 q2 = (g2.xy-.5)*w.y; g[me.y] += q2.x; g[me.z] += q2.y; h += g2.z*w.y; } sg = vec4(g, h); } }
// 近くで見たときの 細かい きめ（同じ絵を 小さく くり返す）
vec4 grain(vec3 p, float lod, vec3 n){ n = abs(n); ivec3 ma = (n.x>n.y&&n.x>n.z) ? ivec3(0,1,2) : (n.y>n.z) ? ivec3(1,2,0) : ivec3(2,0,1); vec3 q = textureLod(uPhN, vec2(p[ma.y],p[ma.z]), lod).rgb-.5; vec3 g = vec3(0.); g[ma.y] = q.x; g[ma.z] = q.y; return vec4(g, q.z); }
#endif
vec3 tri(vec3 p, vec3 w){ return texture(uVt,p.yz).rgb*w.x + texture(uVt,p.zx).rgb*w.y + texture(uVt,p.xy).rgb*w.z; }
void main(){
  vec3 p = vP, N = normalize(vN), G = N; float ds = length(uCam-vW), ao = vM.w; float near = 1./(1.+ds*ds*.0035), fine = 1./(1.+ds*ds*.03);
#ifdef PHOTO
  vec4 a = texture(uNz, p*uF.x), b = a.yzxw, c = vec4(0.), k = vec4(0.,0.,0.,.64); vec3 pp = p*uPh.x, pdx = dFdx(pp), pdy = dFdy(pp), pc = vec3(0.), pc2 = vec3(0.); vec4 pg = vec4(0.,0.,0.,.5), pg2 = pg; bool nr = ds < 45.; float dA = dot(pdx,pdx), dB = dot(pdy,pdy), lod = .5*log2(max(max(dA,dB)*.18, sqrt(dA*dB))+1e-12)+log2(float(textureSize(uPhC,0).x))-.35;
  { float t = smoothstep(-.09,.09,a.w); if(t < 1.) photo(pp, lod, N, vec2(0.), nr, pc, pg); if(t > 0.) photo(pp.zxy*.73+.21, lod-.45, N.zxy, vec2(.13,.57), nr, pc2, pg2); pc = mix(pc, pc2, t); pg = mix(pg, vec4(pg2.yzx*.73,pg2.w), t); if(ds < 26.){ vec4 gn = grain(pp*6.3+.4, lod+2.65, N); float gw = 1./(1.+ds*ds*.012); pc *= 1.+gn.w*1.5*gw; pg.xyz += gn.xyz*.6*gw; pg.w += gn.w*.5*gw; } } // くり返しが 目立たないように、向きの ちがう 2枚を まぜる
#else
  vec4 a = texture(uNz, p*uF.x), b = texture(uNz, p*uF.y+a.xyz*.015), c = texture(uNz, p*uF.z), k = texture(uCe, p*uCz*uF.w);
#endif
  float dome = smoothstep(.62,.12,k.w), sk = vM.x;
  vec3 bp = a.xyz*uB.x + b.xyz*uB.y*(.35+.65*near) + c.xyz*uB.z*fine*(1.+sk*.8) + k.xyz*uB.w*smoothstep(.65,.3,k.w)*near;
  vec3 w3 = pow(abs(N), vec3(4.)); w3 /= w3.x+w3.y+w3.z;
#ifdef PHOTO
  bp = a.xyz*uB.x*.6 + pg.xyz*uPh.y*(.3+.7*near); vec3 v1 = uPh.z > 0. ? tri(p*uVs.z, w3)*uPh.z : vec3(0.), v2 = vec3(0.);
#else
  vec3 v1 = tri(p*uVs.z + a.xyz*.004, w3), v2 = uFin > .5 ? tri(p*uVs.z*2.7+.37, w3) : v1.gbr;
#endif
  // 色：深い赤と、うすい桃色のまだら
  float mo = .22+.78*smoothstep(-.55,.6,a.w+b.w*.32);
  vec3 al = mix(uA0, uA1, mo); al = mix(al, uA2, smoothstep(.1,.6,b.w-a.w*.6)*uWet.w);
#ifdef PHOTO
  { vec3 r = pc/uPhM; al = mix(mix(uA0,uA1,.35+.65*mo)*r, pc*(.75+.35*mo), uPh.w); }
#endif
  al *= mix(vec3(.74,.5,.5), vec3(1.05,1.06,1.06), smoothstep(.45,1.,ao));
  al = mix(al, al*vec3(1.05,1.12,1.1)+.02, dome*uB.w*.9);
  float big = v1.r*uVs.x*smoothstep(-.35,.25,a.w), vein = v1.g*uVs.x*.8*smoothstep(-.2,.35,-a.w), cap = (v1.b*.6+v2.b*.7*fine+v2.r*.4*near)*uVs.y*(.6+.8*smoothstep(-.3,.3,b.w));
  float nk = 1.-sk*.86, wh = vM.z; nk *= 1.-wh*.45;
  al = mix(al, uSkin*(.9+.22*b.w+.12*c.w), sk);
  al = mix(al, vec3(.83,.73,.60)*(.95+.1*b.w), wh*.72);
  al = mix(al, vec3(.42,.028,.030), clamp(big*nk,0.,.85)); al = mix(al, al*vec3(.60,.42,.62), clamp(vein*nk,0.,.8)); al *= mix(vec3(1.), vec3(.92,.50,.46), clamp(cap*nk,0.,1.));
  for(int i=0;i<2;i++){ if(uPn[i].w <= 0.) continue; vec3 q = p-uPt[i].xyz; float h = dot(q,uPn[i].xyz), rr = uPt[i].w; if(h < -9. || dot(q,q) > (rr+10.)*(rr+10.)) continue; float t = smoothstep(-8.,-.4,h+a.w*2.6*smoothstep(-.4,-3.,h))*smoothstep(rr+5.,rr+2.,length(q-h*uPn[i].xyz))*uPn[i].w; al = mix(al, uPc[i]*(.86+.3*mo), t*.94); if(t > gJ){ gJ = t; gA = uPe[i]; } } // となりの 場所と 色を なじませる
  // 細胞の世界：細胞のさかいめと、すける核
  if(uX.y > 0.){ al *= 1.-uX.y*smoothstep(.36,.66,k.w); al = mix(al, al*vec3(.50,.36,.62), uX.x*smoothstep(.30,.10,k.w)); }
  // 怒っているとき・傷ついたときは充血する
  al *= mix(vec3(1.), vec3(1.05,.55,.52), uAng*(.35+.4*mo)*(1.-sk*.5));
  float rg = mix(uWet.x, .52, sk), co = uWet.y*(1.-sk*.85), cr = uWet.z, f0 = .03; ao = mix(ao, .84, gJ); rg = mix(rg, .4, gJ); co = mix(co, .45, gJ); cr = mix(cr, .2, gJ); vec3 ss = mix(vec3(.62,.24,.17), vec3(.42,.17,.11), sk);
  vec3 em = vec3(0.); vec3 cb = a.xyz*uB.x*.5 + b.xyz*uB.y*.42 + c.xyz*uB.z*.22*fine;
#ifdef PHOTO
  cb = bp*.55;
#endif

  if(uKind == 1 && vM.y > .01){ // 鼓膜：うすい真珠色の膜。つち骨の柄・放射のすじ・光る三角
    vec3 q = p-uDrum[0].xyz, ax = uDrum[1].xyz, u = normalize(cross(vec3(1.,0.,0.),ax)), v = cross(ax,u); vec2 e = vec2(dot(q,v),dot(q,u)*sign(u.y+1e-5)); float r = length(e), th = atan(e.x,e.y);
    float fib = texture(uNz, vec3(th*2.4, r*.05, .3)).w, ring = texture(uNz, vec3(.1, r*.42, th*.2)).w;
    vec3 dm = mix(vec3(.60,.50,.44), vec3(.72,.63,.55), smoothstep(-.3,.4,fib*.7+ring*.3)); dm = mix(dm, vec3(.62,.30,.24), smoothstep(2.9,4.5,r)*.75);
    vec2 h1 = vec2(-.25,0.), h2 = vec2(.55,3.7); vec2 pa = e-h1, ba = h2-h1; float hh = clamp(dot(pa,ba)/dot(ba,ba),0.,1.), hd = length(pa-ba*hh)-(.24+.12*hh);
    dm = mix(vec3(.90,.80,.66), dm, smoothstep(-.02,.34,hd)); dm = mix(dm, vec3(.60,.13,.10), smoothstep(.5,.0,abs(hd-.28)+c.w*.3)*.55*smoothstep(0.,.35,hh)+.8*v1.r*smoothstep(1.2,3.8,r));
    dm *= mix(1., .62+.5*smoothstep(.6,2.6,length(e-vec2(1.7,-.1))), .35); al = mix(al, dm, vM.y); bp = mix(bp, vec3(0.)+(u*cos(th)+v*sin(th))*fib*.10+c.xyz*.05, vM.y); cb = mix(cb, bp*.4, vM.y); co = mix(co,.8,vM.y); cr = mix(cr,.2,vM.y); ss = mix(ss, vec3(.9,.7,.55), vM.y); }
  if(sk > .02){ vec4 sc = texture(uCe, p*1.15), s2 = texture(uCe, p*2.9+.3); float e1 = smoothstep(.34,.62,sc.w), e2 = smoothstep(.36,.62,s2.w)*fine; al *= 1.-sk*(.05*e1+.09*e2); bp += (sc.xyz*.07*near+s2.xyz*.15*fine)*sk; } // 皮ふのきめ
  if(uKind == 4 && vM.y > .01){ // 舌：糸状乳頭のざらざらと白い苔
    vec4 q = texture(uCe, p*.115), q2 = texture(uCe, p*.27); float tp = smoothstep(.55,.12,q2.w)*.6+smoothstep(.5,.1,q.w)*.4; al = mix(al, mix(vec3(.60,.22,.20), vec3(.80,.58,.52), clamp(tp*.75+.35*smoothstep(-.4,.4,a.w),0.,1.)), vM.y); bp += (q2.xyz*.22*near+q.xyz*.12)*vM.y; co = mix(co,.5,vM.y); }
  if(uKind == 7 && vM.y > .01) al = mix(al, vec3(.66,.20,.13)*(.8+.4*mo), vM.y);
  if(uKind == 8){ // 胃小区：2〜3mm のモザイク
    float cr2 = smoothstep(.42,.72,k.w); al = mix(al, al*vec3(.70,.44,.40), cr2*.6); al += vec3(.10,.03,.0)*(1.-cr2)*.35; }
  if(uKind == 14){ float g = clamp(vM.y,0.,1.), h0 = g*1.3+vM.x*7.; float w = fract(h0-uT*(.28+uAng*.8)), f = exp(-pow((w-.5)*15.,2.))*smoothstep(.02,.05,g)*smoothstep(.25,.15,fwidth(h0)/(length(fwidth(p))+1e-5)); /* べつの 枝との さかい目では 光らせない（線が 出る） */ em += vec3(.22,.55,1.05)*f*(.34+2.2*uAng)*uX.z; } // 神経を走る電気
  if(uKind == 22){ float st = .5+.5*sin(p.z*uX.w); al *= mix(1., .62+.55*st, vM.y*fine); bp += vec3(0.,0.,cos(p.z*uX.w)*.16*vM.y*fine); } // 筋肉のしま
  if(uKind == 16){ // 網膜（眼底）：だいだい色の地に、視神経の入口と 黄斑
    vec3 d = normalize(p), od = normalize(vec3(-.31,.04,1.)), mc = normalize(vec3(.10,-.02,1.)); float r1 = length(d-od), r2 = length(d-mc), an = atan(d.y,d.x), rt = smoothstep(0.,.014, d.z+.2+.022*abs(fract(an*7.)-.5)+b.w*.01); // はしは ぎざぎざ（鋸状縁）
    if(rt > 0.){ vec4 t = texture(uVt, d.xy/(1.+max(d.z,-.5))*.36+.5); vec3 q = mix(vec3(.62,.155,.050), vec3(.76,.26,.090), mo); q *= .94+.12*c.w; q = mix(q, vec3(.36,.080,.026), smoothstep(.15,.0,r2)*.72); q += vec3(.10,.07,.03)*smoothstep(.012,.004,abs(r2-.062))*.35; q = mix(q, vec3(.93,.70,.40), smoothstep(.084,.070,r1)); q = mix(q, vec3(.97,.90,.72), smoothstep(.040,.018,r1)); q = mix(q, vec3(.52,.045,.028), t.r*.82); q = mix(q, vec3(.25,.016,.018), t.g*.88); al = mix(al, q, rt); bp *= 1.-rt*.6; } }
  if(uKind == 12){ vec4 q = texture(uCe, p*.150+a.xyz*.012); float ne = smoothstep(.30,.50,q.w+c.w*.05); al = mix(al, vec3(.60,.055,.045), ne*.80*(.35+.65*near)); al = mix(al, vec3(.42,.03,.035), clamp(v1.r*1.3,0.,1.)*.7); bp -= q.xyz*.20*ne*near; } // 肺胞をつつむ毛細血管
  if(vM.y < -.01) { al = mix(al, vec3(.78,.60,.30), -vM.y*.6); }

  // 傷：さした穴・血の玉・重力で たれる 細い すじ・まわりの うすい 赤み。いくつ 重なっても 濃く なりすぎない（いちばん 強い 所だけ とる）。計算は 傷の 近くだけ
  float wn0 = 9.; for(int i=0;i<12;i++){ if(uW[i].w <= 0.) break; wn0 = min(wn0, distance(p,uW[i].xyz)); }
  if(wn0 < 5.){ float wr = 0., wd = 9., wo = 0., wh = 0., wt = 0., air = step(.5,uDry), lz = max(0.,log2(ds*.1)); vec3 wn = vec3(0.), gt = -uUp; gt -= G*dot(gt,G); float st = length(gt); gt /= max(st,.01); vec3 sd = cross(G,gt); bool run = uDry > .5 && st > .12; vec4 z1 = textureLod(uNz, p*.31, 0.), z2 = textureLod(uNz, p*1.3+.4, lz);
    for(int i=0;i<12;i++){ float ag = uW[i].w; if(ag <= 0.) break; vec3 q = p-uW[i].xyz; float d = length(q); if(d > 5.) continue; float gr = 1.-exp(-ag*.6), h = fract(dot(uW[i].xyz,vec3(3.17,5.71,4.33)));
      wr = max(wr, smoothstep(1.,.1,(d+z1.w*.8)/(.7+gr))); wh = max(wh, smoothstep(.11,.05,d)*(1.-.8*gr));
      float r0 = (.09+.11*gr)*(.8+.5*h), e = d-r0+z2.w*.22*r0+z1.w*.05, t = 1.-smoothstep(0.,r0,d); vec3 n2 = q/r0;
      if(run){ float x = dot(q,gt), L = min(ag*.4,3.4)*st*(.35+h), y = clamp(x,0.,L), s = dot(q,sd)+a.w*.55*smoothstep(0.,2.2,x)+z1.w*.10*smoothstep(0.,.7,x)+z2.w*.012, tp = smoothstep(L-.35,L,x)*min(L,1.), r = mix(.075,.036,smoothstep(0.,.8,x))+.040*tp+z1.x*.014+z2.x*.006, f = length(vec2(s,x-y))-r, k = clamp(.5+.5*(f-e)/.14,0.,1.);
        e = mix(f,e,k)-.14*k*(1.-k); n2 = mix(sd*s/r+gt*(x-y)/r, n2, k); t = mix(.25+.6*tp, t, k); }
      if(e < wd){ wd = e; wn = n2; wt = t; wo = smoothstep(14.,45.,ag); } }
    float sf = mix(.06,.02,air), wb = smoothstep(sf,-sf,wd+(1.-air)*z2.w*.03)*mix(.72,1.,air); wn *= air; // 液の 中では 玉に ならず にじむ
    al *= mix(vec3(1.), vec3(1.03,.60,.54), wr*.8); al = mix(al, mix(mix(vec3(.33,.014,.012),vec3(.19,.007,.008),wt), vec3(.085,.010,.009), wo), wb*(.86+.14*wt)); al *= 1.-wh*.85; // 古い 血は かたまって 黒ずむ
    rg = mix(rg,.22+.2*wo,wb); co = mix(co,1.5-.9*wo,wb*air); cr = mix(cr,.11+.15*wo,wb*air); ss = mix(ss, vec3(.12,.02,.02), wb); bp *= 1.-wb*.8*air; cb = mix(cb, -wn*.5, wb*air); }

  if(uMuc.w > 0.){ vec3 pm = p-uMuc.xyz*uMuT; pm -= uMuc.xyz*dot(pm,uMuc.xyz)*.6; vec4 m1 = texture(uNz, pm*.050), m2 = texture(uNz, pm*.23+m1.xyz*.07); float mm = smoothstep(-.02,.40,m1.w+m2.w*.55)*uMuc.w*(1.-sk), sg = smoothstep(.10,.02,abs(m2.w+m1.w*.4-.10))*mm; // 膜の 厚い所と、糸を ひく すじ
    al = mix(al, al*.55+vec3(.40,.35,.26)*.55, mm*.34+sg*.10); cb = mix(cb, m1.xyz*.45+m2.xyz*.42, mm*.8); bp *= 1.-mm*.45; co = mix(co,1.7,mm); cr = mix(cr,.085,mm); }

  float lh = dot(vW,uLqU)-uLiq.x; if(uLiq.w > .5 && lh < .9){ float wl = smoothstep(.9,.0,lh-b.w*.8); co = mix(co,1.4,wl); cr = mix(cr,.12,wl); al *= mix(1.,.82,wl); }
  N = normalize(N-(bp-dot(bp,N)*N)); vec3 C = normalize(G-(cb-dot(cb,G)*G));
  // ぬれた膜にできる小さな光の点
#ifdef PHOTO
  cr = mix(cr, .09, smoothstep(.58,.8,pg.w)*fine*co);
#else
  float gl = smoothstep(.32,.62,texture(uNz, p*uF.z*2.3+.5).w+.25*c.w)*fine*co; cr = mix(cr, .09, gl);
#endif
  vec3 col = lit(vW, G, N, C, al, rg, f0, ss, ao, co, cr);
  o = vec4(fogged(col+em, vW), ds);
}`;

SH.worldPF = SH.worldF.replace(HEAD, HEAD + '#define PHOTO\n');

// ── 影の地図（ライトから見た深さ） ──
SH.shPF = HEAD + `in vec3 vS; out vec4 o; uniform vec4 uPq; uniform vec3 uPv, uLp; void main(){ float a = dot(uPq.xyz-uLp,uPv), b = dot(vS-uLp,uPv); float t = a/(abs(b)<1e-4?1e-4:b); if(t <= 0. || t > 1.002 || distance(uLp+(vS-uLp)*t, uPq.xyz) > uPq.w+.3) discard; o = vec4(1.); }`; // となりの 場所の 影：つなぎ目の 穴を 通った 光だけ
SH.shF = HEAD + `out vec4 o; void main(){ o = vec4(1.); }`;
SH.shWorldV = HEAD + `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; uniform mat4 uVP;` + DEFORM + `out vec3 vS; void main(){ vec3 n = aN; vS = deform(aP,n); gl_Position = uVP*vec4(vS,1.); }`;

// ── 毛・絨毛・舌の乳頭（たくさん並べる） ──
const STRAND = `layout(location=0) in vec3 aP; layout(location=1) in vec4 iA; layout(location=2) in vec4 iB; uniform mat4 uVP; uniform vec4 uSt, uSway; uniform vec4 uTouch; uniform vec3 uEye;` + DEFORM + `
vec3 strand(out vec3 n, out float t, out vec3 base){
  vec3 up = normalize(iB.xyz), dn = up; base = iA.xyz; vec3 b = deform(iA.xyz, dn); float rn = iB.w; t = aP.y;
  vec3 sx = normalize(cross(up, abs(up.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))), sz = cross(sx,up); float an = rn*41.7; vec3 bx = sx*cos(an)+sz*sin(an), bz = cross(bx,up);
  float ed = distance(iA.xyz,uEye), nr = uSt.w>.4?smoothstep(1.8,5.6,ed):smoothstep(1.2,3.6,ed), L = iA.w*uSt.y*mix(.03,1.,nr); // カメラの すぐ前の 毛は 短く 細く（じゃまに ならない）
  vec3 sw = uSway.xyz*(1.+.5*sin(uT*5.3+rn*30.)) + bx*sin(uT*1.7+rn*50.+dot(iA.xyz,vec3(.7)))*uSway.w;
  vec3 pt = b-uTouch.xyz; float td = length(pt); vec3 ps = pt/max(td,.05)*uTouch.w*smoothstep(1.5,.2,td);
  vec3 cv = bx*uSt.z*L + sw*L + ps*L; float t2 = t*t; vec3 c = b + up*L*(t-.18*t2*dot(cv,cv)/(L*L+1e-4)) + cv*t2;
  n = normalize(bx*aP.x+bz*aP.z + up*.0001); vec3 wide = bx*aP.x*(1.+uSt.w)+bz*aP.z;
  return c + wide*uSt.x*iA.w/(iA.w*.5+.5)*mix(.12,1.,smoothstep(0.,.7,nr)); }`;
SH.strV = HEAD + `out vec3 vW, vN; out vec3 vT;` + STRAND + `
void main(){ vec3 n, b; float t; vec3 q = strand(n,t,b); n = normalize(n + normalize(iB.xyz)*smoothstep(.7,1.,t)*1.4); vW = q; vN = n; vT = vec3(t, iB.w, length(aP.xz)); gl_Position = uVP*vec4(q,1.); }`;
SH.shStrV = HEAD + STRAND + `void main(){ vec3 n, b; float t; gl_Position = uVP*vec4(strand(n,t,b),1.); }`;
SH.strF = HEAD + `in vec3 vW, vN, vT; out vec4 o; uniform int uType; uniform vec3 uC0, uC1; uniform highp sampler3D uNz; uniform float uAng;` + LIGHT + `
void main(){ vec3 N = normalize(vN); vec3 V = normalize(uCam-vW); if(dot(N,V)<0.) N = -N; float t = vT.x, r = vT.y; vec3 al = mix(uC0,uC1,t)*(.8+.4*fract(r*7.3)); vec3 ss = vec3(.1); float rg = .38, co = .0, ao = mix(.35,1.,smoothstep(0.,.55,t));
  if(uType == 1){ vec4 n = texture(uNz, vW*.6+r); float rim = 1.-abs(dot(N,V)); al = mix(vec3(.60,.16,.12), al, smoothstep(.15,.85,rim+.35*n.w)); al = mix(al, al*vec3(1.05,.6,.55), uAng*.6); N = normalize(N-n.xyz*.16); ss = vec3(.9,.45,.30); co = 1.; rg = .42; ao = mix(.22,1.,smoothstep(.1,.95,t)); }
  if(uType == 2){ ss = vec3(.7,.4,.35); co = .7; rg = .4; ao = mix(.5,1.,t); }
  vec3 c = lit(vW,N,N,N,al,rg,.04,ss,ao,co,.16); o = vec4(fogged(c,vW), length(uCam-vW)); }`;

// ── 物（歯・骨・食べもの・綿棒・指・宝） ──
SH.objV = HEAD + `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aM; uniform mat4 uVP, uM; uniform vec3 uCam; uniform vec4 uPm; uniform int uMat; out vec3 vP, vW, vN; out vec4 vM;
void main(){ vP = aP; vec4 w = uM*vec4(aP,1.); if(uMat == 13) w.xyz -= mat3(uM)*aN*uPm.x*.72*(1.-smoothstep(.8,6.,length(uCam-w.xyz))); /* 道しるべの 針金：カメラの すぐ前では 細く 見せて、画面を ふさがない */ vW = w.xyz; vN = mat3(uM)*aN; vM = aM; gl_Position = uVP*w; }`;
SH.shObjV = HEAD + `layout(location=0) in vec3 aP; uniform mat4 uVP, uM; void main(){ gl_Position = uVP*uM*vec4(aP,1.); }`;
const QROT = `vec3 rot(vec4 q, vec3 v){ return v+2.*cross(q.xyz, cross(q.xyz,v)+q.w*v); }`;
SH.celV = HEAD + `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aM; layout(location=3) in vec4 iA; layout(location=4) in vec4 iQ; uniform mat4 uVP; out vec3 vP, vW, vN; out vec4 vM; ${QROT}
void main(){ vP = aP+iQ.xyz*3.; vW = iA.xyz+rot(iQ,aP*iA.w); vN = rot(iQ,aN); vM = aM; gl_Position = uVP*vec4(vW,1.); }`;
SH.shCelV = HEAD + `layout(location=0) in vec3 aP; layout(location=3) in vec4 iA; layout(location=4) in vec4 iQ; uniform mat4 uVP; ${QROT} void main(){ gl_Position = uVP*vec4(iA.xyz+rot(iQ,aP*iA.w),1.); }`;
SH.objF = HEAD + `in vec3 vP, vW, vN; in vec4 vM; out vec4 o; uniform highp sampler3D uNz, uCe; uniform sampler2D uVt; uniform int uMat; uniform vec4 uCol, uPm; uniform vec2 uBf; uniform float uFade;` + LIGHT + `
#ifdef PHOTO
uniform sampler2D uPhC, uPhN; uniform vec4 uPh; uniform vec3 uPhM;
#endif
void main(){
  vec3 N = normalize(vN), G = N, p = vP; vec4 n1 = texture(uNz, p*uBf.y), n2 = texture(uNz, p*uBf.y*4.1+.3); vec3 al = uCol.rgb*(1.+n1.w*.22+n2.w*.10); float r = uPm.x, f0 = uPm.y, co = uPm.w, cr = .14; vec3 ss = vec3(uPm.z); vec3 bp = (n1.xyz+n2.xyz*.6)*uBf.x; vec3 em = vec3(0.);
  if(uMat == 1){ // 歯：エナメル質。根もとは黄色く、先は少しすける
    float e = clamp(vM.x,0.,1.); al = mix(vec3(.70,.55,.34), vec3(.84,.78,.66), smoothstep(.0,.5,e)); al = mix(al, vec3(.66,.68,.70), smoothstep(.82,1.,e)*.5); al *= 1.+n1.w*.08; bp = n2.xyz*.05+vec3(0.,n1.w*.03,0.); r = .26; f0 = .05; ss = vec3(.55,.42,.32); co = 1.; float pl = smoothstep(.35,.05,e+n1.w*.35); al = mix(al, vec3(.72,.60,.30), pl*.75); r = mix(r,.6,pl); }
  if(uMat == 2){ // 指：指紋と爪
    float nail = vM.y; vec3 q = p; float w = length(q.xy*vec2(1.,.8)-vec2(0.,1.5))+n1.w*1.1; float rd = sin(w*14.5+n1.x*.8); bp = normalize(vec3(q.xy,.01))*cos(w*14.5)*.22*(1.-nail)*vM.x + n2.xyz*.22*(1.-nail);
    al = mix(vec3(.66,.40,.29)*(1.+n1.w*.25), vec3(.76,.50,.43), nail); al *= mix(1., .93+.07*rd, 1.-nail); al = mix(al, vec3(.80,.72,.62), smoothstep(.75,1.,vM.z)); r = mix(.46,.22,nail); ss = vec3(.5,.2,.13); co = nail; }
  if(uMat == 3){ // 綿：けば
    vec4 f = texture(uNz, vec3(p.xy*.55, p.z*.08)+n1.xyz*.05); al = vec3(.86,.85,.82)*(1.+f.w*.16); bp = f.xyz*.5+n2.xyz*.35; r = .95; f0 = .02; ss = vec3(.75); co = 0.; al = mix(al, vec3(.74,.52,.22), smoothstep(.1,.5,n1.w)*vM.y); }
  if(uMat == 4){ // ごはん粒・めん：つやのある半とうめい
    float rim = 1.-max(dot(N,normalize(uCam-vW)),0.); al = mix(uCol.rgb, uCol.rgb*1.08+.02, rim); al *= 1.+n1.w*.07; ss = vec3(1.1,1.05,.95); r = .34; co = 1.; cr = .13; bp = n1.xyz*.10+n2.xyz*.05; }
  if(uMat == 5){ // 金属
    vec3 V = normalize(uCam-vW), R = reflect(-V, normalize(N-n2.xyz*uBf.x)); float e = texture(uNz, R*.35+.2).w; al = uCol.rgb*.12; em = uCol.rgb*(uAmb*2.+uCcol*uCs.x*.05)*(.6+1.4*smoothstep(-.2,.5,e)); f0 = .8; r = uPm.x; co = 0.; ss = vec3(0.); }
  if(uMat == 6){ // 耳あか・歯石・かたまった粘液
    vec4 q = texture(uCe, p*.5); al = mix(uCol.rgb*.45, uCol.rgb*1.15, smoothstep(-.3,.5,n1.w+q.w*.5)); bp = n1.xyz*.5+n2.xyz*.35+q.xyz*.25; r = .42; ss = vec3(.75,.45,.2); co = .8; cr = .22; }
  if(uMat == 7){ // カプセル・プラスチック・ガラス
    al = p.y > 0. ? uCol.rgb : vec3(.88,.87,.84); al = mix(al, uCol.rgb, step(.5, uCol.a)); bp = n1.xyz*.015; r = .2; co = 1.4; cr = .07; ss = vec3(.5); }
  if(uMat == 8){ // 骨（耳小骨）：うすい粘膜におおわれる
    vec3 v = texture(uVt, p.xy*.09).rgb*.5+texture(uVt, p.zy*.09).rgb*.5; al = mix(vec3(.80,.70,.55), vec3(.74,.42,.34), smoothstep(-.1,.5,n1.w)*.55); al = mix(al, vec3(.50,.06,.05), v.r*.7); bp = n1.xyz*.12+n2.xyz*.06; r = .3; ss = vec3(.5,.3,.22); co = 1.; }
  if(uMat == 10){ // 赤血球：ふちがすけて、まん中がへこんだ円ばん
    float rim = pow(1.-abs(dot(N,normalize(uCam-vW))),1.5); al = mix(vec3(.50,.022,.018), vec3(.82,.14,.08), rim); al *= 1.+n1.w*.12; bp = n1.xyz*.05; r = .30; ss = vec3(1.0,.22,.15); co = .9; cr = .16; }
  if(uMat == 11){ // 白血球など：表面に ひだと 小さな突起
    vec4 q = texture(uCe, p*uBf.y); float rim = 1.-abs(dot(N,normalize(uCam-vW))); al = mix(uCol.rgb*.62, uCol.rgb*1.1, smoothstep(.6,.15,q.w)); al = mix(al, uCol.rgb*vec3(.62,.50,.80), uCol.a*smoothstep(.75,.2,rim)*.7); bp = q.xyz*uBf.x+n2.xyz*.12; r = .42; ss = vec3(.9,.7,.6); co = .8; cr = .2; }
  if(uMat == 12){ // 線虫：半とうめいの 白い体。まん中に 消化管の 暗い すじ、体の表面に 細かい 横じま
    float c = abs(dot(N,normalize(uCam-vW))); al = mix(uCol.rgb, uCol.rgb*vec3(.42,.34,.28), smoothstep(.60,.97,c)*.85); al *= .94+.06*sin((p.x+p.y+p.z)*9.); bp = n1.xyz*.04; ss = uCol.rgb*.9; r = .32; co = 1.1; cr = .1; }
  if(uMat == 9){ em = uCol.rgb*uCol.a; } // 光るもの
  if(uMat == 13){ // 道しるべの 糸：青と 白の ねじれた しま（本物の ガイドワイヤーと 同じ）。光の つぶが 行き先の ほうへ 走る
    float a = atan(vM.z,vM.y)/6.2832, k = fract(vM.x*.42+a), w = fwidth(vM.x*.42)+.03, b = smoothstep(.5-w,.5+w,k)*(1.-smoothstep(1.-w,1.,k)); al = mix(vec3(.74,.76,.76), uCol.rgb, b); bp = n2.xyz*.02; r = .24; f0 = .045; ss = vec3(.10,.14,.2); co = 1.1; cr = .09;
    float h = mod(vM.x-uPm.z+23.,46.)-23.; em = vec3(.30,.75,1.)*exp(-h*h*.22)*.55+al*.05; }
#ifdef PHOTO
  { vec3 q = p*uPh.x, w = pow(abs(normalize(p*vec3(1.,1.2,1.))), vec3(5.)); w /= w.x+w.y+w.z; vec2 a = q.yz, b = q.zx+.4, c = q.xy+.7; vec3 pc = texture(uPhC,a).rgb*w.x+texture(uPhC,b).rgb*w.y+texture(uPhC,c).rgb*w.z, s1 = texture(uPhN,a).rgb-.5, s2 = texture(uPhN,b).rgb-.5, s3 = texture(uPhN,c).rgb-.5;
    vec3 g = vec3(0.,s1.x,s1.y)*w.x+vec3(s2.y,0.,s2.x)*w.y+vec3(s3.x,s3.y,0.)*w.z; float h = s1.z*w.x+s2.z*w.y+s3.z*w.z; // 向きごとの かたむきを そのまま 使う（画面の 点ごとの差で 出すと ざらつく）
    al = mix(uCol.rgb*mix(vec3(1.), pc/uPhM, .72), pc, uPh.w)*(.92+.22*n1.w+h*.5); bp = g*uPh.y+n1.xyz*uBf.x*.3; r = clamp(r-h*.25, .2, 1.); }
#endif
  N = normalize(N-(bp-dot(bp,N)*N));
  o = vec4(fogged(lit(vW,G,N,normalize(mix(G,N,.4)),al,r,f0,ss,1.,co,cr)+em, vW), uFade < 1. ? uFade : length(uCam-vW)); // 透ける 物は、うしろの 絵と まぜる
}`;

SH.objPF = SH.objF.replace(HEAD, HEAD + '#define PHOTO\n');

// ── 主人公（骨で動く体） ──
const SKIN = `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aM; layout(location=3) in vec4 aB; layout(location=4) in vec4 aW; uniform mat4 uBn[19]; uniform mat4 uVP;
mat4 bone(){ return uBn[int(aB.x)]*aW.x + uBn[int(aB.y)]*aW.y + uBn[int(aB.z)]*aW.z; }`;
SH.divV = HEAD + SKIN + `out vec3 vP, vW, vN; out vec4 vM; void main(){ mat4 b = bone(); vec4 w = b*vec4(aP,1.); vP = aP; vW = w.xyz; vN = mat3(b)*aN; vM = aM; gl_Position = uVP*w; }`;
SH.shDivV = HEAD + SKIN + `void main(){ gl_Position = uVP*bone()*vec4(aP,1.); }`;
SH.divF = HEAD + `in vec3 vP, vW, vN; in vec4 vM; out vec4 o; uniform highp sampler3D uNz; uniform vec3 uC[4]; uniform float uDirt, uFade;` + LIGHT + `
// 顔：目・まゆ・くちびる・ひげの そりあと。形の 上に、もとの 姿勢の 場所 p で かく（遠くでも 線が くずれない）
float ln(float d, float w, float a){ return 1.-smoothstep(w-a, w+a, abs(d)); }
float g2(vec2 d, vec2 w){ d /= w; return exp(-dot(d,d)); }
void face(vec3 p, inout vec3 al, inout float r, inout float co, inout vec3 bp, inout vec3 ss){
  float x = abs(p.x), y = p.y, a = clamp(length(fwidth(p))*.55, .00022, .004), sd = p.x < 0. ? -1. : 1., h = texture(uNz, p*31.).w, k; vec2 q = vec2(x,y);
  al *= mix(vec3(1.), vec3(1.05,.86,.82), clamp(g2(q-vec2(.046,1.622),vec2(.020,.016))+g2(q-vec2(0.,1.612),vec2(.010,.008))*.8,0.,1.)*.26);   // ほお・鼻先の 赤み
  k = smoothstep(1.606,1.592,y)*smoothstep(-.02,.05,p.z)*(1.-smoothstep(.0,.006,y-1.584)*smoothstep(.030,.045,x)); al *= mix(vec3(1.), vec3(.83,.86,.90), k*(.55+.8*h));   // ひげの そりあと
  al *= 1.-.30*g2(q-vec2(.026,1.6575),vec2(.017,.0060))-.14*g2(q-vec2(.030,1.6375),vec2(.012,.0045))-.22*g2(q-vec2(.0165,1.6500),vec2(.0050,.0090))-.20*g2(q-vec2(0.,1.6015),vec2(.012,.0032))-.10*g2(q-vec2(.0235,1.5965),vec2(.0040,.0110));   // 目の まわり・鼻の つけ根と 下・口の よこの かげ
  // 目
  { float s = (x-.0322)/.0154, c0 = max(1.-s*s,0.), y0 = 1.6464+.0017*s, up = y0+.0049*pow(c0,.58)*(1.-.05*s), lo = y0-.0036*pow(c0,.85)*(1.+.20*s), in0 = smoothstep(-a,a,up-y)*smoothstep(-a,a,y-lo)*step(abs(s),1.);
    float cy = up+.0031+.0009*s, cz = (y-cy)/.0011; bp.y += .32*cz*exp(-cz*cz)*smoothstep(1.1,.7,abs(s)); al *= 1.-.45*ln(y-cy, .00035, a+.0004)*smoothstep(1.15,.75,abs(s));   // 二重の 線
    vec2 e = q-vec2(.0320,1.6469); float d = length(e); vec3 c = vec3(.60,.585,.57)*(1.-.45*smoothstep(.5,1.,abs(s)))*(1.-.55*smoothstep(.0034,.0,up-y));
    vec3 ir = mix(vec3(.26,.115,.040), vec3(.070,.030,.012), smoothstep(.0022,.0050,d))*(.8+.5*texture(uNz,vec3(atan(e.y,e.x)*1.6,d*30.,.3)).w); ir *= 1.-.6*smoothstep(-.0010,.0035,e.y); ir = mix(ir, vec3(.003), 1.-smoothstep(.0024-a,.0024+a,d)); ir = mix(ir, vec3(.010), smoothstep(.0046,.0057,d)); c = mix(c, ir, 1.-smoothstep(.0059-a,.0059+a,d));
    c = mix(c, vec3(1.7), (1.-smoothstep(.0009,.0009+a*1.3,length(e-vec2(-.0019*sd,.0020))))*.9); c = mix(c, vec3(.40,.18,.15), smoothstep(-.80,-.97,s)*.8); al = mix(al, c, in0); r = mix(r, .20, in0); ss *= 1.-in0*.85; bp *= 1.-in0;
    k = ln(y-up-.0002, mix(.0007,.0016,smoothstep(-1.,.7,s)), a)*smoothstep(1.17,1.02,abs(s)); al = mix(al, vec3(.006,.004,.0035), k); r = mix(r,.75,k); ss *= 1.-k; k = ln(y-lo+.0001, .0003, a+.0002)*smoothstep(1.05,.85,abs(s))*.6; al = mix(al, vec3(.045,.020,.015), k); ss *= 1.-k; }
  // まゆ：内がわは 低く 太く、外へ すっと 上がって 細く
  { float t = (x-.0112)/.0385, yb = 1.6604+.0128*t-.0064*t*t*t, w = mix(.0037,.0008,smoothstep(.25,1.,t))*smoothstep(-.05,.12,t); float hr = .5+.5*sin((x+(y-yb)*mix(.4,2.2,t))*2500.+h*8.); k = smoothstep(w+a+.0003, w*.72, abs(y-yb))*smoothstep(-.04,.03,t)*smoothstep(1.02,.94,t); k *= mix(.97, .74+.26*hr, smoothstep(.0011,.0004,a)); al = mix(al, vec3(.014,.009,.007), k); r = mix(r,.7,k); ss *= 1.-k; }
  // 口：上くちびるは うすく、下は 少し あつく。はしを ほんの 少し 上げる
  { float t = clamp(x/.0240,0.,1.), ym = 1.5790-.0009*g2(vec2(x,0.),vec2(.0035,1.))+.0026*smoothstep(.009,.026,x), u = .0050*sqrt(max(1.-t*t,0.))*(1.-.26*g2(vec2(x,0.),vec2(.0026,1.))), l = .0066*sqrt(max(1.-pow(x/.0200,2.),0.)), z = (y-ym)/.0016;
    k = max(smoothstep(-a,a,ym+u-y)*smoothstep(-a,a,y-ym), smoothstep(-a,a,y-ym+l)*smoothstep(-a,a,ym-y)); al = mix(al, al*vec3(.92,.66,.62), k); r = mix(r, .38, k); al *= 1.-.12*k*step(ym,y); bp.y += .55*z*exp(-z*z)*smoothstep(1.05,.85,x/.0245);
    al *= 1.-.30*g2(vec2(x,y-(ym-l-.0030)),vec2(.014,.0024)); k = ln(y-ym, .0004+.0004*(1.-t), a)*smoothstep(1.05,.93,x/.0245); al = mix(al, vec3(.055,.018,.015), k); ss *= 1.-k*.7; al *= 1.-.34*g2(vec2(x-.0256,y-ym-.0004),vec2(.0024,.0026)); }
  k = (1.-smoothstep(.55,1.1,length((q-vec2(.0062,1.6042))/vec2(.0031,.0019))))*step(.094,p.z)*.95; al = mix(al, vec3(.030,.010,.008), k); ss *= 1.-k;   // 鼻の あな
}
// 耳の 中の ひだ：ふちの 内がわの みぞと、まん中の くぼみ
float ear(vec3 p){ vec2 q = vec2(p.y-1.640,p.z+.012); float d = length(q/vec2(.0290,.0165)), t = smoothstep(-.010,.012,q.x-q.y*.6); return 1.-.45*exp(-pow((d-.70)/.10,2.))*t-.62*smoothstep(1.,.45,length((q-vec2(-.0035,.0060))/vec2(.0110,.0070))); }
void main(){ if(uFade < 1. && ign(gl_FragCoord.xy) > uFade) discard;
  vec3 N = normalize(vN), G = N, p = vP; int m = int(vM.x+.5); vec4 n1 = texture(uNz, p*1.4), n2 = texture(uNz, p*9.); vec3 al = vec3(.04), em = vec3(0.); float r = .62, f0 = .035, co = 0., cr = .2; vec3 bp = n1.xyz*.10+n2.xyz*.11, ss = vec3(.06);
  float pw = clamp(length(fwidth(p))*.6, .0003, .006), cl = sin(p.x*900.)*sin(p.y*900.); vec3 wk = texture(uNz, vec3(p.x*2.6,p.y*4.2,p.z*2.6)).xyz; float sg = p.x < 0. ? -1. : 1., arm = smoothstep(.185,.225,abs(p.x)); vec3 d1 = normalize(mix(vec3(.80*sg,.62,.15), vec3(.42*sg,.90,.25), m == 9 ? smoothstep(.75,.45,p.y) : arm)), d2 = normalize(cross(d1,vec3(.1,.05,1.))), d3 = cross(d1,d2), cq = vec3(dot(p,d1)*4.6,dot(p,d2)*1.15,dot(p,d3)*1.7); vec4 cf = texture(uNz, cq+.013*sg), cg = texture(uNz, cq*vec3(2.1,1.9,2.)+.37); vec3 fold = (d1*cf.x+d2*cf.y*.25+d3*cf.z*.37)*.42+(d1*cg.x+d2*cg.y*.23+d3*cg.z*.36)*.15;
  if(m == 0){ al = uC[0]*(1.+n1.w*.12+cl*.03+cf.w*.14); r = .85; bp = fold+wk*.06+n2.xyz*.035; float pk = smoothstep(.004,.0,abs(max(abs(abs(p.x)-.075)-.040,abs(p.y-1.315)-.045)))*step(0.,p.z); al *= 1.-.45*pk-.35*smoothstep(.004,.0,abs(p.x))*step(0.,p.z)*step(p.y,1.45); float e = abs(abs(p.x)-.112), kw = .0245; if(p.y < 1.175+.02*step(0.,p.z)){ vec2 a2 = vec2(p.z+.10,p.y-1.075), b2 = vec2(.185,.100); e = p.z > .085 || p.z < -.11 || abs(p.x) < .06 || abs(p.x) > .185 ? 1. : length(a2-b2*clamp(dot(a2,b2)/dot(b2,b2),0.,1.)); kw = .0125; } al *= 1.-.45*smoothstep(kw+.012,kw,e); float k = smoothstep(kw+pw,kw-pw,e); if(k > 0.){ al = mix(al, vec3(.028,.029,.031)*(1.+.8*smoothstep(kw*.76-pw,kw*.76+pw,e)), k); r = mix(r,.66,k); bp = mix(bp, kw > .02 ? vec3(0.,sin(p.y*1500.)*.08,0.) : vec3(0.), k); } }   // シャツ：肩の ひも・胸ポケット・前立て
  if(m == 9){ al = uC[1]*(1.+n1.w*.16+cl*.04+cf.w*.16); r = .86; bp = fold*1.1+wk*.08+n2.xyz*.035; al *= 1.-.35*smoothstep(.005,.0,abs(p.y-.755))*step(.15,abs(p.x)); }   // ズボン
  if(m == 1){ al = uC[2]*(1.+n1.w*.14); r = .62; bp = wk*.12+n2.xyz*.05; float zp = smoothstep(.005,.0,abs(abs(p.y-1.20)-.085)); al = mix(al, vec3(.02), zp*step(p.z,-.2)*.8); al = mix(al, vec3(.78,.79,.76), smoothstep(.006,.003,abs(p.y-1.335))*step(p.z,-.2)); }   // リュック：チャックと反射テープ
  if(m == 2){ al = vec3(.030,.030,.032); r = .5; bp *= .7; }
  if(m == 3){ al = vec3(.60,.60,.60); r = .22; f0 = .6; bp *= .1; }
  if(m == 6){ al = vec3(.62,.395,.290)*(1.+n1.w*.07); r = .47; ss = vec3(.42,.21,.16); bp = n2.xyz*.035; if(p.y > 1.52 && p.z > .02) face(p, al, r, co, bp, ss); if(abs(p.x) > .0715 && p.z < .010 && p.y > 1.606) al *= ear(p); }   // 肌
  if(m == 6 && p.y > 1.5315 && p.y < 1.702){ float t = clamp((1.700-p.y)/.150,0.,1.), sd = abs(p.z-mix(.018,.056,t)); al *= 1.-.5*smoothstep(.0100,.0062,sd); float k = smoothstep(.0062+pw,.0062-pw,sd); if(k > 0.){ al = mix(al, vec3(.024,.025,.028)*(1.+.7*smoothstep(.0046-pw,.0046+pw,sd)), k); r = mix(r,.7,k); ss = mix(ss,vec3(.02),k); co *= 1.-k; bp = mix(bp,vec3(0.,sin(p.y*2600.)*.10,0.),k); } }   // あごひも
  if(m == 2 && p.z > .138 && p.y > 1.71){ float q = length(vec2(p.x,p.y-1.744)), k = smoothstep(.0166+pw,.0166-pw,q); al = mix(vec3(.034)*(1.+1.6*smoothstep(.0035,.0,abs(q-.0205))-.8*smoothstep(.0014,.0,abs(q-.0176))), vec3(.8), k); em = vec3(11.,11.3,10.4)*k*(1.-.45*smoothstep(.55,1.,q/.0166)); r = .4; }   // ライトの レンズ：まるく きれいに 出るよう、形で なく 絵の 計算で かく
  if(m == 8){ al = vec3(.62,.50,.33)*(.75+.35*sin((p.y+p.z)*420.)); r = .9; }
  if(m == 10){ al = vec3(.115,.055,.026)*(1.+n1.w*.4); r = .48; bp = wk*.16+n2.xyz*.12; co = .25; al = mix(al, vec3(.35,.28,.18), smoothstep(.006,.002,abs(fract(p.y*28.)-.5)*.05)*step(.05,p.z)*step(abs(abs(p.x)-.11),.022)*.7); }   // くつ・ひも
  if(m == 11){ al = uC[3]*(1.+n1.w*.08); r = .30; co = .9; cr = .12; bp = n1.xyz*.03; float w = pw, zf = max(p.z-.05,0.), d = min(abs(p.y-1.740+p.z*.02)-.0082, p.z < .090 ? p.y-(1.681+.15*p.z+.7*zf*zf)-.0072 : 1.), k = smoothstep(w,-w*.4,d); al *= 1.-.35*smoothstep(.006,0.,d)*(1.-k); al = mix(al, vec3(.030,.030,.032)*(1.+.25*sin(p.y*2600.)), k); r = mix(r,.62,k); co *= 1.-k; }   // ヘルメット：ライトの ベルト・ふちの ゴム
  if(m == 12){ float st = sin((p.x*(p.x > .032 ? -1. : 1.)*1.2-p.y*.75+p.z*.3)*2300.+n2.w*5.); al = vec3(.026,.016,.011)*(1.+.45*st); r = .40; f0 = .045; bp = vec3(st*.20,st*-.10,0.)+n2.xyz*.05; ss = vec3(.015); }
  al = mix(al, vec3(.30,.03,.03), uDirt*smoothstep(-.1,.45,n1.w)*.7);
  float wet = smoothstep(.1,.5,texture(uNz,p*3.3).w); wet *= uDirt*.8+.15; r = mix(r,.26,wet*.6); co = max(co, wet*.6); al *= 1.-wet*.18;
  N = normalize(N-(bp-dot(bp,N)*N)); o = vec4(fogged(lit(vW,G,N,G,al,r,f0,ss,vM.w,co,cr)+em,vW), length(uCam-vW)); }`;

// ── 粒（ちり・泡・血・つば・白血球） ──
SH.ptV = HEAD + `layout(location=0) in vec4 aP; layout(location=1) in vec4 aQ; uniform mat4 uVP; uniform float uPx; out vec4 vQ; out vec3 vW; out float vS;
void main(){ vW = aP.xyz; vQ = aQ; gl_Position = uVP*vec4(aP.xyz,1.); vS = clamp(aP.w*uPx/gl_Position.w, 1.2, 420.); gl_PointSize = vS; }`;
SH.ptF = HEAD + `in vec4 vQ; in vec3 vW; in float vS; out vec4 o; uniform vec3 uR, uU, uFw; uniform highp sampler3D uNz; uniform float uT;` + LIGHT + `
void main(){ vec2 q = gl_PointCoord*2.-1.; q.y = -q.y; float r2 = dot(q,q); if(r2 > 1.) discard; int ty = int(vQ.x+.5); float z = sqrt(1.-r2); vec3 N = normalize(uR*q.x+uU*q.y-uFw*z); float ed = smoothstep(1.,.75,r2), al = vQ.y; vec3 c = vec3(0.);
  vec3 L = uLp-vW; float d = length(L); L /= d; float at = uLs.z/(1.+d*d/uLs.w)*(smoothstep(uLs.x,uLs.y,dot(-L,uLd))+.05); vec3 L2 = uCl0-vW; float d2 = length(L2); L2 /= d2; float a2 = uCs.x/(1.+d2*d2/uCs.y);
  vec3 li = uLcol*at*(max(dot(N,L),0.)*.8+.2) + uCcol*a2*(max(dot(N,L2),0.)*.8+.2) + uAmb; vec3 V = normalize(uCam-vW); float sp = pow(max(dot(N,normalize(L+V)),0.),70.)*at*5.+pow(max(dot(N,normalize(L2+V)),0.),70.)*a2*5.;
  if(ty == 0){ c = vec3(.9,.82,.75)*li*.8; al *= exp(-r2*3.2)*.55; ed = 1.; }                                         // ちり
  if(ty == 1){ float f = pow(1.-z,2.2); c = li*vec3(.75,.85,.88)*(f*.9)+sp*1.3+li*.02; al *= clamp(f*.85+sp+.05,0.,1.); }   // 泡
  if(ty == 2){ c = vec3(.30,.010,.012)*li+sp*.7; al *= ed; }                                                             // 血
  if(ty == 3){ float f = pow(1.-z,1.6); c = li*vec3(.55,.42,.38)*(f*.7+.04)+sp*1.6; al *= clamp(f*.6+sp+.12,0.,1.); }     // つば・粘液
  if(ty == 4){ c = vec3(.92,.90,.82)*li*(1.1-.4*r2)+sp*.4; al *= ed*.9; }                                                // 白血球
  if(ty == 5){ c = vec3(.80,.72,.50)*li+sp*.3; al *= ed; }                                                               // 食べかす
  if(ty == 6){ c = vec3(1.)*li*.35; al *= exp(-r2*2.6)*.16; ed = 1.; }                                                    // 湯気
  if(ty == 7){ c = vec3(.46,.44,.06)*li+sp*.8; al *= ed*.8; }                                                            // 胆汁
  if(ty == 9){ vec3 q3 = (uR*q.x+uU*q.y)*.55+vQ.z*vec3(7.,13.,5.); vec4 n = texture(uNz, q3*.16+vec3(0.,uT*.05,0.)); float w = texture(uNz, q3*.42+n.xyz*.12).w; al *= exp(-r2*3.)*smoothstep(-.12,.55,n.w+w*.55)*.8; c = mix(vec3(.10,.004,.004), vec3(.30,.012,.010), .5+w)*(uLcol*at*.5+uCcol*a2*.45+uAmb); ed = 1.; } // 血の 流れ（けむりの ような すじ）
  if(ty == 10){ vec3 q3 = (uR*q.x+uU*q.y)*.6+vQ.z*vec3(9.,17.,5.); vec4 n = texture(uNz, q3*.15+vec3(0.,uT*.03,0.)); float w = texture(uNz, q3*.45+n.xyz*.14).w, m = smoothstep(-.25,.6,n.w+w*.6); al *= exp(-r2*3.2)*m*.55; c = mix(vec3(.03,.42,.16), vec3(.22,1.25,.55), m*exp(-r2*2.)); ed = 1.; } // 緑に 光る 薬（ICG）：けむりの ように ひろがる すじ
  if(ty == 8){ c = vQ.w*vec3(1.6,2.3,2.2)*exp(-r2*4.); al *= exp(-r2*4.); }                                               // 目印の光
  o = vec4(fogged(c,vW), clamp(al,0.,1.)); }`;

// ── 液面（だ液・胃液） ──
SH.liqV = HEAD + `layout(location=0) in vec3 aP; uniform mat4 uVP; uniform vec4 uLiq; uniform vec4 uLqc; uniform vec3 uLqU, uLqX, uLqZ; uniform float uT; out vec3 vW; out vec2 vL; void main(){ vec2 c = uLqc.xy+aP.xz*uLqc.z; float h = uLiq.x+(sin(c.x*.23+uT*1.3)+sin(c.y*.19-uT*1.1+c.x*.1))*uLqc.w; vL = c; vW = uLqX*c.x+uLqZ*c.y+uLqU*h; gl_Position = uVP*vec4(vW,1.); }`;
SH.liqF = HEAD + `in vec3 vW; in vec2 vL; out vec4 o; uniform vec3 uLqX, uLqZ; uniform highp sampler3D uNz, uCe; uniform float uT; uniform vec4 uLqc;` + LIGHT + `
void main(){ vec4 a = texture(uNz, vec3(vL*.028, uT*.030)), b = texture(uNz, vec3(vL.yx*.11, uT*.075)); float ds = length(uCam-vW); float am = .10+uLqc.w*.22; vec3 N = normalize(uLqU-uLqX*(a.x*am+b.x*am*.6/(1.+ds*.02))-uLqZ*(a.y*am+b.y*am*.6/(1.+ds*.02))), V = normalize(uCam-vW); bool un = dot(V,uLqU) < 0.; if(un) N = -N;
  float F = .02+.98*pow(1.-max(dot(N,V),0.),5.); vec4 f = texture(uNz, vec3(vL*.045,uT*.01)), g = texture(uNz, vec3(vL*.35, uT*.02)); vec4 fb = texture(uCe, vec3(vL*.16, 0.)), fs2 = texture(uCe, vec3(vL*.45, .3)); float bb = max(smoothstep(.06,.03,abs(fb.w-.34)), smoothstep(.09,.04,abs(fs2.w-.34))); float foam = smoothstep(.20,.62,f.w+g.w*.2)*(.25+.75*bb);
  vec3 R = reflect(-V,N); vec3 col = uAmb*uLiqC*.6 + F*(uAmb*3.+uCcol*uCs.x*.02); float s = 0.; { vec3 L = uLp-vW; float d = length(L); L /= d; s += spec1(N,V,L,.10,.03)*uLs.z/(1.+d*d/uLs.w)*(smoothstep(uLs.x,uLs.y,dot(-L,uLd))+.03); } { vec3 L = uCl0-vW; float d = length(L); L /= d; s += spec1(N,V,L,.10,.03)*uCs.x/(1.+d*d/uCs.y); }
  col += s; if(foam > .01) col = mix(col, lit(vW,N,normalize(N+g.xyz*.3),N,vec3(.80,.74,.60),.4,.04,vec3(.6),1.,.8,.15), foam*.55);
  o = vec4(fogged(col,vW), clamp(F*.8+foam*.5+.08+s*.4, 0., 1.)); }`;

// ── 体の外（ぼけた部屋） ──
SH.fsV = HEAD + `out vec2 vU; void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); vU = p; gl_Position = vec4(p*2.-1.,.99999,1.); }`;
SH.discV = HEAD + `uniform mat4 uVP; uniform vec4 uDk; uniform vec3 uDs, uDt; void main(){ float a = float(gl_VertexID)*.19635; gl_Position = uVP*vec4(uDk.xyz+(uDs*cos(a)+uDt*sin(a))*uDk.w,1.); }`; // つなぎ目の 丸（三角の ならび 32個）
SH.discF = HEAD + `out vec4 o; void main(){ o = vec4(1.); }`;
SH.skyF = HEAD + `in vec2 vU; out vec4 o; uniform mat4 uIv; uniform vec3 uPcol; uniform float uOut; uniform highp sampler3D uNz; uniform vec3 uRoom[2]; uniform vec4 uOpen, uHl, uHn; uniform vec3 uDark, uHc;` + LIGHT.replace('uniform vec3 uPo, uPa, uPcol;', 'uniform vec3 uPo, uPa;') + `
float bx(vec2 p, vec2 c, vec2 h, float s){ vec2 d = smoothstep(h+s,h-s,abs(p-c)); return d.x*d.y; }
void main(){ vec4 w = uIv*vec4(vU*2.-1.,1.,1.); vec3 d = normalize(w.xyz); vec2 q = vec2(dot(d,uRoom[0]), d.y); float f = dot(d,uRoom[1]); vec3 c = mix(vec3(.32,.26,.21), vec3(.62,.57,.50), smoothstep(-.4,.7,d.y));
  c += (bx(q,vec2(-.42,.18),vec2(.23,.36),.10)+bx(q,vec2(.12,.18),vec2(.22,.36),.10))*vec3(3.2,3.5,3.8)*step(0.,f); c += bx(q,vec2(.72,-.12),vec2(.13,.18),.12)*vec3(1.5,.8,.35); c *= .85+.35*texture(uNz,d*.25).w; c = mix(c, vec3(.20,.13,.09), smoothstep(-.25,-.6,d.y)*.8); float k = max(smoothstep(.25,.75,dot(d,uOpen.xyz)), uOpen.w*smoothstep(-.35,.1,f)); vec3 b = fogged(uDark, uCam+d*150.);
  // となりの 場所が まだ 用意できていない 穴：同じ 太さの 管が 奥へ つづいている ものとして かく
  if(uHn.w > .5){ vec3 n = uHn.xyz, q0 = uCam-uHl.xyz; float dn = dot(d,n), td = -dot(q0,n)/max(dn,1e-3); if(dn > 0. && td > 0. && length(q0+d*td) < uHl.w+.8){
    vec3 op = q0-n*dot(q0,n), dp = d-n*dn; float A = dot(dp,dp)+1e-5, B = dot(op,dp), t = min((-B+sqrt(max(B*B-A*(dot(op,op)-uHl.w*uHl.w), 0.)))/A, td+90.); vec3 P = uCam+d*t, ax = P-uHl.xyz, N = -normalize(ax-n*dot(ax,n)+1e-4); vec4 n1 = texture(uNz,P*.045), n2 = texture(uNz,P*.21);
    b = fogged(lit(P, N, normalize(N-n1.xyz*.16-n2.xyz*.18), N, uHc*(.85+.35*n1.w+.2*n2.w), .5, .03, vec3(.5,.2,.15), 1., .6, .22), P); } }
  o = vec4(mix(b, c*uPcol*uOut, k), 400.); }`;

// ── カメラの仕上げ ──
SH.downF = HEAD + `in vec2 vU; out vec4 o; uniform sampler2D uS; uniform vec2 uD; void main(){ vec4 c = min(texture(uS,vU+uD*vec2(-1.,-1.)),30.)+min(texture(uS,vU+uD*vec2(1.,-1.)),30.)+min(texture(uS,vU+uD*vec2(-1.,1.)),30.)+min(texture(uS,vU+uD),30.); o = c*.25; }`;
SH.blurF = HEAD + `in vec2 vU; out vec4 o; uniform sampler2D uS; uniform vec2 uD; void main(){ vec4 c = texture(uS,vU)*.227; c += (texture(uS,vU+uD*1.385)+texture(uS,vU-uD*1.385))*.316; c += (texture(uS,vU+uD*3.23)+texture(uS,vU-uD*3.23))*.0703; o = c; }`;
SH.adF = HEAD + `out vec4 o; uniform sampler2D uS, uP; uniform vec3 uK; void main(){ float s = 0., w = 0.; for(int y=0;y<7;y++) for(int x=0;x<7;x++){ vec2 u = (vec2(x,y)+.5)/7.; float k = 1.2-length(u-.5); vec3 c = texture(uS,u).rgb; s += log(max(dot(c,vec3(.3,.55,.15)),1e-4))*k; w += k; } float l = exp(s/w), p = texelFetch(uP,ivec2(0),0).r; if(!(p > 0.)) p = l; o = vec4(mix(p,l,uK.x),0.,0.,1.); }`;
SH.compF = HEAD + `in vec2 vU; out vec4 o; uniform sampler2D uS, uB1, uB2, uAd; uniform vec4 uRes, uFx, uFx2, uFrm; uniform vec3 uTint; uniform float uT, uKey, uFoc;
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } vec2 h2(vec2 p){ return vec2(h1(p),h1(p+17.3)); }
vec3 drop(vec2 u, float s, float am){ vec2 g = u*s; g.y += uT*.05*(.5+h1(floor(g.xx))); vec2 i = floor(g), f = fract(g)-.5; vec2 r = h2(i); if(r.x > am) return vec3(0.); vec2 c = (r-.5)*.5, e = f-c; e.x *= 1.+.3*r.y; float rad = .10+.22*r.y*r.y, d = length(e); float m = smoothstep(rad,rad*.72,d); return vec3(-e/rad*m*.045, m); }
vec3 tone(vec3 x){ x *= .92; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){
  vec2 u = vU, a = vec2(uRes.x/uRes.y,1.), q = (u-.5)*a; float r2 = dot(q,q); u = .5+(u-.5)*(1.-.055+.10*r2*.55); // 広角レンズのゆがみ
  vec3 dr = vec3(0.); if(uFx.z > .01){ dr = drop(vU*a,5.,uFx.z*.65)+drop(vU*a+3.7,11.,uFx.z*.55); u += dr.xy; }
  vec2 ca = (vU-.5)*r2*.0062*(1.+uFx.w); vec4 g = texture(uS,u); vec3 c = vec3(texture(uS,u-ca).r, g.g, texture(uS,u+ca).b); vec2 px = uRes.zw;
  vec3 bl = (texture(uS,u+vec2(px.x,0.)).rgb+texture(uS,u-vec2(px.x,0.)).rgb+texture(uS,u+vec2(0.,px.y)).rgb+texture(uS,u-vec2(0.,px.y)).rgb)*.25; c = max(c+(c-min(bl,c*3.+.2))*.32, 0.);
  vec4 bd = texture(uB1,u); vec3 b1 = bd.rgb, b2 = texture(uB2,u).rgb; float dp = max(g.a,.05), coc = clamp(abs(1./uFoc-1./dp)*(dp<uFoc?1.5:2.6)-.12,0.,1.); if(dp > uFoc) coc *= 1.-smoothstep(.02,.30,(min(dp,30.)-bd.a)/max(min(dp,30.)-uFoc,.5)); // 手前の 人の 色が 後ろの ぼけに にじまないように coc = max(coc*.8, dr.z*.55); c = mix(c, b1, coc*.85);
  float ex = clamp(uKey/max(texelFetch(uAd,ivec2(0),0).r,.004), .25, 9.); c *= ex; vec3 bb = (b1*.30+b2*.70)*ex; c = mix(c, bb, .085) + max(bb-.9,0.)*.10;
  c *= uTint; c *= 1.-smoothstep(.16,1.05,r2)*.86; c = mix(c, vec3(dot(c,vec3(.3,.6,.1)))*vec3(1.05,.28,.22), uFx.x*smoothstep(.05,.7,r2)); // 痛み
  c = tone(c); c = pow(c, vec3(1./2.2)); c = mix(c, c*c*(3.-2.*c), .22);
  float n = h1(gl_FragCoord.xy+fract(uT)*vec2(91.7,53.1))-.5; c += n*(.050-.030*dot(c,vec3(.33)))*uFx2.y;
  if(uFrm.w > .004){ vec2 e = abs(vU-.5)*2./uFrm.xy; float d = pow(pow(e.x,5.)+pow(e.y,5.),.2); d = max(d, (e.x+e.y)*.66); c *= 1.-uFrm.w*smoothstep(1.,1.+uFrm.z,d); } // 内視鏡の ふち（かどを 落とした 四角）。速く 動く 間だけ
  o = vec4(mix(c, vec3(uFx2.z), uFx.y)*(1.-uFx2.x), 1.); }`;
