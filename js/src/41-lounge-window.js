  /* ---------- OBSERVATION LOUNGE: THE WINDOW (2.115, D104) ----------
     What the Lounge's window shows on an iPad with WebGL 2: stars streaming from dead ahead, and wonders that begin there
     as a point of light, pass by and fall behind. Everything is worked out on the graphics chip: no library, no image
     files. obShaders() is what the chip runs, obEngine() the journey and the drawing; js/src/34 owns the loop and the
     canvas, and keeps the older drawn window (sky()) for a browser without WebGL 2. docs/notes/lounge.md. */
  function obShaders() {
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler3D; precision highp samplerCube;
#define PI 3.14159265

/* safe forms: a power or root of a number a hair below zero is not a number, and Apple's chips say so (the galaxy's black squares) */
float pw(float x,float y){return pow(max(x,0.),y);}vec3 pw(vec3 x,vec3 y){return pow(max(x,0.),y);}
float rt(float x){return sqrt(max(x,0.));}vec3 rt(vec3 x){return sqrt(max(x,0.));}float sq(float x){return x*x;}
/* and the guard: an invalid pixel is dropped before the next frame, the glow or the picture can use it (tested by its bits: chips may skip isnan) */
bool bad(vec4 c){return any(equal(floatBitsToUint(c)&0x7f800000u,uvec4(0x7f800000u)));}
vec4 ok(vec4 c){return bad(c)?vec4(0,0,0,1):c;}vec3 ok(vec3 c){return bad(vec4(c,0.))?vec3(0):c;}
`;
const NOISE = `
uvec3 pcg3(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 h01(ivec3 p){return vec3(pcg3(uvec3(p)))/4294967295.;}
vec3 h11(ivec3 p){return h01(p)*2.-1.;}
float gn(vec3 x){ivec3 i=ivec3(floor(x));vec3 f=x-floor(x),u=f*f*f*(f*(f*6.-15.)+10.);
 #define G(a,b,c) dot(h11(i+ivec3(a,b,c)),f-vec3(a,b,c))
 return mix(mix(mix(G(0,0,0),G(1,0,0),u.x),mix(G(0,1,0),G(1,1,0),u.x),u.y),mix(mix(G(0,0,1),G(1,0,1),u.x),mix(G(0,1,1),G(1,1,1),u.x),u.y),u.z);}
float fbm(vec3 p,int o){float a=.5,s=0.;for(int i=0;i<o;i++){s+=a*gn(p);p=p*2.03+vec3(17.1,9.2,5.7);a*=.5;}return s;}
float rid(vec3 p,int o){float a=.5,s=0.,w=1.;for(int i=0;i<o;i++){float n=1.-abs(gn(p))*1.6;n=n*n*w;w=clamp(n*1.6,0.,1.);s+=a*n;p=p*2.05+vec3(3.1,11.7,7.3);a*=.5;}return s;}
`;
const CUBE = `uniform int uFace;uniform float uSeed;uniform vec2 uSize;out vec4 o;
vec3 fdir(){vec2 q=gl_FragCoord.xy/uSize*2.-1.;float s=q.x,t=q.y;
 return normalize(uFace==0?vec3(1,-t,-s):uFace==1?vec3(-1,-t,s):uFace==2?vec3(s,1,t):uFace==3?vec3(s,-1,-t):uFace==4?vec3(s,-t,1):vec3(-s,-t,-1));}
vec3 rotA(vec3 p,vec3 a,float t){float c=cos(t),s=sin(t);return p*c+cross(a,p)*s+a*dot(a,p)*(1.-c);}
`;
const RAY = `uniform vec2 uRes,uTan,uJit;out vec4 o;
vec3 ray(){vec2 q=(gl_FragCoord.xy+uJit)/uRes*2.-1.;return normalize(vec3(q*uTan,-1.));}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
const NEB = `uniform vec3 uSd;
const vec3 S0=vec3(1.7,1.15,-7.5),S1=vec3(-2.5,.8,-13.),S2=vec3(1.5,2.0,-18.5),NC=vec3(0,.3,-12.),NR=vec3(9.5,6.,13.);
const vec3 NB0=vec3(-10.,-6.5,-26.),NBS=vec3(20.,13.,28.);
float den(vec3 p,bool fine,float l){vec4 a=textureLod(uN,p*.052+uSd,0.);vec3 w=(a.rgb-.5);
 vec3 u=vec3(p.x,p.y*.42,p.z)*.105+w*.22+uSd.zxy;vec4 b=textureLod(uN,u,l-2.);
 float s=(a.r-.5)*1.7+(b.a-.45)*.75+(b.r-.5)*.5;
 float fl=smoothstep(.9,-3.1,p.y+(b.g-.5)*2.4);s+=fl*.62-.20;
 vec3 c0=(p-S0)*vec3(.8,.95,.7),c1=p-S1,c2=p-S2;s-=.75*exp(-dot(c0,c0)*.26)+.45*exp(-dot(c1,c1)*.4)+.5*exp(-dot(c2,c2)*.35);
 s-=.85*exp(-dot(p.xy,p.xy)*.75);s+=.05;                                       /* the way through */
 s-=1.3*smoothstep(.68,1.,length((p-NC)/NR));
 if(fine){vec4 c=textureLod(uN,p*.27+w*.6,l-.5),e=textureLod(uN,p*.71+(c.rgb-.5)*.16,l+.9);s+=(c.b-.52)*.46+(c.r-.5)*.42+(e.b-.52)*.24+(e.r-.5)*.22;s+=(textureLod(uN,p*1.9,l+2.3).r-.5)*.13;}
 return s;}
`;
return {
  tri: HEAD + `void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`,

  /* A tiling block of noise, 128 a side: the raw material for gas, dust, fine cloud and disk detail. */
  noise3: HEAD + `uniform float uZ;out vec4 o;` + NOISE + `
float pg(vec3 x,int P){ivec3 i=ivec3(floor(x));vec3 f=x-floor(x),u=f*f*f*(f*(f*6.-15.)+10.);
 #define H(a,b,c) dot(h11((i+ivec3(a,b,c))%P+P*7),f-vec3(a,b,c))
 return mix(mix(mix(H(0,0,0),H(1,0,0),u.x),mix(H(0,1,0),H(1,1,0),u.x),u.y),mix(mix(H(0,0,1),H(1,0,1),u.x),mix(H(0,1,1),H(1,1,1),u.x),u.y),u.z);}
float wl(vec3 x,int P){ivec3 i=ivec3(floor(x));vec3 f=x-floor(x);float m=9.;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++)for(int c=-1;c<2;c++){ivec3 k=ivec3(a,b,c);vec3 d=vec3(k)+h01((i+k+P)%P+P*3)-f;m=min(m,dot(d,d));}return 1.-rt(m);}
void main(){vec3 p=vec3(gl_FragCoord.xy/128.,uZ);float r=0.,a=.5,b=0.;int P=4;
 for(int k=0;k<5;k++){float n=pg(p*float(P),P);r+=a*n;float q=1.-abs(n)*1.7;b+=a*q*q;a*=.5;P*=2;}
 float g=pg(p*8.,8)*.65+pg(p*16.,16)*.35;
 float w=wl(p*5.,5)*.6+wl(p*10.,10)*.27+wl(p*20.,20)*.13;
 o=clamp(vec4(.5+r*.95,.5+g*.8,b*.95,w*1.25-.05),0.,1.);}`,

  /* The far sky: the Milky Way's band, its dust lanes and faint glows. a = how much of a star's light gets through. */
  sky: HEAD + NOISE + CUBE + `
void main(){vec3 d=fdir(),N=normalize(vec3(.28,.86,.42)),C=normalize(cross(N,vec3(.2,.1,1.)));
 float b=dot(d,N),core=pw(max(0.,dot(d,C)*.5+.5),5.);
 vec3 w=vec3(fbm(d*2.1+3.,4),fbm(d*2.1+31.,4),fbm(d*2.1+67.,4));
 float n=fbm(d*3.+w*1.3,6),n2=fbm(d*8.+w*2.,6),bb=b+w.x*.09;
 float wd=.13+.13*core,band=exp(-pw(abs(bb)/wd,1.45));
 float du=rid(d*3.6+w*1.8,7);
 float dust=smoothstep(.42,.86,du+n2*.35)*exp(-bb*bb/(.006+.012*core))*2.1+smoothstep(.1,.5,fbm(d*4.4-w,6)+.12)*exp(-bb*bb/.02)*.9;
 vec3 col=mix(vec3(.30,.37,.56),vec3(1.,.77,.52),smoothstep(.1,.9,core))*band*(.55+1.1*n+.7*n2+.75*core);
 float gr=gn(d*190.)*.5+gn(d*330.)*.5;col*=1.+1.1*gr*band;
 col=max(col,0.)*exp(-dust*vec3(1.1,1.5,2.));
 float hz=smoothstep(.18,.55,fbm(d*3.3+w*2.4+90.,6)+.12)*band;col+=hz*vec3(.42,.10,.16)*.35*exp(-dust);
 col+=vec3(.010,.014,.030)*(.7+n);
 o=vec4(max(col,0.)*.24,exp(-dust*1.2));}`,

  skyDraw: HEAD + RAY + `uniform samplerCube uSky;uniform mat3 uSkyR;uniform float uDim;
void main(){o=vec4(texture(uSky,uSkyR*ray()).rgb*uDim,1);}`,

  /* Far stars: points with real star colours. uLens bends their light round a black hole. */
  starV: HEAD + `layout(location=0)in vec4 aP;layout(location=1)in vec4 aC;uniform mat3 uSkyI;uniform vec2 uTan;uniform float uPx,uDim;uniform vec4 uLens;uniform samplerCube uSky;out vec4 vC;out float vS;
void main(){vec3 d=uSkyI*aP.xyz;float tr=textureLod(uSky,aP.xyz,2.).a;float mg=1.;
 if(uLens.w>0.){float cb=clamp(dot(d,uLens.xyz),-1.,1.),be=acos(cb),th=.5*(be+rt(be*be+4.*uLens.w));vec3 pr=normalize(d-uLens.xyz*cb);d=uLens.xyz*cos(th)+pr*sin(th);float e=rt(uLens.w);mg=smoothstep(e*1.12,e*1.4,th);}
 gl_Position=d.z<-.05?vec4(d.xy/uTan,0.,-d.z):vec4(9,9,9,1);
 float f=aP.w*uDim*tr*mg,s=(3.2+min(4.,rt(aP.w)*1.1))*uPx;gl_PointSize=s;vS=s/uPx;vC=vec4(aC.rgb,f);}`,
  starF: HEAD + `in vec4 vC;in float vS;out vec4 o;void main(){vec2 q=(gl_PointCoord-.5)*vS;float r=dot(q,q);float e=exp(-r*1.9)+.05*exp(-r*.35);o=vec4(vC.rgb*vC.a*e,0);}`,

  /* Near stars: real places in space, so they slide past with parallax; at warp each becomes a streak. */
  strV: HEAD + `layout(location=0)in vec4 aS;uniform vec3 uV,uU,uW;uniform float uS,uL,uLen,uPx,uWarp;uniform vec2 uTan,uRes;out vec2 vQ;out vec4 vC;
void main(){int k=gl_VertexID;vec2 q=vec2(k==1||k==2||k==4?1.:0.,k==2||k==4||k==5?1.:-1.);
 float a=mod(aS.x-uS+uL,2.*uL)-uL;vec3 L=uU*aS.y+uW*aS.z,A=uV*a+L,B=uV*(a+uLen*(.5+aS.w))+L;
 float zn=-.35;vQ=q;vC=vec4(0);gl_Position=vec4(9,9,9,1);
 if(A.z>zn&&B.z>zn)return;if(A.z>zn)A=mix(B,A,(zn-B.z)/(A.z-B.z));if(B.z>zn)B=mix(A,B,(zn-A.z)/(B.z-A.z));
 vec2 a2=A.xy/-A.z/uTan,b2=B.xy/-B.z/uTan,px=.5*uRes;vec2 dv=(b2-a2)*px;float ln=length(dv);vec2 t=ln>.01?dv/ln:vec2(1,0),n=vec2(-t.y,t.x);
 float dist=length(mix(A,B,.5)),wd=(1.5+min(2.4,7./dist)+uWarp*min(2.,9./dist))*uPx;
 vec2 P=mix(a2*px,b2*px,q.x)+t*(q.x*2.-1.)*wd+n*q.y*wd;vQ=vec2(ln<wd*2.?(q.x*2.-1.):(q.x*(ln+2.*wd)-wd)/ln*2.-1.,q.y);
 float ed=smoothstep(uL,uL*.7,abs(a)),h=fract(aS.w*7.31);vec3 c=mix(vec3(1.,.82,.64),vec3(.62,.76,1.),smoothstep(.15,.75,h));
 c=mix(c,mix(c,vec3(.62,.8,1.15),.55),uWarp);
 float en=ed*min(3.,16./dist)*(.25+1.3*aS.w*aS.w)/(1.+ln/(28.*uPx));vC=vec4(c*en,ln<wd*2.?0.:1.);gl_Position=vec4(P/px,0,1);}`,
  strF: HEAD + `in vec2 vQ;in vec4 vC;uniform float uGain;out vec4 o;void main(){float e;vec3 c=vC.rgb;if(vC.a<.5){e=exp(-dot(vQ,vQ)*4.5);}else{float x=vQ.x*.5+.5;e=exp(-vQ.y*vQ.y*4.5)*smoothstep(-.02,.10,x)*pw(max(0.,1.-x),.7);c*=mix(vec3(1.15,1.05,.95),vec3(.45,.6,1.25),x);}o=vec4(c*e*uGain,0);}`,

  /* ---- A living world ---- */
  lut: HEAD + `uniform vec3 uBR;out vec4 o;const float HR=.0045,HM=.0016,RT=1.028;
void main(){float mu=mix(-.32,.55,gl_FragCoord.x/512.),h=gl_FragCoord.y/64.*(RT-1.);float r=1.+h;vec2 p=vec2(0,r),d=vec2(rt(1.-mu*mu),mu);
 float b=dot(p,d),L=-b+rt(max(0.,b*b-r*r+RT*RT)),mh=-rt(max(0.,1.-1./(r*r)));vec3 od=vec3(0);float dt=L/64.;
 for(int i=0;i<64;i++){float q=max(0.,length(p+d*dt*(float(i)+.5))-1.);od+=vec3(exp(-q/HR),exp(-q/HM),max(0.,1.-abs(q-.0141)/.0085))*dt;}
 vec3 T=exp(-(uBR*od.x+vec3(14.)*od.y+vec3(2.3,5.6,.3)*od.z));
 o=vec4(T*smoothstep(mh-.006,mh+.006,mu),1);}`,
  terra: HEAD + NOISE + CUBE + `uniform int uKind;
void main(){vec3 d=fdir(),s=vec3(uSeed,uSeed*1.7,-uSeed);
 vec3 w=vec3(fbm(d*1.7+s,5),fbm(d*1.7+s+19.,5),fbm(d*1.7+s+47.,5));
 float c=fbm(d*1.9+s+w*1.05,10)+.10*fbm(d*9.+s,6)+.035;
 float land=smoothstep(-.004,.004,c),mt=rid(d*6.+s+w*2.,9)*smoothstep(.0,.16,c);
 float h=c>0.?.5+min(.5,c*.75+mt*mt*.42*smoothstep(.02,.2,c)):.5+max(-.5,c*1.6);
 float fine0=fbm(d*17.+s+w*2.,7);float lat=abs(d.y)+w.z*.16+gn(d*7.)*.05,dry=smoothstep(-.06,.20,fbm(d*2.6+s+77.+w,6)+.09-abs(lat-.36)*.8+fine0*.25),fine=fbm(d*34.+s,6);
 vec3 veg=mix(vec3(.030,.066,.018),vec3(.085,.105,.036),smoothstep(-.2,.25,fine+.3*gn(d*12.)));
 vec3 sand=mix(vec3(.36,.245,.135),vec3(.50,.37,.225),smoothstep(-.25,.25,fine+.5*gn(d*21.+w*4.)));
 vec3 A=mix(veg,sand,dry);A=mix(A,vec3(.15,.13,.085),smoothstep(.5,.72,lat)*.8);
 A=mix(A,vec3(.17,.14,.11)*(1.+fine),smoothstep(.62,.8,h));A=mix(A,vec3(.78,.82,.86),smoothstep(.80,.9,h+fine*.12+lat*.12));
 vec3 sea=mix(vec3(.0025,.011,.034),vec3(.005,.030,.062),smoothstep(-.16,.0,c+gn(d*9.)*.03));sea=mix(sea,vec3(.014,.085,.098),smoothstep(-.012,.0,c)*(1.-smoothstep(.5,.8,lat)));
 A=mix(sea,A,land);float ice=smoothstep(.83,.88,lat+fine*.12);A=mix(A,vec3(.70,.78,.85)*(1.+fine*.3),ice);
 float al=ice>.5?max(h,.5016):h;
 if(uKind>0){float n=fbm(d*3.+s+w*2.2,9),r=rid(d*5.+s+w*1.5,9),cr=0.;h=.52+.40*clamp(.5+c*1.1,0.,1.)*(.55+.6*r)+fine*.05;
  for(int k=0;k<4;k++){float F=5.*pw(1.9,float(k));vec3 q=d*F+s;ivec3 i=ivec3(floor(q));for(int x=0;x<27;x++){ivec3 e=i+ivec3(x%3-1,(x/3)%3-1,x/9-1);vec3 rr=h01(e+k*31);if(rr.x>.34)continue;float D=length(q-vec3(e)-rr)/(.16+.34*rr.y);cr+=(smoothstep(1.35,.98,D)*.55-smoothstep(1.,.45,D))*(1.-.18*float(k));}}
  if(uKind==1){A=mix(vec3(.23,.080,.030),vec3(.40,.205,.090),smoothstep(-.22,.24,n+fine*.4));A=mix(A,vec3(.075,.034,.024),smoothstep(.02,.26,-c+n*.4)*.85);A=mix(A,vec3(.82,.80,.78),smoothstep(.86,.90,abs(d.y)+n*.12));h+=cr*.10;A*=1.+cr*.16;}
  else if(uKind==2){float cx=pw(max(0.,1.-abs(gn(d*5.+w*3.+s))*7.),3.)+.7*pw(max(0.,1.-abs(gn(d*13.+w*4.+s))*7.),3.);A=mix(vec3(.13,.23,.33),vec3(.42,.50,.56),smoothstep(-.22,.2,n+fine*.3));A=mix(A,vec3(.20,.09,.055),clamp(cx,0.,1.)*.75);h+=cr*.05-cx*.06;}
  else{A=mix(vec3(.012,.010,.010),vec3(.070,.050,.040),smoothstep(-.2,.3,n+fine*.5));A=mix(A,vec3(.20,.14,.045),smoothstep(.16,.34,n)*.6);h+=cr*.05;}
  al=max(h,.503);}
 o=vec4(rt(max(A,0.)),al);}`,
  cloud: HEAD + NOISE + CUBE + `uniform int uKind;uniform float uCov;
void main(){vec3 d=fdir(),s=vec3(uSeed*2.3,-uSeed,uSeed*.7),q=d;
 for(int k=0;k<11;k++){vec3 r=h11(ivec3(k,int(uSeed*31.),5));r.y*=.75;vec3 a=normalize(r);float R=.10+.16*fract(r.z*7.7),x=acos(clamp(dot(d,a),-1.,1.))/R;q=rotA(q,a,(a.y>0.?1.:-1.)*3.6*exp(-x*x*1.4)/(.35+x));}
 vec3 w=vec3(fbm(q*2.2+s,5),fbm(q*2.2+s+13.,5),fbm(q*2.2+s+41.,5));
 float lat=q.y,cov=.09*cos(lat*13.)+.07*smoothstep(.45,.75,abs(lat))+.05+uCov+.36*fbm(q*1.6+s+3.,3);
 float f=fbm(vec3(q.x,q.y*1.7,q.z)*3.+s+w*1.5,10),g=rid(q*5.+w*3.+s,8);
 float c=smoothstep(.0,.40,f*1.05+cov+(g-.52)*.36);float wisp=smoothstep(.42,.95,rid(vec3(q.x,q.y*2.6,q.z)*3.3+w*2.4+s,9))*.30;
 float puff=smoothstep(.12,.40,fbm(d*30.+w*3.,6)+.8*fbm(q*4.+s+5.,4)-.04)*.5;
 c=clamp(max(c,wisp*(1.+uCov*2.))+puff*(1.-c)*.8*max(0.,1.+uCov*4.),0.,1.);
 /* where people would live: coasts and plains, in clusters */
 vec3 sL=vec3(uSeed,uSeed*1.7,-uSeed),wL=vec3(fbm(d*1.7+sL,5),fbm(d*1.7+sL+19.,5),fbm(d*1.7+sL+47.,5));
 float L=fbm(d*1.9+sL+wL*1.05,10)+.10*fbm(d*9.+sL,6)+.035;
 float pop=smoothstep(.001,.02,L)*(1.-smoothstep(.03,.2,L)*.75)*smoothstep(-.25,.2,fbm(d*5.+sL+9.,5))*(1.-smoothstep(.55,.72,abs(d.y)));
 float ct=0.;for(int k=0;k<3;k++){float F=95.*pw(1.8,float(k));vec3 p=d*F;ivec3 i=ivec3(floor(p));for(int x=0;x<8;x++){ivec3 e=i+ivec3(x&1,(x>>1)&1,(x>>2)&1);vec3 r=h01(e+k*101);vec3 v=p-vec3(e)-(r-.5)*.8;ct+=step(.62,r.x)*r.y*exp(-dot(v,v)*(24.-6.*float(k)))*(1.4-.35*float(k));}}
 float road=pw(max(0.,1.-abs(gn(d*38.+wL*3.))*5.),6.)*.35+pw(max(0.,1.-abs(gn(d*71.))*5.),6.)*.2;
 float gl=clamp(pop*(ct*1.1+road*.6),0.,1.);if(uKind==3){float k=max(0.,1.-abs(gn(d*7.+wL*4.))*6.5),k2=max(0.,1.-abs(gn(d*19.+wL*5.))*6.);gl=clamp((k*k*.9+k2*k2*k2*.6)*smoothstep(-.10,.22,fbm(d*3.+sL,6)+.04),0.,1.);}else if(uKind>0)gl=0.;
 o=vec4(c,gl,f*.5+.5,1);}`,
  orbit: HEAD + RAY + `uniform vec3 uC,uSun,uPole;uniform mat3 uRot;uniform float uT,uAur,uFade;uniform samplerCube uSurf,uCloud;uniform sampler2D uLut;uniform sampler3D uN;
uniform vec3 uBR,uGlow,uClo;
#define BR uBR
const float HR=.0045,HM=.0016,RT=1.028,E=11.;const vec3 BO=vec3(2.3,5.6,.3);const float BM=12.;
vec3 sunT(float h,float mu){return texture(uLut,vec2((clamp(mu,-.318,.548)+.32)/.87,clamp(h/(RT-1.),.008,.992))).rgb;}
vec3 ry(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x);}
float nl_;
float cl(vec3 s,float lod){vec3 q=ry(s,uT*.0035);q+=(textureLod(uN,q*1.1+uT*.0016,1.).rgb-.5)*.035;float c=textureLod(uCloud,q,lod).r;float n=textureLod(uN,q*7.,nl_).r*.5+textureLod(uN,q*23.+.3,nl_).r*.32+textureLod(uN,q*71.,nl_).r*.18;
 float e=(.55-n)*1.5;return smoothstep(0.,.92,(c-max(0.,e)*(1.-c*.72))/(1.-min(.6,max(0.,e)))+max(0.,-e)*.34*smoothstep(.05,.3,c));}
/* aurora: light standing on the night side's horizon, and ribbons of it seen from above */
vec3 aur(vec3 ro,vec3 rd,float b,bool hit,float t1){if(uAur<=0.)return vec3(0);vec3 p=ro-rd*b,n;float r=length(p),h=0.;if(hit){n=ro+rd*t1;}else{if(b>0.||r>1.3)return vec3(0);n=p/r;h=(r-1.)/.070;}
  float an=acos(clamp(dot(n,uPole),-1.,1.)),wv=textureLod(uN,n*.55+vec3(0,uT*.0045,0),2.).g-.5,dk=smoothstep(-.02,-.22,dot(n,uSun));vec3 au=vec3(0);
  /* rays standing on the horizon: the same n all the way up, so they come out upright */
  float big=smoothstep(.36,.62,textureLod(uN,n*.9+vec3(uT*.0060,0,.3),.5).r),fine=textureLod(uN,n*5.+vec3(uT*.010,.2,0),.5).g,ray=(.25+1.5*big)*(.35+1.5*fine*fine)*(.7+.6*textureLod(uN,n*17.+uT*.014,.5).r);
  float tall=.40+1.5*big*textureLod(uN,n*3.1+.7,.5).g,win=smoothstep(.80,.42,an+wv*.5),lo=hit?exp(-max(0.,dot(n,-rd))/.075):1.;
  float hb=hit?.16:h;au+=win*lo*ray*(vec3(.06,1.,.40)*smoothstep(-.05,.20,hb)*exp(-max(0.,hb-.16)*3.6/tall)+vec3(.62,.10,.50)*.42*smoothstep(.15,.7,hb)*exp(-hb*1.9/tall));
  /* ribbons lying across the dark ground */
  if(hit){float f1=(an-.40-wv*.55)/.020,f2=(an-.52-wv*.75)/.034,sp=.2+1.6*fine*fine;au+=vec3(.06,1.,.42)*(exp(-abs(f1)*1.3)*1.1+exp(-abs(f2)*1.2)*.6)*sp*(.3+big)*(1.-lo);}
 return au*dk*.40*uAur;}
void main(){vec3 rd=ray(),ro=-uC;float b=dot(ro,rd);vec3 pp=ro-rd*b;float d2=dot(pp,pp),da=RT*RT-d2,cs=dot(rd,uSun);
 vec3 disc=vec3(1.,.93,.82)*(260.*smoothstep(.99988,.99993,cs)+.9*pw(max(cs,0.),900.)+.10*pw(max(cs,0.),60.));
 if(da<=0.||b>0.){o=vec4(disc+aur(ro,rd,b,false,0.),1);return;}
 float dg=1.-d2,sa=rt(da),t0=-b-sa,t1=-b+sa;bool hit=dg>0.;if(hit)t1=-b-rt(dg);
 float j=ign(gl_FragCoord.xy),dt=(t1-t0)/18.;vec3 od=vec3(0),ins=vec3(0),Tv=vec3(1);
 float pr=.0597*(1.+cs*cs),g=.78,pm=.0796*(1.-g*g)/pw(1.+g*g-2.*g*cs,1.5);
 for(int i=0;i<18;i++){vec3 p=ro+rd*(t0+dt*(float(i)+j));float r=length(p),h=max(0.,r-1.);vec3 q=vec3(exp(-h/HR),exp(-h/HM),max(0.,1.-abs(h-.0141)/.0085))*dt;
  od+=q*.5;Tv=exp(-(BR*od.x+BM*1.1*od.y+BO*od.z));od+=q*.5;vec3 S=sunT(h,dot(p,uSun)/r);ins+=Tv*S*(BR*q.x*(pr+.018)+BM*q.y*pm);}
 Tv=exp(-(BR*od.x+BM*1.1*od.y+BO*od.z));vec3 col=ins*E;
 if(hit){vec3 n=ro+rd*t1,s=uRot*n,S=uRot*uSun,V=uRot*-rd;float px=t1*2.*uTan.y/uRes.y,gz=max(.12,dot(n,-rd)),lod=clamp(log2(px/gz/.0016),0.,9.);nl_=max(0.,log2(px/gz*128.*24.));
  vec4 a=textureLod(uSurf,s,lod);vec3 tx=normalize(cross(vec3(.01,1,.02),s)),ty=cross(s,tx);float e=.0016*exp2(lod);
  float hx=textureLod(uSurf,normalize(s+tx*e),lod).a-a.a,hy=textureLod(uSurf,normalize(s+ty*e),lod).a-a.a;
  float w=smoothstep(.5015,.4985,a.a),dn=textureLod(uN,s*23.,nl_).r-.5+.6*(textureLod(uN,s*67.,nl_).r-.5);
  vec3 N=normalize(s-(tx*hx+ty*hy)/e*.055*(1.-w)),alb=a.rgb*a.rgb*(1.+dn*.9*(1.-w));
  float mu=dot(s,S),nl=max(0.,dot(N,S))*smoothstep(-.08,.05,mu+.03);vec3 St=sunT(0.,mu),amb=vec3(.035,.06,.11)*smoothstep(-.12,.25,mu)*E*.42;
  vec3 so=(S-s*mu)/max(.25,mu+.12)*.0045;float c=cl(s,lod),sh=1.-.72*cl(normalize(s+so),lod+1.)*smoothstep(-.02,.1,mu);
  vec3 L=St*E/PI;vec3 su=alb*(L*nl*sh+amb);
  vec3 H=normalize(S+V);float nh=max(0.,dot(normalize(s+tx*dn*.02+ty*(textureLod(uN,s*29.+.3,nl_).r-.5)*.02),H)),fr=.02+.6*pw(1.-max(0.,dot(V,H)),5.);
  su+=w*sh*L*fr*(pw(nh,420.)*46.+pw(nh,60.)*6.)*smoothstep(-.02,.06,mu);
  su+=w*vec3(.02,.045,.08)*pw(1.-gz,3.)*smoothstep(-.08,.3,mu)*2.;
  float ni=smoothstep(-.03,-.17,mu),tw=.75+.5*textureLod(uN,s*150.,nl_).g;float ct=textureLod(uCloud,s,lod).g;su+=ni*(ct*ct*2.6+ct*.16)*tw*uGlow*1.5;
  float cx=cl(normalize(s+tx*.004),lod)-c,cy=cl(normalize(s+ty*.004),lod)-c;vec3 cN=normalize(s-(tx*cx+ty*cy)*1.5);
  float cnl=max(0.,dot(cN,S)*.75+mu*.25+.03);vec3 cc3=uClo*(sunT(.004,mu)*E/PI*cnl*(.72+.28*(1.-c))+amb*1.25)+ni*ct*uGlow*.10+vec3(.0016,.0022,.004);
  su=mix(su,cc3,smoothstep(.02,.95,c)*.96);
  col+=su*Tv;}
 else col+=disc*Tv;
 col+=aur(ro,rd,b,hit,t1);
 o=vec4(col*uFade,mix(1.,hit?0.:dot(Tv,vec3(.333)),uFade));}`,

  /* ---- A ringed giant ---- */
  giant: HEAD + NOISE + CUBE + `uniform int uPal;
vec3 crl(vec3 p,float f,float s){vec3 q=p*f+s;float e=.01,n=gn(q);vec3 g=vec3(gn(q+vec3(e,0,0)),gn(q+vec3(0,e,0)),gn(q+vec3(0,0,e)))-n;return cross(p,g/e);}
void main(){vec3 d=fdir(),p=d;float y0=d.y;
 vec3 sp=normalize(vec3(-.35,-.36,.86));vec3 df=d-sp;df.y*=1.9;float sr=length(df)/.19;p=rotA(p,sp,3.4*exp(-sr*sr*1.1));
 for(int k=0;k<4;k++){vec3 s=vec3(p.x,p.y*2.4,p.z);float sw=.25+2.6*abs(gn(vec3(0,p.y*8.,uSeed)));vec3 dp=crl(s,4.,uSeed)*.010+crl(s,10.,uSeed+9.)*.013*sw+crl(s,24.,uSeed+5.)*.0065*sw;dp.y*=.62;p=normalize(p+dp);}
 float y=p.y;float b1=fbm(vec3(uSeed,y*7.5,1.7),6)*1.25,b2=fbm(vec3(4.,y*24.,uSeed),5)*1.15,st=fbm(vec3(p.x*3.,y*46.,p.z*3.)+uSeed,6),fi=fbm(vec3(p.x*14.,y*60.,p.z*14.),5);
 vec3 A,B,C,D;if(uPal==0){A=vec3(.86,.72,.50);B=vec3(.62,.40,.22);C=vec3(.95,.88,.74);D=vec3(.36,.22,.15);}else if(uPal==1){A=vec3(.42,.64,.72);B=vec3(.18,.36,.52);C=vec3(.78,.90,.92);D=vec3(.10,.20,.36);}else{A=vec3(.66,.40,.36);B=vec3(.42,.17,.22);C=vec3(.86,.68,.58);D=vec3(.20,.09,.19);}
 vec3 c=mix(A,B,smoothstep(-.12,.22,b1+st*.25));c=mix(c,C,smoothstep(.02,.26,b2+st*.4)*.8);c=mix(c,D,smoothstep(.06,.30,-b1+fi*.3+st*.3)*.62);c*=1.+st*.55+fi*.4;
 float pole=smoothstep(.62,.95,abs(y0));c=mix(c,mix(D,vec3(.26,.31,.38),.55)*(1.+st),pole*.7);
 float ov=exp(-pw(sr*1.05,4.));c=mix(c,mix(B*1.15,D,.3+fi)*vec3(1.2,.86,.72),ov*.75);c=mix(c,C,smoothstep(.25,0.,abs(sr-1.25))*.45);
 o=vec4(rt(clamp(c,0.,1.)),1);}`,
  ring: HEAD + NOISE + `uniform float uSeed;out vec4 o;void main(){float x=gl_FragCoord.x/2048.;
 float n=gn(vec3(x*30.,1.,uSeed))*.5+gn(vec3(x*90.,2.,uSeed))*.4+gn(vec3(x*260.,3.,uSeed))*.35+gn(vec3(x*700.,4.,uSeed))*.3;
 #define SM(a,b) smoothstep(a,b,x)
 float d=SM(.0,.05)*(1.-SM(.19,.21))*(.16+.16*n)+SM(.19,.23)*(1.-SM(.585,.592))*(.86+.40*n)+SM(.585,.60)*(1.-SM(.63,.645))*(.07+.1*max(n,0.))+SM(.64,.648)*(1.-SM(.925,.932))*(.58+.34*n)+exp(-sq((x-.968)/.0035))*.4;
 d*=1.-.93*exp(-sq((x-.862)/.0045));d*=1.-.7*exp(-sq((x-.40)/.0028));d*=1.-.6*exp(-sq((x-.30)/.002));
 vec3 c=mix(vec3(.60,.50,.39),vec3(.93,.85,.73),smoothstep(-.3,.5,n+SM(.2,.45)-.6*SM(.6,.9)));o=vec4(rt(c),clamp(d,0.,.985));}`,
  saturn: HEAD + NOISE + RAY + `uniform vec3 uC,uSun,uNr,uM1,uM2;uniform vec2 uMr;uniform mat3 uRot;uniform vec3 uTint;uniform samplerCube uSurf;uniform sampler2D uRing;
const float R0=1.24,R1=2.36,E=5.2;
uniform float uT,uFade;
vec4 rgl(float r,float l){return textureLod(uRing,vec2((r-R0)/(R1-R0),.5),l)*step(R0,r)*step(r,R1);}
#define rg(r) rgl(r,1.5)
vec3 rty(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x);}
/* the bands stream past each other, each at its own speed: two copies in turn, so the pattern never tangles */
vec3 flow(vec3 q,float l){float w=sin(q.y*23.)*.6+sin(q.y*41.+1.)*.4,f=fract(uT*.022),g=fract(uT*.022+.5);return mix(textureLod(uSurf,rty(q,w*(g-.5)*.34),l).rgb,textureLod(uSurf,rty(q,w*(f-.5)*.34),l).rgb,1.-abs(2.*f-1.));}
float shS(vec3 p,vec3 c,float R,float sf){vec3 q=c-p;float b=dot(q,uSun);if(b<0.)return 1.;float d=rt(max(0.,dot(q,q)-b*b));return smoothstep(R-sf*b,R+sf*b,d);}
vec3 moon(vec3 p,vec3 c,float R,vec3 al,float s){vec3 n=(p-c)/R,q=n*2.6+s;float e=.02;float h=fbm(q,6)+.5*rid(q*1.7,5);vec3 g=vec3(fbm(q+vec3(e,0,0),6)+.5*rid((q+vec3(e,0,0))*1.7,5),fbm(q+vec3(0,e,0),6)+.5*rid((q+vec3(0,e,0))*1.7,5),fbm(q+vec3(0,0,e),6)+.5*rid((q+vec3(0,0,e))*1.7,5))-h;
 vec3 N=normalize(n-(g-n*dot(g,n))/e*.09);return al*(.75+.7*h)*(max(0.,dot(N,uSun))*smoothstep(-.05,.12,dot(n,uSun))*shS(p,uC,1.,.01)*E/PI*1.1+uTint*.02*max(0.,dot(N,normalize(uC-c))));}
void main(){vec3 rd=ray(),ro=-uC;float px=2.*uTan.y/uRes.y,b=dot(ro,rd),dm=length(ro-rd*b),cov=b<0.?clamp((1.-dm)/(px*-b)+.5,0.,1.):0.;
 vec3 pc=vec3(0);float tp=1e9;
 if(cov>0.){tp=-b-rt(max(0.,1.-dm*dm));vec3 n=normalize(ro+rd*tp),q=uRot*n;float mu=dot(n,uSun),nv=max(0.,dot(n,-rd));vec3 a=flow(q,clamp(log2(px*tp/max(.15,nv)/.0016),0.,8.));a*=a;
  float dn=dot(uSun,uNr),k=-dot(n,uNr)/dn,sh=1.;if(k>0.){float r=length(n+uSun*k);sh=1.-.93*rg(r).a;}
  sh*=shS(n+uC,uM1,uMr.x,.02)*shS(n+uC,uM2,uMr.y,.02);
  float li=smoothstep(-.10,1.,mu);li=li*li*.35+max(0.,mu)*.72;vec3 tw=mix(vec3(1.25,.62,.34),vec3(1),smoothstep(-.06,.30,mu));
  pc=a*tw*li*sh*E/PI*(.42+.62*pw(nv,.42));
  /* light the rings throw back on the night side */
  float up=dot(n,uNr)*sign(dn);pc+=a*vec3(1.,.88,.7)*.035*smoothstep(0.,.6,up)*(1.-smoothstep(0.,.3,mu));
  pc+=uTint*pw(1.-nv,3.5)*max(0.,mu+.12)*.42*sh;}
 float T=1.-cov;vec3 col=pc*cov;
 float dr=dot(rd,uNr),tr=-dot(ro,uNr)/dr;
 if(tr>0.){vec3 p=ro+rd*tr;float r=length(p);vec4 g=rgl(r,clamp(log2(px*tr/max(.06,abs(dr))*1830.)-.5,0.,10.));if(g.a>0.){float al=1.-pw(1.-g.a,1./max(.18,abs(dr))*.45);vec3 rc=g.rgb*g.rgb;
   float sm=sign(dot(uSun,uNr))*sign(dot(ro,uNr)),ph=.5+.5*dot(-rd,uSun);float lit=sm>0.?(.55+.5*ph)*g.a:g.a*(1.-g.a)*1.5+.04;lit*=1.+.12*(ign(floor(gl_FragCoord.xy))-.5);
   float bs=dot(p,uSun),ds=rt(max(0.,dot(p,p)-bs*bs)),sh=bs>0.?1.:smoothstep(.985,1.02,ds);sh*=shS(p+uC,uM1,uMr.x,.02)*shS(p+uC,uM2,uMr.y,.02);
   vec3 rl=rc*lit*sh*E/PI*.50*vec3(1.,.93,.84)+rc*g.a*uTint*.003;if(tr<tp||cov<1.){float front=tr<tp?1.:1.-cov;col=mix(col,rl,al*front);T*=1.-al*front;}}}
 for(int i=0;i<2;i++){vec3 c=i==0?uM1:uM2;float R=i==0?uMr.x:uMr.y;vec3 m=-c;float mb=dot(m,rd),md=dot(m,m)-mb*mb,q=mb<0.?clamp((R-rt(max(0.,md)))/(px*-mb)+.5,0.,1.):0.;if(q>0.){float tm=-mb-rt(max(0.,R*R-md));if(tm<tp||cov<.5){float ro2=tr>0.&&tr<tm?rg(length(ro+rd*tr)).a:0.;q*=1.-ro2;col=mix(col,moon(rd*tm,c,R,i==0?vec3(.62,.60,.57):vec3(.50,.40,.30),float(i)*9.),q);T*=1.-q;}}}
 o=vec4(col*uFade,mix(1.,T,uFade));}`,

  /* ---- A stellar nursery, marched through ---- */
  nshade: HEAD + `uniform sampler3D uN;uniform float uZ;out vec4 o;` + NEB + `
float sh(vec3 p,vec3 S){vec3 d=S-p;float L=length(d),t=0.;d/=L;L=min(L,4.5);for(int i=0;i<16;i++){float x=(float(i)+.5)/16.;t+=max(0.,den(p+d*L*x*x,i<6,0.)-.05)*L*x*.125;}return exp(-t*7.);}
void main(){vec3 p=vec3(gl_FragCoord.xy/vec2(96,64),uZ)*NBS+NB0;o=vec4(sh(p,S0),sh(p,S1),sh(p,S2),1);}`,
  nebula: HEAD + RAY + `uniform sampler3D uN,uShd;uniform sampler2D uPrev;uniform float uK,uJ,uFade;uniform vec3 uO;uniform int uPal;
${NEB}void main(){vec3 rd=ray();float n=fract(ign(gl_FragCoord.xy)+uJ);vec3 col=vec3(0),T=vec3(1),T0=vec3(1),T1=vec3(1),T2=vec3(1);
 float d0=dot(S0-uO,rd),d1=dot(S1-uO,rd),d2=dot(S2-uO,rd);
 vec3 ha=uPal==0?vec3(1.,.27,.24):uPal==1?vec3(1.,.50,.18):vec3(.70,.32,1.),oi=uPal==0?vec3(.16,.66,.80):uPal==1?vec3(.12,.58,.86):vec3(.16,.82,.62),du=uPal==0?vec3(.62,.42,.30):vec3(.60,.46,.34);
 vec3 eo=(uO-NC)/NR,ed=rd/NR;float A=dot(ed,ed),B=dot(eo,ed),C=dot(eo,eo)-1.,D=B*B-A*C;
 if(D>0.){float q=rt(D),t=max(.25,(-B-q)/A),t1=(-B+q)/A;
 for(int i=0;i<64;i++){if(t>t1)break;float st=min(.075+.024*t,.80);vec3 p=uO+rd*(t+st*n);float l=log2(st*128.*.36)-.6,s=den(p,true,l),z=t+st;
  float dust=smoothstep(.10,.27,s),gas=smoothstep(-.13,.17,s),nr=smoothstep(.3,2.6,t);gas*=gas*(1.-dust*.6)*nr;dust*=smoothstep(.2,1.3,t);
  vec3 a=p-S0,b=p-S1,c=p-S2;float i0=2.9/(.35+dot(a,a)),i1=2.1/(.4+dot(b,b)),i2=2.3/(.4+dot(c,c));
  vec3 em=vec3(0),ex=vec3(0);if(gas+dust>.004){vec3 S=texture(uShd,(p-NB0)/NBS).rgb;i0*=S.r;i1*=S.g;i2*=S.b;float I=i0+i1+i2,ion=smoothstep(.12,1.1,I),rim=dust*(1.-smoothstep(.24,.44,s));
   em=gas*(ha*(.003+.15*I)*(1.-.65*ion)+oi*ion*I*.13)+rim*(ha*.45+vec3(1.,.60,.26))*I*.95+dust*du*I*.16+gas*vec3(.001,.0015,.005);
   ex=(gas*.05+dust*8.5)*vec3(.80,1.,1.22);}
  float ev=1.-smoothstep(.45,1.,length((p-NC)/NR)),hz=textureLod(uN,p*.06+.5+uSd,0.).r*.8+textureLod(uN,p*.19,l-1.).b*.5;hz*=hz*ev;
  em+=(1.-dust)*nr*hz*(oi*.078/(1.+dot(a,a)*.36)+oi*.06/(1.+dot(c,c)*.4)+mix(oi,vec3(.35,.42,1.),.6)*.009/(1.+dot(a,a)*.06)+vec3(1.,.6,.4)*.04/(1.+dot(b,b)*.6));
  {vec3 tr=exp(-ex*st);col+=T*em*st*(1.-.5*(1.-tr));T*=tr;}
  if(d0>t&&d0<=z)T0=T;if(d1>t&&d1<=z)T1=T;if(d2>t&&d2<=z)T2=T;if(d0>z)T0=T;if(d1>z)T1=T;if(d2>z)T2=T;t=z;if(max(T.r,max(T.g,T.b))<.012)break;}}
 #define ST(S,TT,I,C) {vec3 v=normalize(S-uO);float c=max(0.,dot(v,rd)),q=(1.-c)*2.;float dl=length(S-uO),k=I*min(1.,60./(dl*dl)+.06);if(dot(S-uO,rd)>0.)col+=TT*C*k*(1.2e-5/(q+2.2e-6)+.010*exp(-q*260.));}
 ST(S0,T0,2.2,vec3(.72,.86,1.2)) ST(S0+vec3(.21,-.12,.1),T0,.8,vec3(.85,.93,1.1)) ST(S0+vec3(-.16,.19,.2),T0,.55,vec3(1.,.9,.8)) ST(S0+vec3(.07,.33,-.2),T0,.4,vec3(.8,.9,1.2)) ST(S1,T1,1.1,vec3(1.,.86,.66)) ST(S2,T2,.9,vec3(.75,.88,1.2))
 col=min(max(col,0.),60.);vec4 r=vec4(col*uFade,mix(1.,dot(T,vec3(.333)),uFade));o=mix(ok(texelFetch(uPrev,ivec2(gl_FragCoord.xy),0)),ok(r),uK);}`,

  /* ---- A black hole: each ray of light followed as gravity bends it ---- */
  hole: HEAD + NOISE + RAY + `uniform sampler3D uN;uniform sampler2D uPrev;uniform samplerCube uSky;uniform mat3 uB,uSkyR;uniform float uK,uJ,uT,uFade,uE2;uniform vec3 uC;
vec3 starsD(vec3 d){vec3 c=vec3(0);for(int k=0;k<2;k++){vec3 p=d*(38.+44.*float(k));ivec3 i=ivec3(floor(p));vec3 r=h01(i+k*77),v=p-vec3(i)-.2-.6*r;v-=d*dot(v,d);c+=step(.90,r.z)*exp(-dot(v,v)*420.)*mix(vec3(1.,.8,.6),vec3(.7,.83,1.),r.x)*(.15+1.6*r.y*r.y);}return c;}
float wy(vec3 p){float r=length(p.xz),a=uT*.24-r*.42;return smoothstep(2.6,5.5,r)*(r-2.)*.062*(p.z*cos(a)+p.x*sin(a))/max(r,.1);}   /* the disk ripples */
vec4 disk(vec3 p,vec3 v){float r=length(p.xz);if(r<2.6||r>12.5)return vec4(0);float ph=atan(p.z,p.x),om=2.9/pw(r,1.5);vec2 a=vec2(0);
 for(int k=0;k<2;k++){float f=fract(uT*.055+.5*float(k)),A=ph-om*(f-.5)*18.18,w=1.-abs(2.*f-1.),cA=cos(A),sA=sin(A);float n=textureLod(uN,vec3(cA*r*.055,r*.21,sA*r*.055)+.1,0.).r*.55+textureLod(uN,vec3(cA*r*.13,r*.63,sA*r*.13),0.).r*.45,m=textureLod(uN,vec3(cA*.35,r*1.7,sA*.35),.5).r;a+=vec2(n*.72+m*.28,1.)*w;}
 float n=a.x/a.y,in_=smoothstep(2.6,3.25,r),ou=1.-smoothstep(6.2,12.3,r+(n-.5)*4.);
 float arm=pw(.5+.5*cos(ph+4.6*log(r)-uT*.42),7.)*smoothstep(3.,5.,r),spot=0.;      /* matter spiralling in, and hot knots racing round with their tails */
 for(int k=0;k<4;k++){float rk=3.25+.95*float(k),u=mod(2.9/pw(rk,1.5)*uT+float(k)*1.9-ph,6.2832);spot+=exp(-(r-rk)*(r-rk)*14.)*(exp(-u*1.5)+exp(-(6.2832-u)*9.))*(.55+.45*sin(uT*(.31+.13*float(k))+float(k)*2.));}
 float de=smoothstep(.34,.63,n+.10*(1.-r/12.)+arm*.16)*in_*ou;
 vec3 dir=normalize(vec3(-p.z,0,p.x));float be=.62/rt(max(1.2,r-1.)),g=1./(1.+dot(dir,v)*be*1.25);g=clamp(g,.45,1.9);
 float I=pw(3.1/r,2.1)*pw(g,3.2)*(1.-.55*smoothstep(3.6,2.6,r)),tm=pw(3.1/r,.62)*g+spot*.35+arm*.12;
 vec3 c=mix(vec3(1.,.22,.045),vec3(1.,.56,.22),smoothstep(.35,.72,tm));c=mix(c,vec3(1.,.87,.70),smoothstep(.72,1.2,tm));c=mix(c,vec3(.82,.90,1.12),smoothstep(1.25,1.75,tm));
 float fl=.85+.35*textureLod(uN,vec3(uT*.021,.3,.7),0.).r+.25*sin(uT*.9)*sin(uT*.37);
 return vec4(c*(I*3.1*(.12+1.75*de*de)*fl*(1.+arm*.9)+spot*g*g*g*1.5*in_),clamp(de*.96+.10*in_*ou+spot*.5,0.,.97));}
void main(){vec3 rd=ray();vec3 ro=uB*-uC,v=uB*rd;float b=dot(ro,v),cc=dot(ro,ro);vec3 col=vec3(0),pq=ro-v*b;float T=1.;
 vec3 hv=cross(ro,v);float h2=dot(hv,hv);float R=22.,dd=R*R-dot(pq,pq);vec3 p=ro;bool cap=false;
 if(dd>0.&&(cc<R*R||b<0.)){if(cc>R*R)p=ro+v*(-b-rt(dd));float jj=fract(ign(gl_FragCoord.xy)+uJ);
  for(int i=0;i<150;i++){float r2=dot(p,p),r=rt(r2);if(r<1.02){cap=true;break;}if(r>R*1.02&&dot(p,v)>0.)break;
   float dt=clamp((r-.75)*.115,.035,1.1);float py=p.y-wy(p);if(abs(py)<1.2&&r<13.)dt=min(dt,.10+abs(py)*.5);float rj=length(p.xz);if(rj<.8+abs(p.y)*.2)dt=min(dt,.30);if(i==0)dt*=.3+.7*jj;vec3 a=-1.5*h2*p/(r2*r2*r);vec3 v1=v+a*dt*.5,q=p+v1*dt;float r3=dot(q,q);v=normalize(v1-1.5*h2*q/(r3*r3*rt(r3))*dt*.5);
   float qy=q.y-wy(q);if(py*qy<0.){vec3 x=mix(p,q,py/(py-qy));vec4 k=disk(x,v);col+=T*k.rgb*k.a;T*=1.-k.a;}
   /* a thin glow above and below the disk */
   float rr=length(q.xz);if(rr>2.4&&rr<11.&&abs(qy)<.8)col+=T*vec3(1.,.42,.14)*exp(-qy*qy*9.)*pw(3./rr,2.6)*dt*.022;
   /* twin jets, knots of light running up them */
   float ay=abs(q.y);if(ay>1.1&&rr<1.+ay*.25){float wj=.11+.055*ay+.03*sin(ay*1.7-uT*1.6),kn=textureLod(uN,vec3(q.xz*.10,ay*.075-uT*.085),0.).r;col+=T*mix(vec3(.55,.72,1.1),vec3(.28,.36,1.),smoothstep(1.,14.,ay))*exp(-rr*rr/(wj*wj))*(.06+5.*pw(kn,4.2))*exp(-ay*.15)*smoothstep(1.1,2.2,ay)*dt*.55;}
   p=q;}}
 vec3 w=transpose(uB)*v;float th=acos(clamp(dot(rd,normalize(uC)),-1.,1.)),e=rt(uE2);
 if(!cap){vec3 sd=uSkyR*w;col+=T*(texture(uSky,sd).rgb+starsD(sd)*(1.-smoothstep(e*1.12,e*1.4,th)));}
 vec4 r=vec4(min(max(col,0.),60.),cap?0.:T);o=mix(ok(texelFetch(uPrev,ivec2(gl_FragCoord.xy),0)),ok(r),uK);}`,

  /* ---- A spiral galaxy ---- */
  galaxy: HEAD + RAY + `uniform sampler3D uN;uniform sampler2D uPrev;uniform mat3 uB;uniform float uK,uJ,uFade,uSpin;uniform vec3 uC;
void main(){vec3 rd=ray();vec3 ro=uB*-uC,v=uB*rd;vec3 col=vec3(0),T=vec3(1);float H=.34;if(abs(v.y)<1e-3)v.y=v.y<0.?-1e-3:1e-3;float a=(-H-ro.y)/v.y,b=(H-ro.y)/v.y,t0=min(a,b),t1=max(a,b);
 float sb=dot(ro,v);vec3 sp=ro-v*sb;float sd=4.8*4.8-dot(sp,sp);if(sd<=0.)t1=-1.;else{sd=rt(sd);t0=max(t0,-sb-sd);t1=min(t1,-sb+sd);}
 /* the bulge: an old, warm ball of stars, seen through whatever dust lies in front */
 float n=fract(ign(gl_FragCoord.xy)+uJ);t0=max(t0,0.);float lo=max(0.,log2(max(t0,.01)*2.*uTan.y/uRes.y*70.));
 if(t1>t0){float dt=(t1-t0)/34.;for(int i=0;i<34;i++){vec3 p=ro+v*(t0+dt*(float(i)+n));float r=length(p.xz);if(r>4.6)continue;float th=atan(p.z,p.x)+uSpin,ls=log(max(r,.12))*2.55;
   vec3 q=vec3(p.x*cos(uSpin)-p.z*sin(uSpin),p.y,p.x*sin(uSpin)+p.z*cos(uSpin));
   vec4 A=textureLod(uN,q*vec3(.17,.3,.17)+.2,0.),B=textureLod(uN,q*vec3(.55,.8,.55)+(A.rgb-.5)*.25,lo),C=textureLod(uN,q*vec3(1.7,1.6,1.7),lo+1.6);
   float wob=(A.r-.5)*2.2+(B.r-.5)*.9,ph=2.*(th-ls)+wob,arm=pw(.5+.5*cos(ph),4.2),arm2=pw(.5+.5*cos(ph*1.5+1.3),4.)*.35,dl=pw(.5+.5*cos(ph+.95),5.);
   float disc=exp(-r*.78)*smoothstep(4.6,3.2,r+(A.g-.5)*1.4),z=exp(-abs(p.y)/(.045+.02*r*.4)),zd=exp(-abs(p.y)/.030);
   float tex=.10+5.5*pw(B.r*.62+C.r*.38,3.)*(.35+1.3*textureLod(uN,q*4.7,lo+3.).r);
   float young=(arm+arm2)*disc*tex*smoothstep(.25,.9,r),old=exp(-r*1.0)*.55;
   float bl=exp(-dot(p*vec3(1.,1.45,1.),p*vec3(1.,1.45,1.))*11.)*6.+exp(-length(p*vec3(1.,1.6,1.))*4.6)*1.9;
   float hii=smoothstep(.66,.80,B.a*.55+C.a*.55)*arm*disc*smoothstep(.5,1.1,r);
   vec3 em=z*(vec3(.50,.68,1.15)*young*3.6+vec3(1.,.74,.48)*old*.95+vec3(1.,.22,.34)*hii*5.)+vec3(1.,.77,.48)*bl*.62;
   float fil=smoothstep(.40,.72,B.b*.5+C.b*.38+textureLod(uN,q*vec3(4.1,2.,4.1),lo+2.8).b*.2);float du=zd*disc*(dl*1.5+arm*.35+.12)*fil*smoothstep(.22,.55,r)*46.;
   col+=T*em*dt*2.3;T*=exp(-du*dt*vec3(.75,1.,1.4));}}
 col=min(max(col,0.),60.);vec4 r=vec4(col*uFade,mix(1.,dot(T,vec3(.333)),uFade));o=mix(ok(texelFetch(uPrev,ivec2(gl_FragCoord.xy),0)),ok(r),uK);}`,
  galV: HEAD + `layout(location=0)in vec4 aP;uniform mat3 uBI;uniform vec3 uC;uniform vec2 uTan;uniform float uPx,uSpin,uFade;out vec4 vC;void main(){float c=cos(uSpin),s=sin(uSpin);vec3 q=vec3(aP.x*c+aP.z*s,aP.y,-aP.x*s+aP.z*c);vec3 p=uBI*q+uC;gl_Position=p.z<-.1?vec4(p.xy/uTan,0.,-p.z):vec4(9,9,9,1);gl_PointSize=2.6*uPx;float nf=min(1.,9./max(.5,-p.z));float h=fract(aP.w*13.7);vC=vec4(h<.10?vec3(1.,.35,.45):h<.35?vec3(1.,.82,.6):vec3(.62,.78,1.15),aP.w*uFade*nf);}`,
  galF: HEAD + `in vec4 vC;out vec4 o;void main(){vec2 q=gl_PointCoord-.5;o=vec4(vC.rgb*vC.a*exp(-dot(q,q)*14.),0);}`,

  /* ---- the picture as a whole ---- */
  over: HEAD + `uniform sampler2D uA;uniform vec2 uRes;out vec4 o;void main(){o=texture(uA,gl_FragCoord.xy/uRes);}`,
  down: HEAD + `uniform sampler2D uA;uniform vec2 uRes;uniform float uFirst;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/uRes,e=.5/uRes;vec3 c=vec3(0);
 #define S(x,y,w) c+=min(ok(texture(uA,u+e*vec2(x,y)).rgb),vec3(uFirst>.5?24.:1e4))*w;
 S(-1,-1,.125)S(1,-1,.125)S(-1,1,.125)S(1,1,.125)S(0,0,.125)S(-2,0,.0625)S(2,0,.0625)S(0,-2,.0625)S(0,2,.0625)S(-2,-2,.03125)S(2,-2,.03125)S(-2,2,.03125)S(2,2,.03125)
 o=vec4(c,1);}`,
  up: HEAD + `uniform sampler2D uA;uniform vec2 uRes;uniform float uG;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/uRes,e=1./uRes;vec3 c=texture(uA,u).rgb*4.;c+=(texture(uA,u+vec2(e.x,0)).rgb+texture(uA,u-vec2(e.x,0)).rgb+texture(uA,u+vec2(0,e.y)).rgb+texture(uA,u-vec2(0,e.y)).rgb)*2.;c+=texture(uA,u+e).rgb+texture(uA,u-e).rgb+texture(uA,u+vec2(e.x,-e.y)).rgb+texture(uA,u+vec2(-e.x,e.y)).rgb;o=vec4(c/16.*uG,1);}`,
  final: HEAD + `uniform sampler2D uA,uB;uniform vec2 uRes;uniform float uExp,uBloom,uF,uSat;out vec4 o;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec2 u=gl_FragCoord.xy/uRes;vec3 c=mix(ok(texture(uA,u).rgb),ok(texture(uB,u).rgb),uBloom)*uExp;
 c*=1.-.30*smoothstep(.35,1.05,length((u-.5)*vec2(1.15,1.25))*1.25);
 if(uSat>0.){float l=dot(c,vec3(.25,.6,.15));c=max(vec3(0),mix(vec3(l),c,1.+uSat*.45));c*=pw(max(l,1e-4)/.35,uSat*.42);}
 c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pw(clamp(c,0.,1.),vec3(1./2.2));
 o=vec4(c+(fract(ign(gl_FragCoord.xy)+uF)-.5)/255.*1.6,1);}`
};
  }
  function obEngine(cv, opt) {
    var gl = cv.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
    if (!gl) return null;
    var hf = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
    var par = gl.getExtension("KHR_parallel_shader_compile");
    var HDR = hf ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];
    var SRC = obShaders(), P = {}, vao = gl.createVertexArray(), fbo = gl.createFramebuffer(), T = {}, jobs = [];
    var seedRand = 7; function rnd() { seedRand = (seedRand * 16807) % 2147483647; return (seedRand - 1) / 2147483646; }

    /* ---- programs: all started at once, each checked only when first used ---- */
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    function prog(name, vs, fs) { var p = gl.createProgram(), a = sh(gl.VERTEX_SHADER, SRC[vs]), b = sh(gl.FRAGMENT_SHADER, SRC[fs]); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); P[name] = { p: p, a: a, b: b, u: {}, ok: false }; }
    ["noise3", "sky", "skyDraw", "lut", "terra", "cloud", "orbit", "giant", "ring", "saturn", "nshade", "nebula", "hole", "galaxy", "over", "down", "up", "final"].forEach(function (n) { prog(n, "tri", n); });
    prog("star", "starV", "starF"); prog("streak", "strV", "strF"); prog("gal", "galV", "galF");
    function ready(n) { return P[n].ok || !par || gl.getProgramParameter(P[n].p, par.COMPLETION_STATUS_KHR); }
    var cur;
    function use(n) {
      var q = P[n];
      if (!q.ok) { if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw new Error(n + ": " + (gl.getShaderInfoLog(q.a) || "") + (gl.getShaderInfoLog(q.b) || "") + gl.getProgramInfoLog(q.p)); q.ok = true; }
      cur = q; gl.useProgram(q.p); q.unit = 0; return q;
    }
    function loc(n) { return n in cur.u ? cur.u[n] : (cur.u[n] = gl.getUniformLocation(cur.p, n)); }
    function f(n) { var l = loc(n), a = arguments; if (l) gl["uniform" + (a.length - 1) + "f"].apply(gl, [l].concat([].slice.call(a, 1))); }
    function v(n, a) { f.apply(null, [n].concat(a)); }
    function i(n, x) { var l = loc(n); if (l) gl.uniform1i(l, x); }
    function m(n, a) { var l = loc(n); if (l) gl.uniformMatrix3fv(l, false, a); }
    function tex(n, t, kind) { var l = loc(n); if (!l || !t) return; gl.activeTexture(gl.TEXTURE0 + cur.unit); gl.bindTexture(kind || gl.TEXTURE_2D, t); gl.uniform1i(l, cur.unit++); }
    function tri() { gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    function blend(a, b) { if (a == null) gl.disable(gl.BLEND); else { gl.enable(gl.BLEND); gl.blendFunc(a, b); } }

    /* ---- textures ---- */
    function par2(k, min, mag, wrap) { gl.texParameteri(k, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(k, gl.TEXTURE_MAG_FILTER, mag); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R].forEach(function (w) { gl.texParameteri(k, w, wrap); }); }
    function flat(w, h, fmt) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt || HDR[0], w, h); par2(gl.TEXTURE_2D, gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); return { t: t, w: w, h: h }; }
    function to(t) { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.t, 0); gl.viewport(0, 0, t.w, t.h); }
    /* A cube map drawn in tiles, one tile a job, so preparing a world never holds up a frame for long. */
    function cubeJobs(key, name, size, fmt, tiles, set) {
      var t, F = gl.TEXTURE_CUBE_MAP;
      for (var f6 = 0; f6 < 6; f6++) for (var ta = 0; ta < tiles; ta++) for (var tb = 0; tb < tiles; tb++) (function (fc, a, b) {
        jobs.push({ keep: name === "sky", p: name, fn: function () {
          if (!t) { t = gl.createTexture(); gl.bindTexture(F, t); gl.texStorage2D(F, Math.log2(size) + 1, fmt, size, size); par2(F, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); }
          gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + fc, t, 0);
          gl.viewport(0, 0, size, size); gl.enable(gl.SCISSOR_TEST); gl.scissor(a * size / tiles, b * size / tiles, size / tiles, size / tiles); blend();
          use(name); i("uFace", fc); f("uSize", size, size); if (set) set(); tri(); gl.disable(gl.SCISSOR_TEST);
          if (fc === 5 && a === tiles - 1 && b === tiles - 1) { gl.bindTexture(F, t); gl.generateMipmap(F); if (T[key]) gl.deleteTexture(T[key]); T[key] = t; }
        } });
      })(f6, ta, tb);
    }
    function noiseJobs() {
      var t, K = gl.TEXTURE_3D, N = 128;
      for (var z0 = 0; z0 < N; z0 += 8) (function (z) { jobs.push({ keep: true, p: "noise3", fn: function () {
        if (!t) { t = gl.createTexture(); gl.bindTexture(K, t); gl.texStorage3D(K, 8, gl.RGBA8, N, N, N); par2(K, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.REPEAT); }
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, N, N); blend(); use("noise3");
        for (var k = z; k < z + 8; k++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, 0, k); f("uZ", (k + .5) / N); tri(); }
        if (z + 8 >= N) { gl.bindTexture(K, t); gl.generateMipmap(K); T.noise = t; }
      } }); })(z0);
    }

    /* ---- stars ---- */
    function buf(data, attrs, inst) {
      var a = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      for (var k = 0; k < attrs; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, attrs * 16, k * 16); if (inst) gl.vertexAttribDivisor(k, 1); }
      return a;
    }
    function gauss() { return Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2832 * rnd()); }
    function unit(a) { var l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; }
    function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
    var NS = 15000, NN = 1700, NG = 26000, bands = unit([.28, .86, .42]);
    var bC = unit(cross(bands, [.2, .1, 1])), bD = cross(bands, bC);
    var far = [], cols = [[.62, .74, 1.15], [.78, .86, 1.08], [.95, .96, 1], [1, .92, .78], [1, .80, .56], [1, .64, .38]];
    for (var s0 = 0; s0 < NS; s0++) {
      var d; if (rnd() < .55) { var an = rnd() * 6.2832, hh = gauss() * .13; d = unit([0, 1, 2].map(function (q) { return bC[q] * Math.cos(an) + bD[q] * Math.sin(an) + bands[q] * hh; })); } else d = unit([gauss(), gauss(), gauss()]);
      var c0 = cols[Math.floor(Math.pow(rnd(), .85) * 6)], fl = Math.min(30, .055 / Math.pow(rnd() + .0004, .80));
      far.push(d[0], d[1], d[2], fl, c0[0], c0[1], c0[2], 0);
    }
    var starVao = buf(far, 2), near = [], L = 60;
    for (s0 = 0; s0 < NN; s0++) { var r0 = 2.2 + Math.pow(rnd(), .7) * 40, a0 = rnd() * 6.2832; near.push((rnd() * 2 - 1) * L, Math.cos(a0) * r0, Math.sin(a0) * r0, rnd()); }
    var nearVao = buf(near, 1, true), gs = [];
    for (s0 = 0; s0 < NG; s0++) { var gr = .12 - Math.log(1 - rnd() * .97) * .95; if (gr > 4.3) { s0--; continue; } var gt = rnd() < .75 ? Math.log(gr) * 2.55 + Math.floor(rnd() * 2) * Math.PI + gauss() * .33 : rnd() * 6.2832; gs.push(Math.cos(gt) * gr, gauss() * .03, Math.sin(gt) * gr, Math.pow(rnd(), 5) * .9 + .02); }
    var galVao = buf(gs, 1);

    /* ---- small matrix kit (column-major, as GLSL reads them) ---- */
    function basis(x, y, z) { return [x[0], x[1], x[2], y[0], y[1], y[2], z[0], z[1], z[2]]; }
    function flip(a) { return [a[0], a[3], a[6], a[1], a[4], a[7], a[2], a[5], a[8]]; }
    function mul(a, b) { var o = []; for (var c = 0; c < 3; c++) for (var r = 0; r < 3; r++) o.push(a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2]); return o; }
    function rot(ax, t) { ax = unit(ax); var c = Math.cos(t), s = Math.sin(t), k = 1 - c, x = ax[0], y = ax[1], z = ax[2]; return [c + x * x * k, y * x * k + z * s, z * x * k - y * s, x * y * k - z * s, c + y * y * k, z * y * k + x * s, x * z * k + y * s, y * z * k - x * s, c + z * z * k]; }
    function frameOf(n) { n = unit(n); var x = unit(cross(n, [.13, .1, 1])); return flip(basis(x, n, cross(x, n))); }   /* turns the world so n is up */
    var V = [0, 0, -1], W = unit(cross(V, [0, 1, 0])), U = cross(W, V);   /* the ship's heading: dead ahead, the middle of the glass */

    /* ---- the wonders. Each lies ahead, a little off the ship's line: `side` is how far off, `size` how big it is ---- */
    var KINDS = [
      { n: "CLASS M PLANET", br: [10.3, 24, 58.9], glow: [1, .6, .27], cl: [.93, .95, .98], cov: 0 },
      { n: "CLASS K PLANET · DESERT", br: [15, 10.5, 6.5], glow: [0, 0, 0], cl: [.95, .80, .66], cov: -.24 },
      { n: "CLASS P PLANET · GLACIATED", br: [5, 14, 38], glow: [0, 0, 0], cl: [.92, .96, 1], cov: -.13 },
      { n: "CLASS Y PLANET · VOLCANIC", br: [13, 8, 5], glow: [1.5, .34, .05], cl: [.42, .34, .30], cov: -.07 }];
    var ran = Math.random, e = {};   /* e: this encounter's own numbers */
    function rr(a, b) { return a + ran() * (b - a); }
    function pm() { return ran() < .5 ? -1 : 1; }
    var SC = {
      orbit: { as: "planet", size: 1, lead: .9, end: .1, wide: 1.9, wend: 1.1, exp: .80, bloom: .07, prep: function () {
        var sd = rr(1, 40), k = [0, 0, 1, 2, 3][Math.floor(ran() * 5)], K = KINDS[k], s = pm(); e = { kind: K, side: [s * rr(1.18, 1.32), -rr(.62, .82)], sun: unit([-s * rr(.75, .95), rr(.20, .38), k === 3 ? rr(-.85, -.55) : rr(-.60, .20)]), axis: unit([rr(-.4, .4), 1, rr(-.3, .3)]), lon: rr(0, 6), spin: rr(.016, .024) }; e.pole = unit([-e.sun[0] * .75, .62, rr(.05, .35)]); e.name = K.n;
        jobs.push({ p: "lut", fn: function () { var t = flat(512, 64); to(t); blend(); use("lut"); v("uBR", K.br); tri(); if (T.lut) gl.deleteTexture(T.lut); T.lut = t.t; } });
        cubeJobs("terra", "terra", 1024, gl.RGBA8, 4, function () { f("uSeed", sd); i("uKind", k); }); cubeJobs("cloud", "cloud", 1024, gl.RGBA8, 4, function () { f("uSeed", sd); f("uCov", K.cov); i("uKind", k); });
      }, draw: function (t, c, fade) {
        use("orbit"); view(); f("uFade", fade); v("uC", c); v("uSun", e.sun); v("uPole", e.pole); m("uRot", mul(rot([0, 1, 0], e.lon + t * e.spin), frameOf(e.axis))); f("uT", t); f("uAur", (e.kind.cov === 0 ? 1 : .5) * (.35 + .65 * smooth((5 - S.z) / 4)));
        v("uBR", e.kind.br); v("uGlow", e.kind.glow); v("uClo", e.kind.cl);
        tex("uSurf", T.terra, gl.TEXTURE_CUBE_MAP); tex("uCloud", T.cloud, gl.TEXTURE_CUBE_MAP); tex("uLut", T.lut); tex("uN", T.noise, gl.TEXTURE_3D); over(); tri();
      } },
      giant: { as: "giant", size: 2, lead: 2.6, end: -.9, wide: 1.9, wend: .4, exp: .66, bloom: .06, prep: function () {
        var sd = rr(1, 40), p = Math.floor(ran() * 3), s = pm(); e = { name: "GAS GIANT · RINGED", side: [s * rr(1.75, 2.0), -rr(.25, .45)], nr: unit([s * rr(.10, .30), .95, rr(.10, .26)]), sun: unit([-s * rr(.55, .9), rr(.30, .5), rr(.15, .6)]), pal: p, a: rr(0, 6), b: rr(0, 6) };
        cubeJobs("giant", "giant", 1024, gl.RGBA8, 4, function () { f("uSeed", sd); i("uPal", p); });
        jobs.push({ p: "ring", fn: function () { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 12, gl.RGBA8, 2048, 1); par2(gl.TEXTURE_2D, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); to({ t: t, w: 2048, h: 1 }); blend(); use("ring"); f("uSeed", sd); tri(); gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); if (T.ring) gl.deleteTexture(T.ring); T.ring = t; } });
      }, draw: function (t, c, fade) {
        var nr = e.nr, x = unit(cross(nr, [0, 0, 1])), z = cross(x, nr), orb = function (r, a, y) { return [0, 1, 2].map(function (k) { return c[k] + (x[k] * Math.cos(a) + z[k] * Math.sin(a)) * r + nr[k] * y; }); };
        use("saturn"); view(); f("uFade", fade); v("uC", c); v("uSun", e.sun); v("uNr", nr); v("uM1", orb(2.75, e.a + t * .020, .16)); v("uM2", orb(1.75, e.b + t * .041, .30)); f("uMr", .075, .038); f("uT", t);
        v("uTint", [[.95, .72, .45], [.40, .72, 1.], [1., .62, .62]][e.pal]); m("uRot", mul(rot([0, 1, 0], t * .034), frameOf(nr)));
        tex("uSurf", T.giant, gl.TEXTURE_CUBE_MAP); tex("uRing", T.ring); over(); tri();
      } },
      nebula: { as: "nebula", size: 9, lead: 19, end: -10, wide: 1, wend: -4, exp: 1.35, sat: 1, bloom: .11, vol: .5, k: .22, prep: function () {
        e = { name: "STELLAR NURSERY", side: S.wide ? [pm() * rr(1, 3), -rr(7, 8)] : [0, 0], pal: Math.floor(ran() * 3), sd: [rr(0, 1), rr(0, 1), rr(0, 1)] }; var t, K = gl.TEXTURE_3D;
        for (var z1 = 0; z1 < 128; z1 += 4) (function (z) { jobs.push({ p: "nshade", fn: function () {
          if (!t) { t = gl.createTexture(); gl.bindTexture(K, t); gl.texStorage3D(K, 1, gl.RGBA8, 96, 64, 128); par2(K, gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); }
          gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, 96, 64); blend(); use("nshade"); v("uSd", e.sd); tex("uN", T.noise, gl.TEXTURE_3D);
          for (var k = z; k < z + 4; k++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, 0, k); f("uZ", (k + .5) / 128); tri(); } if (z + 4 >= 128) { if (T.shd) gl.deleteTexture(T.shd); T.shd = t; } } }); })(z1);
        jobs.push({ p: "nebula", fn: function () {} });
      }, vol_: function (t, c, fade) { use("nebula"); v("uO", [.32 * Math.sin(t * .045) - c[0], .10 + .22 * Math.sin(t * .031 + 1) - c[1], -12 - c[2]]); v("uSd", e.sd); i("uPal", e.pal); f("uFade", fade); tex("uN", T.noise, gl.TEXTURE_3D); tex("uShd", T.shd, gl.TEXTURE_3D); } },
      hole: { as: "singularity", size: 11, lead: 15, end: -4, wide: 1.9, wend: 2, exp: .80, bloom: .10, vol: .62, k: .5, prep: function () { var s = pm(); e = { name: "SINGULARITY", side: [s * rr(4.6, 6.2), -rr(3.9, 4.6)], tilt: [s * rr(.12, .34), .95, rr(.10, .20)] }; jobs.push({ p: "hole", fn: function () {} }); },
        lens: function (c) { var n = unit(c); return [n[0], n[1], n[2], 2 / Math.hypot(c[0], c[1], c[2])]; },
        vol_: function (t, c, fade) { use("hole"); v("uC", c); m("uB", frameOf([e.tilt[0] + .13 * Math.sin(t * .11), e.tilt[1], e.tilt[2] + .11 * Math.cos(t * .083)])); m("uSkyR", skyR); f("uT", t); f("uFade", fade); f("uE2", 2 / Math.hypot(c[0], c[1], c[2])); tex("uN", T.noise, gl.TEXTURE_3D); tex("uSky", T.sky, gl.TEXTURE_CUBE_MAP); } },
      galaxy: { as: "galaxy", size: 4.4, lead: 5, end: -.7, wide: 1.7, wend: .6, exp: 1.0, bloom: .10, vol: .6, k: .22, prep: function () { var s = pm(); e = { name: "SPIRAL GALAXY", side: [s * rr(1.2, 2.2), -rr(2.1, 2.5)], tilt: [s * rr(.05, .28), .84, rr(.34, .50)], a: rr(0, 6) }; jobs.push({ p: "galaxy", fn: function () {} }); },
        vol_: function (t, c, fade) { use("galaxy"); v("uC", c); m("uB", frameOf(e.tilt)); f("uSpin", e.a + t * .013); f("uFade", fade); tex("uN", T.noise, gl.TEXTURE_3D); },
        draw: function (t, c, fade) { use("gal"); m("uBI", flip(frameOf(e.tilt))); v("uC", c); f("uTan", S.tan[0], S.tan[1]); f("uPx", S.px); f("uSpin", e.a + t * .013); f("uFade", fade); blend(gl.ONE, gl.ONE); gl.bindVertexArray(galVao); gl.drawArrays(gl.POINTS, 0, NG); } },
      open: { size: 1, exp: .95, bloom: .09, prep: function () { e = { name: "OPEN SPACE" }; } }
    };
    function over() { blend(gl.ONE, gl.SRC_ALPHA); }

    /* ---- the journey: always under way, by the clock. A stretch of stars, then something ahead: a point of light, growing
       steadily (its distance falls by the same share each second), sweeping wide as it goes by, then behind us. In a sit
       it passes wider and gentler; in OBSERVE, close. Between sits nothing new comes. ---- */
    var PASS = 240, GAP = [180, 300], FIRST = 60, READY = 30, OUT = 6;   /* seconds: one passing, the stars between, the first of a sit, made ready this long before, a passing let go early */
    var S = { scene: "open", phase: "open", mode: "", t: 0, z: 0, p: 0, s: 0, tan: [1, 1], px: 1, q: opt.q0 || .8, frame: 0, moved: 9, fps: 0, still: false, wide: false, stay: true, next: null, wait: FIRST, fade: 0, out: 0 };
    var skyR = rot([.3, 1, .2], .7), roll = 0, order = [], lastScene = "";
    function pick() { if (!order.length) { order = ["orbit", "giant", "nebula", "hole", "galaxy"].sort(function () { return ran() - .5; }); if (order[0] === lastScene) order.push(order.shift()); } return order.shift(); }
    function unprep() { if (S.next) { order.unshift(S.next); S.next = null; jobs = jobs.filter(function (j) { return j.keep; }); } }
    function ready1() { var n = pick(), sw = SC[n]; S.next = lastScene = n; sw.prep(); if (S.wide) e.side = [e.side[0] * sw.wide, e.side[1] * sw.wide]; }
    function path(p) { var sw = SC[S.scene], away = sw.size / .026, c = sw.lead, end = S.wide ? sw.wend : sw.end; return (away + c) * Math.pow((end + c) / (away + c), p) - c; }
    function smooth(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
    /* sit, look (OBSERVE), rest (neither) or stars (STARS ONLY) */
    function mode(k) {
      if (S.mode === k) return;
      var wide = k === "sit"; S.mode = k; S.stay = k === "rest" || k === "stars";
      if (S.phase === "pass") { if (k === "stars" || (!S.stay && wide !== S.wide)) S.out = Math.max(S.out, .001); if (S.stay || !S.out) return; }
      else unprep();
      S.wait = FIRST; if (S.phase === "open") S.wide = wide;
    }
    function step(dt) {
      if (!S.still) { S.s = (S.s + dt * 11) % (2 * L); roll += dt * .0035; S.t += dt; }
      if (S.phase === "open") {
        if (!S.stay) {
          S.wait -= dt; if (!S.next && S.wait < READY && T.noise) ready1();
          if (S.next && S.wait <= 0 && !jobs.length) { S.scene = S.next; S.next = null; S.phase = "pass"; S.p = 0; S.out = 0; S.moved = 9; S.t = 20; tell(); }
        }
      } else {
        S.p += dt / PASS; if (S.out) S.out += dt / OUT;
        if (S.p >= 1 || S.out >= 1) { var early = S.out > 0; S.scene = S.phase = "open"; S.out = 0; S.wide = S.mode === "sit"; S.wait = early ? FIRST : rr(GAP[0], GAP[1]); tell(); }
      }
      pose();
    }
    function pose() {
      var sw = SC[S.scene]; if (S.phase !== "pass") { S.c = [0, 0, -1]; S.fade = 0; return; }
      if (S.still) { S.z = sw.size * 2.3 * (S.wide ? sw.wide : 1); S.fade = smooth(S.p / .08) * smooth((1 - S.p) / .08); } else { S.z = path(S.p); S.fade = smooth(S.p / .05); }   /* Reduce Motion: it holds still, comes and goes slowly */
      if (S.out) S.fade *= 1 - smooth(S.out);
      S.c = [e.side[0], e.side[1], -S.z];
    }
    function tell() { opt.onPass(S.phase === "pass" ? SC[S.scene].as : "", e.name); }

    /* ---- drawing ---- */
    var R = {};
    function sizes() {
      var cw = Math.max(64, Math.round(cv.clientWidth * Math.min(2, window.devicePixelRatio || 1) * S.q)), ch = Math.max(64, Math.round(cv.clientHeight * Math.min(2, window.devicePixelRatio || 1) * S.q));
      var vs = SC[S.scene].vol || 0;
      if (R.w === cw && R.h === ch && R.vs === vs) return;
      if (R.w !== cw || R.h !== ch) {
        cv.width = cw; cv.height = ch; Object.keys(R).forEach(function (n) { if (R[n] && R[n].t) gl.deleteTexture(R[n].t); }); R = { w: cw, h: ch };
        R.main = flat(cw, ch); for (var k = 0, a = cw, b = ch; k < 6; k++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); R["b" + k] = flat(a, b); }
      }
      ["va", "vb"].forEach(function (n) { if (R[n]) gl.deleteTexture(R[n].t); R[n] = vs ? flat(Math.round(cw * vs), Math.round(ch * vs)) : null; });
      R.vs = vs; S.moved = 9; S.px = ch / cv.clientHeight;
      var asp = cw / ch, ty = .46; if (asp < 1.25) ty = .46 * Math.min(1.7, 1.25 / asp); S.tan = [ty * asp, ty];
    }
    function view(w, h, jx, jy) { f("uRes", w || R.w, h || R.h); f("uTan", S.tan[0], S.tan[1]); f("uJit", jx || 0, jy || 0); }
    function glow() { gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.DST_ALPHA, gl.ONE, gl.ZERO, gl.ONE); }   /* starlight, only where nothing solid stands in front */
    function closeness() { return S.phase === "pass" ? smooth(1.25 - S.z / SC[S.scene].size / 9) * S.fade : 0; }   /* each wonder's own exposure comes in as it nears */
    function mixd(k) { var a = closeness(); return SC.open[k] * (1 - a) + SC[S.scene][k] * a; }
    function halton(n, b) { var r = 0, g = 1; while (n > 0) { g /= b; r += g * (n % b); n = Math.floor(n / b); } return r - .5; }
    function draw() {
      sizes(); var sw = SC[S.scene], pass = S.phase === "pass", hole = pass && S.scene === "hole", fade = S.fade, n = S.frame++, sky = mul(skyR, rot([0, 0, 1], roll)), keep = skyR;
      skyR = sky;
      if (pass && sw.vol_) {   /* the soft, deep things: worked out smaller, then gathered over a few frames */
        var a = R.va, b = R.vb, j = n % 8 + 1; to(b); blend();
        sw.vol_(S.t, S.c, fade); view(b.w, b.h, halton(j, 2), halton(j, 3)); f("uJ", (n * .61803) % 1); f("uK", S.moved > 0 ? 1 : sw.k); tex("uPrev", a.t); tri(); R.va = b; R.vb = a; S.moved = 0;
      }
      to(R.main); blend(); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      var dim = pass && sw.vol_ && !hole ? 1 - .35 * smooth(1.4 - S.z / sw.size * .5) : 1;
      if (T.sky) {
        if (hole) { use("over"); f("uRes", R.w, R.h); tex("uA", R.va.t); tri(); }   /* here the sky itself is bent, so the hole's picture brings its own */
        else { use("skyDraw"); view(); m("uSkyR", skyR); f("uDim", .8 * dim); tex("uSky", T.sky, gl.TEXTURE_CUBE_MAP); tri(); }
        use("star"); m("uSkyI", flip(skyR)); f("uTan", S.tan[0], S.tan[1]); f("uPx", S.px); f("uDim", dim * .6); tex("uSky", T.sky, gl.TEXTURE_CUBE_MAP);
        v("uLens", hole ? sw.lens(S.c) : [0, 0, -1, 0]); glow(); gl.bindVertexArray(starVao); gl.drawArrays(gl.POINTS, 0, NS);
      }
      use("streak"); v("uV", V); v("uU", U); v("uW", W); f("uS", S.s); f("uL", L); f("uLen", S.still ? 0 : 6); f("uTan", S.tan[0], S.tan[1]); f("uRes", R.w, R.h); f("uPx", S.px); f("uWarp", S.still ? 0 : 1); f("uGain", S.still ? .3 : 1.45);
      glow(); gl.bindVertexArray(nearVao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, NN);
      if (pass && sw.vol_ && !hole) { use("over"); f("uRes", R.w, R.h); tex("uA", R.va.t); over(); tri(); }
      if (pass && sw.draw && fade > .002) sw.draw(S.t, S.c, fade);
      skyR = keep;
      blend(); var src = R.main;
      for (var k = 0; k < 6; k++) { to(R["b" + k]); use("down"); f("uRes", R["b" + k].w, R["b" + k].h); f("uFirst", k ? 0 : 1); tex("uA", src.t); tri(); src = R["b" + k]; }
      blend(gl.ONE, gl.ONE); for (k = 4; k >= 0; k--) { to(R["b" + k]); use("up"); f("uRes", R["b" + k].w, R["b" + k].h); f("uG", .82); tex("uA", R["b" + (k + 1)].t); tri(); }
      blend(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, R.w, R.h); use("final"); f("uRes", R.w, R.h);
      f("uExp", mixd("exp")); f("uBloom", mixd("bloom") * .32); f("uF", (n * .618) % 1); f("uSat", (sw.sat || 0) * closeness()); tex("uA", R.main.t); tex("uB", R.b0.t); tri();
    }

    /* ---- one frame, asked for by the Lounge's own loop. It watches its speed and picks the sharpness the iPad can hold.
       half: 30 frames a second are meant, so only falling short of those counts as slow. ---- */
    var last = 0, wall = 0, acc = 0, cnt = 0, slow = 0, quick = 0, ceil = 1, CORE = ["over", "skyDraw", "star", "streak", "down", "up", "final"], core = false, half0 = false;
    function frame(now, half) {
      var ms = last ? now - last : 16, w1 = Date.now(), gone = wall ? w1 - wall : 16; last = now; wall = w1;
      if (Math.abs(gone - ms) > 1000 || gone > 1000) { ms = Math.max(0, gone); S.moved = 9; }   /* the page was away, or the iPad asleep: the ship flew on */
      if (!core) { if (!CORE.every(ready)) return; core = true; }   /* never wait on the chip: black glass until its programs are built */
      if (jobs.length && ready(jobs[0].p)) jobs.shift().fn();
      step(ms / 1000); draw();
      if (half !== half0) { half0 = half; acc = cnt = slow = quick = 0; }
      if (ms > 500) return;
      acc += ms; cnt++;
      if (acc > 900) {
        var av = acc / cnt, lim = half ? 40 : 22; S.fps = Math.round(1000 / av); acc = cnt = 0;
        if (jobs.length) return;
        if (av > lim) { quick = 0; if (++slow >= 2 && S.q > .42) { ceil = S.q * .95; S.q = Math.max(.4, S.q * (av > lim * 1.5 ? .72 : .86)); slow = 0; } }
        else { slow = 0; if (!half && av < 17.6 && ++quick > 7 && S.q < ceil * .92) { S.q = Math.min(ceil, S.q * 1.1); quick = 0; } }
      }
    }
    function rest() {   /* the station is left: the wonders' maps are given back, the stars and the noise kept */
      unprep(); jobs = jobs.filter(function (j) { return j.keep; }); S.scene = S.phase = "open"; S.mode = ""; S.stay = true; S.out = 0; S.wait = FIRST; last = wall = 0; pose(); tell();
      ["terra", "cloud", "giant", "shd", "lut", "ring"].forEach(function (k) { if (T[k]) { gl.deleteTexture(T[k]); T[k] = null; } });
    }
    noiseJobs(); cubeJobs("sky", "sky", 512, HDR[0], 1, function () { f("uSeed", 1); });
    pose();
    cv.addEventListener("webglcontextlost", function (ev) { ev.preventDefault(); opt.onLost(); });
    return { mode: mode, frame: frame, rest: rest, still: function (x) { S.still = x; }, info: function () { return { fps: S.fps, q: S.q }; } };
  }
