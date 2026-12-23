'use strict';
/* How the sand behaves: the stone floor, the starting landscapes, the tools, the avalanches and the coloured layers. */

/* floor under the sand: a slab with ammonites in it, and any stones set on top.
   r=height g=noise b=fossil a=stone tint (0 where there is none) */
F.bed =
  HEAD +
  `out vec4 o;uniform float uN;uniform int uRn;uniform vec4 uRock[10];uniform vec2 uRb[10];
vec2 amm(vec2 q,float R,float sp){float r=length(q),a=atan(q.y,q.x)*sp;if(r>R*1.02||r<R*.02)return vec2(0);
 float b=.118;float t=log(r/R)/b-a;float k=floor(t/6.2832);float u=fract(t/6.2832);float outer=R*exp(b*(a+6.2832*(k+1.)));
 if(outer>R*1.02)return vec2(0);float w=sqrt(max(0.,1.-pow(2.*u-1.,2.)));float ph=a+6.2832*(k+1.);
 float rib=.5+.5*sin(ph*17.+3.*u);float hh=w*(.62+.38*pow(rib,1.4)*smoothstep(0.,.5,w));return vec2(hh*(.35+.65*r/R),1.);}
float rock(vec2 p,vec4 k,vec2 b){vec2 d=p-k.xy;float a=k.w*6.28;d=mat2(cos(a),-sin(a),sin(a),cos(a))*d;d.y*=1.+.5*fract(k.w*7.3);float an=atan(d.y,d.x);
 float r=k.z*(1.+.10*sin(an*2.+k.w*20.)+.06*sin(an*3.+k.w*47.)+.03*sin(an*5.+k.w*11.)),q=length(d)/r;if(q>=1.)return -9.;
 float z=pow(1.-pow(q,2.1),.72)*k.z*(.56+.30*fract(k.w*3.1))+.12*k.z*(fbm(d/k.z*1.7+k.w*30.)-.5)*(1.-q*q);return b.x+(z-.16*k.z)*b.y;}
void main(){vec2 p=gl_FragCoord.xy/uN,m=SZ*vec2(.62,.42);vec2 a=amm(p-m,.20,1.);vec2 b=amm(mat2(.6,.8,-.8,.6)*(p-SZ*vec2(.24,.74)),.085,-1.);vec2 c=amm(mat2(.2,.98,-.98,.2)*(p-SZ*vec2(.22,.24)),.055,1.);
 float h=.034*smoothstep(.36,.12,length(p-m))+a.x*.026+b.x*.014+c.x*.010+.0035*fbm(p*9.)+.0012*fbm(p*60.);
 float n=.5*vn(p*70.)+.5*vn(p*24.),id=0.;for(int i=0;i<uRn;i++){float z=rock(p,uRock[i],uRb[i]);if(z>h){h=z;id=.05+.9*uRock[i].w;}}
 o=vec4(h,n,id>0.?0.:max(a.y,max(b.y,c.y)),id);}`;
/* starting landscapes: 0 dunes 1 flat 2 volcano 3 river 4 island 5 zen garden */
const SCENE = `
uniform int uScene;uniform vec3 uPal[8];uniform vec4 uRock[10];uniform int uRn;
float rip(vec2 p,float f){float g=p.x*.92+p.y*.40+.085*fbm(p*3.6)+.022*fbm(p*11.);float s=fract(g*f);float r=s<.68?s/.68:(1.-s)/.32;return r*r*(3.-2.*r);}
float river(vec2 p,out float s){bool v=SZ.y>=SZ.x;s=v?1.-p.y/SZ.y:p.x/SZ.x;float w=v?p.x-SZ.x*.5:p.y-SZ.y*.5;return abs(w-.17*sin(s*8.5+.6)-.05*sin(s*17.));}
float dune(vec2 p){vec2 C=SZ*.5;float h;
 if(uScene==1)return .150+.004*(fbm(p*5.)-.5);
 if(uScene==2){float r=length(p-C)*(1.+.10*(fbm(p*5.)-.5));h=.065+.02*fbm(p*4.);float R=min(SZ.x,SZ.y)*.5;h=max(h,min(.065+.56*(R*.94-r),.065+.56*R*.62+.55*(r-.02)));return h+.004*(fbm(p*30.)-.5);}
 if(uScene==3){float s,d=river(p,s);float f=.185-.135*s;return mix(f,.290+.03*(fbm(p*4.)-.5)-.05*s,smoothstep(.050,.115,d+.03*(fbm(p*14.)-.5)));}
 if(uScene==4){float r=length((p-C)/(SZ*.5))+.22*(fbm(p*3.1+3.)-.5);return .045+.20*pow(smoothstep(1.02,.0,r),1.25)+.0018*rip(p,31.)*smoothstep(.75,.45,r);}
 if(uScene==5){h=.140;float d=9.;for(int i=0;i<uRn;i++)d=min(d,length(p-uRock[i].xy)-uRock[i].z);float g=d<.17?d:p.x+p.y*.0;float a=sin(g*6.2832/.030);return h+.0062*a*smoothstep(.0,.012,abs(d-.17))*step(.012,d);}
 vec2 w=p+.05*vec2(fbm(p*3.),fbm(p*3.+9.));h=.120+.090*smoothstep(.80,.0,length((w-SZ*vec2(.28,.74))*vec2(1.,1.25)))+.055*smoothstep(.62,.05,length((w-SZ*vec2(.92,.66))*vec2(1.2,.8)))+.045*smoothstep(.55,.0,length(w-SZ*vec2(.80,.16)));
 h+=.035*(fbm(p*3.4+3.)-.5);return h+.0030*rip(p,31.)*smoothstep(.30,.62,fbm(p*4.+31.)+.14);}
vec3 strata(vec2 p,float z0){float z=z0+.022*(fbm(p*3.)-.5)+.05*(fbm(p*1.3+7.)-.5);vec3 c=vec3(0);
 for(int i=0;i<6;i++){float y=z+(float(i)/5.-.5)*VH/64.*1.4;if(uScene==3&&y>.094)y=.024+mod(y-.024,.078);int k=y<.024?6:y<.036?1:y<.052?2:y<.063?5:y<.084?(uScene==3?6:3):y<.094?1:uScene==4||uScene==5?1:uScene==2?2:0;c+=toLin(uPal[k])/6.;}return c;}
`;
F.init =
  HEAD +
  SCENE +
  `layout(location=0)out vec4 oS;layout(location=1)out vec4 oC;layout(location=2)out vec4 oU;uniform float uN;
void main(){vec2 p=gl_FragCoord.xy/uN;float h=dune(p),w=uScene==3?.80:uScene==5?.24:0.;vec3 c=toLin(uPal[uScene==4||uScene==5?1:uScene==2?2:0]);
 if(uScene==3){float s_,d_=river(p,s_);c=mix(strata(p,h),mix(toLin(uPal[0]),toLin(uPal[6]),.18+.5*smoothstep(.45,.75,fbm(p*6.))),smoothstep(.10,.16,d_+.04*(fbm(p*14.)-.5)));}if(uScene==2){float r=length(p-SZ*.5);c=mix(toLin(uPal[6]),c,smoothstep(.12,.24,r+.10*(fbm(p*9.)-.5)));}
 if(uScene==4)c=mix(c,toLin(uPal[4]),smoothstep(.185,.215,h+.02*(fbm(p*18.)-.5))*.55);
 oS=vec4(h,0,w,10);oC=vec4(c,1);oU=vec4(0);}`;
F.volinit =
  HEAD +
  SCENE +
  `out vec4 o;void main(){vec2 g=floor(gl_FragCoord.xy);vec2 t=floor(g/TV),q=(mod(g,TV)+.5)/TV;o=vec4(sqrt(strata(q*SZ,(t.x+t.y*8.+.5)/64.*VH)),1);}`;
F.winit =
  HEAD +
  `out vec4 o;uniform sampler2D uS;uniform float uLev;void main(){vec4 s=texelFetch(uS,ivec2(gl_FragCoord.xy),0);o=vec4(max(0.,uLev-s.r-s.g),0,0,0);}`;

/* how much sand running water lifts (or drops) this frame; both passes ask the same question */
const ERODE = `uniform float uEr;float lift(vec4 w,float av){float v=length(w.gb);return clamp((.30*max(0.,v-.045)*min(w.r,.022)-w.a)*uEr,-w.a,max(0.,av-.002)*.4);}
`;
/* once a frame: landings, tools, wind, water damage, drains, moulds, picture, colour reveal */
F.edit =
  HEAD +
  VOLF +
  ERODE +
  `
layout(location=0)out vec4 oS;layout(location=1)out vec4 oC;layout(location=2)out vec4 oU;
uniform sampler2D uU,uS,uC,uPrev,uDep,uDepC,uBed,uW,uR,uImg,uStT;uniform float uN,uDt,uDry,uRise,uTime,uWet;uniform ivec2 uD;
uniform int uTn,uShape;uniform vec4 uTA[16],uTB[16];
uniform vec4 uHole[4];uniform vec4 uStamp,uStamp2,uSm,uPic,uBoom,uUnrock;uniform vec3 uStampC;
uniform vec4 uWind;uniform vec2 uWdir;uniform float uHop;
float tower(vec2 q,float r,float h,float k){float d=length(q),a=atan(q.y,q.x);float b=h*smoothstep(r*1.32,r*.92,d);
 b+=.017*step(0.,sin(a*k))*step(.60*r,d)*step(d,.96*r);b-=.007*step(d,.60*r);return b;}
float castle(vec2 q){float h=.020*smoothstep(.185,.150,length(q));const float A=.105;
 vec2 a=abs(q);float wx=abs(a.x-A),wy=abs(a.y-A);
 float w=.074*smoothstep(.021,.011,wx)*step(a.y,A);w=max(w,.074*smoothstep(.021,.011,wy)*step(a.x,A)*((q.y<0.&&a.x<.021)?.25:1.));
 float m1=step(.5,fract(q.y*26.)),m2=step(.5,fract(q.x*26.));
 if(wx<.011&&a.y<A)w+=.013*m1;else if(wy<.011&&a.x<A&&!(q.y<0.&&a.x<.026))w+=.013*m2;
 h=max(h,w+.016);h=max(h,tower(a-A,.034,.118,7.));
 float k=max(a.x,a.y);float s=.150*smoothstep(.064,.048,k);if(k<.048&&k>.032)s+=.015*step(.5,fract((a.x>a.y?q.y:q.x)*31.+.25));
 h=max(h,s);h=max(h,tower(q,.026,.205,5.));return h;}
float mould(vec2 q){if(uShape==0)return castle(q);
 if(uShape==1){vec2 a=abs(q);float k=max(a.x,a.y);float z=.150-k*1.05;if(z<=0.)return 0.;float st=.0215,f=fract(z/st);float t=(floor(z/st)+smoothstep(0.,.34,f))*st;if(a.x<.017&&q.y<0.)t=min(z+.010,.150);return t+.008;}
 if(uShape==2){float d=length(q),a=atan(q.y,q.x);float b=max(.112*smoothstep(.092,.070,d),.012*smoothstep(.13,.11,d));if(d<.066&&d>.044)b+=.019*step(0.,sin(a*8.));if(d<.044)b-=.004;b=max(b,.165*smoothstep(.034,.024,d));if(d<.024)b+=.036*(1.-d/.024);return b;}
 vec2 t=q/vec2(uStamp2.w,.235)+.5;if(any(lessThan(t,vec2(0)))||any(greaterThan(t,vec2(1))))return 0.;float m=textureLod(uStT,t,0.).r;t.x=(t.x-.5)*uStamp2.w/.94+.5;m=textureLod(uStT,t,0.).r;return .009*smoothstep(0.,.05,min(min(t.x,1.-t.x)*4.,min(t.y,1.-t.y)))+.060*smoothstep(.22,.66,m);}
float ero(ivec2 p,vec2 d){if(any(lessThan(p,ivec2(1)))||any(greaterThan(p,uD-2)))return 0.;
 vec2 x=(vec2(p)+.5)/uN;float m=exp(-dot(x-uWind.xy,x-uWind.xy)/(uWind.z*uWind.z))*uWind.w;if(m<.004)return 0.;
 vec2 e=x+d;if(any(lessThan(e,vec2(.004)))||any(greaterThan(e,SZ-.004)))return 0.;
 ivec2 o=ivec2(round(uWdir*2.));vec4 a=texelFetch(uS,p+o,0),b=texelFetch(uS,p-o,0),c=texelFetch(uS,p,0);float s=(a.r+a.g-b.r-b.g)*uN/4.;
 return m*uDt*.022*clamp(1.+2.6*s,.02,3.)*(1.-smoothstep(.1,.4,c.b))*smoothstep(0.,.006,c.r-texelFetch(uBed,p,0).r);}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec2 x=gl_FragCoord.xy/uN;vec4 s=texelFetch(uS,p,0);vec3 c=texelFetch(uC,p,0).rgb;vec4 bd=texelFetch(uBed,p,0);
 float dh=s.r+s.g-texelFetch(uPrev,p,0).r;if(dh<0.)c=mix(c,volS(vec3(x,s.r+s.g-.0065)),clamp(-dh/.0035,0.,1.));
 vec4 d=texelFetch(uDep,p,0),dc=texelFetch(uDepC,p,0);
 vec2 u=texelFetch(uU,p,0).rg;if(d.r>0.){float a=d.r*.001;u*=s.g/(s.g+a);s.g+=a;c=mix(c,dc.rgb/max(dc.a,1e-6),a/(a+.0016));s.b=mix(s.b,0.,a/(a+.012));}
 s.b=clamp(s.b+d.g-uDt*uDry*(.55+.9*bd.g)*(.14+.86*smoothstep(.15,.60,s.b)),0.,1.);
 /* damp sand stands up; sand under water does not */
 if(uWet>0.){vec4 w=texelFetch(uW,p,0);if(w.r>.0014)s.b=mix(s.b,.13,min(1.,uDt*4.));else if(w.r>1e-5)s.b=max(s.b,.60);s.r-=lift(w,s.r-bd.r);}
 if(uWind.w>0.){float hop=uHop*(.75+.5*rnd(uvec3(p/3,int(uTime*60.))).x);vec2 v=uWdir*uHop;float out_=ero(p,v),in_=ero(p-ivec2(round(v*uN)),v);
  s.r+=in_-out_;if(in_>0.)c=mix(c,texelFetch(uC,p-ivec2(round(v*uN)),0).rgb,in_/(in_+.003));}
 for(int i=0;i<4;i++){vec4 h=uHole[i];if(h.w>0.){float q=length(x-h.xy);if(q<h.z){s.r-=max(0.,s.r-bd.r)*.6;s.g*=.4;}}}
 if(uSm.w>0.){float t=textureLod(uR,UV(x),4.6).r;float f=uSm.w*smoothstep(uSm.z,uSm.z*.35,length(x-uSm.xy));s.r=max(bd.r,s.r+(t-s.r-s.g)*f);}
 if(uStamp.w>0.){vec2 q=x-uStamp.xy;q=mat2(cos(uStamp.z),-sin(uStamp.z),sin(uStamp.z),cos(uStamp.z))*q/uStamp2.y;
  float k=length(q)<uStamp2.z?mould(q)*uStamp2.y:0.;if(k>.002){float t=uStamp2.x+k*uStamp.w;float g=t-(s.r+s.g);if(g>0.){s.r+=g;c=mix(c,uStampC,clamp(g/.002,0.,1.));}
   if(k>.006)s.b=max(s.b,.97);}}
 if(uPic.w>0.){float n=.7*rnd(uvec3(p/2,17)).x+.3*vn(x*16.);if(n>=uPic.x&&n<uPic.y){c=toLin(textureLod(uImg,UV(x),0.).rgb)*(.88+.24*rnd(uvec3(p,5)).x);s.r+=.0022;}}
 if(uBoom.w>0.){float q=length(x-uBoom.xy)/uBoom.z+.35*(fbm(x*22.)-.5);c=mix(c*.10+.003,c,smoothstep(.30,1.15,q));s.b*=smoothstep(.8,1.8,q);}
 if(uUnrock.w>0.&&length(x-uUnrock.xy)<uUnrock.z*1.25)s.r=min(s.r,uUnrock.w);
 if(p.x==0||p.y==0||p.x==uD.x-1||p.y==uD.y-1){float o_=s.r+s.g-.450;if(o_>0.){s.r=min(s.r,.450);s.g=min(s.g,.450-s.r);}}s.r=clamp(s.r,bd.r,.62);float S=s.a+uRise;if(S>s.r+s.g+.08)S=10.;
 for(int i=0;i<uTn;i++){vec4 a=uTA[i],b=uTB[i];vec2 ab=a.zw-a.xy;float l=dot(ab,ab);float t=l>1e-9?clamp(dot(x-a.xy,ab)/l,0.,1.):0.;
  float q=length(x-a.xy-ab*t),r=b.x,z=mix(b.y,b.z,t);if(b.w==1.&&q<r*1.15)s.b=max(s.b,.21);if(b.w==3.&&q<r){float x_=max(0.,s.r+s.g-max(bd.r,z-sqrt(r*r-q*q)));float k=min(s.r-bd.r,x_*.30);s.r-=max(k,0.);}if(b.w==2.)s.b*=smoothstep(r*.9,r*1.5,q);if(q<r)S=min(S,z-sqrt(r*r-q*q));else if(q<r*1.2&&b.w!=1.)S=min(S,z+(q-r)*2.5);}
 s.a=S;oS=s;oC=vec4(c,1);oU=vec4(u,0,1);}`;

/* a resting bed under a flowing layer with real momentum: gravity, Coulomb friction, settling when it slows.
   forces first, then upwind transport, so waves stay stable and every flux has an equal and opposite partner */
F.sim =
  HEAD +
  `
layout(location=0)out vec4 oS;layout(location=1)out vec4 oC;layout(location=2)out vec4 oU;
uniform sampler2D uS,uC,uU,uBed;uniform ivec2 uD;uniform float uDx,uFluid,uG;uniform vec2 uTilt;
ivec2 cl(ivec2 p){return clamp(p,ivec2(0),uD-1);}
vec4 S(ivec2 p){return texelFetch(uS,cl(p),0);}
#define T(a) (a.r+a.g)
#define Q(q_) min(q_.w,1.)
float rep(float n,float w){return (.585+.11*(n-.5)+w*w*14.)*(1.-.94*uFluid);}
vec2 push(vec2 u,vec2 g,float R){if(R<=0.)return vec2(0);u-=g*uG/sqrt(1.+.3*dot(g,g));float s=length(u)+1e-9;float f=max(0.,s-uG*.53*(1.-uFluid))/s/(1.+.15*s*s);s*=f;if(s>.35)f*=.35/s;return u*f;}
/* x: bed moved to the neighbour, y: flowing layer out, z: in */
vec3 face(vec4 c,vec4 e,float Hc,float He,vec2 bc,vec2 be,float gt,float st,float uo,float ui){
 float dH=Hc-He,gn=dH/uDx,mag=sqrt(gn*gn+gt*gt)+1e-6,ac=max(0.,c.r-bc.r),ae=max(0.,e.r-be.r),q=0.;
 float Tc=rep(.5*(bc.g+be.g),.5*(c.b+e.b))+.10,xc=clamp(c.r-c.a,0.,ac),xe=clamp(e.r-e.a,0.,ae);
 if(xc+xe>0.){float sn=clamp(e.a-c.a,-.05,.05),l=sqrt(sn*sn+st*st)+1e-7,u=.24*clamp(1.5*sn/l,-1.,1.);q=u>0.?u*xc:u*xe;}
 float dry=1.-min(1.,2.*max(c.b,e.b));
 q+=clamp(.10*uDx*max(0.,mag-Tc)*gn/mag+.005*min(1.,max(c.g,e.g)/uDx)*dry*(c.r-e.r),-.05*ae,.05*ac);
 float lv=clamp(.10*sign(dH)*max(abs(dH)-.3*uDx,0.),-.10*e.g,.10*c.g);return vec3(q,max(uo,0.)*c.g+max(lv,0.),max(ui,0.)*e.g+max(-lv,0.));}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);const ivec2 X=ivec2(1,0),Y=ivec2(0,1);
 vec4 c=S(p),e=S(p+X),w=S(p-X),n=S(p+Y),s=S(p-Y);vec2 t=uTilt*uDx;
 float Hc=T(c),He=T(e)+t.x,Hw=T(w)-t.x,Hn=T(n)+t.y,Hs=T(s)-t.y,vs=e.g+w.g+n.g+s.g;
 /* most of the tank is at rest, so leave early */
 if(c.g+vs==0.&&uFluid==0.&&min(c.a,min(min(e.a,w.a),min(n.a,s.a)))>9.&&max(max(abs(Hc-He),abs(Hc-Hw)),max(abs(Hc-Hn),abs(Hc-Hs)))<.36*uDx){oS=c;oC=texelFetch(uC,p,0);oU=vec4(0);return;}
 vec4 ne=S(p+X+Y),nw=S(p-X+Y),se=S(p+X-Y),sw=S(p-X-Y);
 #define B(q_) texelFetch(uBed,cl(q_),0).rg
 vec2 bc=B(p),be=B(p+X),bw=B(p-X),bn=B(p+Y),bs=B(p-Y);
 float Hne=T(ne)+t.x+t.y,Hnw=T(nw)-t.x+t.y,Hse=T(se)+t.x-t.y,Hsw=T(sw)-t.x-t.y,k=.25/uDx,k2=.5/uDx;
 float tE=(Hn+Hne-Hs-Hse)*k,tW=(Hn+Hnw-Hs-Hsw)*k,tN=(He+Hne-Hw-Hnw)*k,tS=(He+Hse-Hw-Hsw)*k;
 float sE=(Q(n)+Q(ne)-Q(s)-Q(se))*.25,sW=(Q(n)+Q(nw)-Q(s)-Q(sw))*.25,sN=(Q(e)+Q(ne)-Q(w)-Q(nw))*.25,sS=(Q(e)+Q(se)-Q(w)-Q(sw))*.25;
 vec2 g=vec2(He-Hw,Hn-Hs)*k2,uc=vec2(0),ue=uc,uw=uc,un=uc,us=uc;
 if(c.g+vs>0.){float Hee=T(S(p+2*X))+2.*t.x,Hww=T(S(p-2*X))-2.*t.x,Hnn=T(S(p+2*Y))+2.*t.y,Hss=T(S(p-2*Y))-2.*t.y;
  #define U(q_) texelFetch(uU,cl(q_),0).rg
  uc=push(U(p),g,c.g);ue=push(U(p+X),vec2(Hee-Hc,Hne-Hse)*k2,e.g);uw=push(U(p-X),vec2(Hc-Hww,Hnw-Hsw)*k2,w.g);un=push(U(p+Y),vec2(Hne-Hnw,Hnn-Hc)*k2,n.g);us=push(U(p-Y),vec2(Hse-Hsw,Hc-Hss)*k2,s.g);}
 vec3 z=vec3(0),fE=p.x<uD.x-1?face(c,e,Hc,He,bc,be,tE,sE,uc.x,-ue.x):z,fW=p.x>0?face(c,w,Hc,Hw,bc,bw,tW,sW,-uc.x,uw.x):z,fN=p.y<uD.y-1?face(c,n,Hc,Hn,bc,bn,tN,sN,uc.y,-un.y):z,fS=p.y>0?face(c,s,Hc,Hs,bc,bs,tS,sS,-uc.y,us.y):z;
 vec3 q=fE+fW+fN+fS;vec4 dn=max(vec4(0),Hc-vec4(He,Hw,Hn,Hs));
 float sl=length(dn)/uDx,T0=rep(bc.g,c.b),av=max(0.,c.r-bc.r-q.x),rn=max(0.,c.g-q.y+q.z);
 vec2 u=((c.g-q.y)*uc+fE.z*ue+fW.z*uw+fN.z*un+fS.z*us)/(rn+1e-9);if(vs>0.)u=mix(u,(e.g*ue+w.g*uw+n.g*un+s.g*us)/vs,.25);
 float E=sl>T0?.14*min(sl-T0,.6)*min(rn,1.2*uDx)*max(0.,1.-rn/(6.*uDx)):0.;E+=.15*uDx*clamp(sl-T0-.11,0.,3.);
 E-=rn*.25*clamp((T0-length(g))*3.,0.,1.)*max(0.,1.-length(u)/.05);E=clamp(E,-rn*.3,av*.25);
 float h=c.r-q.x-E,r=rn+E;if(r<.02*uDx&&sl<T0+.11){h+=r;r=0.;u=vec2(0);}if(E>0.)u*=rn/(r+1e-9);
 vec4 I=vec4(max(-fE.x,0.)+fE.z,max(-fW.x,0.)+fW.z,max(-fN.x,0.)+fN.z,max(-fS.x,0.)+fS.z);float iS=I.x+I.y+I.z+I.w;
 vec3 col=texelFetch(uC,p,0).rgb;float wet=c.b;
 if(iS>1e-8){float A=.0035;col=(col*A+I.x*texelFetch(uC,cl(p+X),0).rgb+I.y*texelFetch(uC,cl(p-X),0).rgb+I.z*texelFetch(uC,cl(p+Y),0).rgb+I.w*texelFetch(uC,cl(p-Y),0).rgb)/(A+iS);
  wet=(wet*.012+I.x*e.b+I.y*w.b+I.z*n.b+I.w*s.b)/(.012+iS);}
 oS=vec4(h,r,wet,c.a);oC=vec4(col,1);oU=vec4(u,0,1);}`;
F.vol =
  HEAD +
  `out vec4 o;uniform sampler2D uVo,uC,uPrev;
void main(){vec2 g=floor(gl_FragCoord.xy);vec2 t=floor(g/TV),q=(mod(g,TV)+.5)/TV;float z=(t.x+t.y*8.+.5)/64.*VH;
 float h=texelFetch(uPrev,ivec2(q*vec2(textureSize(uPrev,0))),0).r;if(z>h-VH/128.)o=vec4(sqrt(textureLod(uC,q,0.).rgb),1);else o=texelFetch(uVo,ivec2(g),0);}`;
F.copyh = HEAD + `out vec4 o;uniform sampler2D uS;void main(){vec4 s=texelFetch(uS,ivec2(gl_FragCoord.xy),0);o=vec4(s.r+s.g,0,0,1);}`;
F.resolve =
  HEAD +
  `out vec4 o;uniform sampler2D uS;uniform ivec2 uD;uniform float uN;
vec4 S(ivec2 p){return texelFetch(uS,clamp(p,ivec2(0),uD-1),0);}float T(int x,int y){vec4 s=S(ivec2(gl_FragCoord.xy)+ivec2(x,y));return s.r+s.g;}
void main(){vec4 c=S(ivec2(gl_FragCoord.xy));float a=T(1,0),b=T(-1,0),d=T(0,1),e=T(0,-1),f=T(1,1),g=T(-1,1),h=T(1,-1),i=T(-1,-1);float N=uN;
 vec2 G=vec2(2.*(a-b)+f+h-g-i,2.*(d-e)+f+g-h-i)*N/8.;o=vec4(c.r+c.g,G,smoothstep(.06,.9,c.g*N));}`;
const BALLS = `uniform int uBn;uniform vec4 uBall[8];`;
F.light =
  HEAD +
  BALLS +
  `out vec4 o;uniform sampler2D uR,uS,uBed,uW;uniform float uN,uWet;
void main(){vec2 x=gl_FragCoord.xy/uN;vec4 r=textureLod(uR,UV(x),0.);vec3 p=vec3(x,r.r+.0012);float j=rnd(uvec3(gl_FragCoord.xy,3)).x;
 float v=1.,t=.0035*(1.+j*.25);for(int i=0;i<30;i++){vec3 q=p+L*t;if(q.z>.5||q.x<0.||q.x>SZ.x||q.y<0.||q.y>SZ.y)break;float h=textureLod(uR,UV(q.xy),0.).r;v=min(v,.5+(q.z-h)/(t*.085+.0006));if(v<=0.)break;t*=1.195;}
 v=smoothstep(0.,1.,clamp(v,0.,1.));
 float ao=0.;for(int k=0;k<8;k++){float a=(float(k)+j)*.7854;vec2 d=vec2(cos(a),sin(a));float m=0.;for(int i=0;i<4;i++){float s=.006*pow(2.3,float(i));float h=textureLod(uR,clamp(UV(x+d*s),0.,1.),float(i)*.7).r;m=max(m,(h-r.r)/s*(1.-.16*float(i)));}ao+=m/sqrt(1.+m*m);}
 ao=1.-ao/8.;
 for(int i=0;i<uBn;i++){vec4 b=uBall[i];vec3 d=b.xyz-p;float k=dot(d,L);if(k>0.){float q=length(d-L*k)-b.w;v*=smoothstep(-.10*k-.002,.10*k+.002,q);}float l=length(d);ao*=1.-.75*pow(min(b.w/l,1.),2.)*clamp(.5+.5*d.z/l+.35,0.,1.);}
 vec4 s=texelFetch(uS,ivec2(gl_FragCoord.xy),0);float bd=texelFetch(uBed,ivec2(gl_FragCoord.xy),0).r;
 float wt=smoothstep(.20,.85,s.b);if(uWet>0.)wt=max(wt,smoothstep(0.,.0015,texelFetch(uW,ivec2(gl_FragCoord.xy),0).r));
 o=vec4(v,clamp(ao,0.,1.),wt,smoothstep(.0004,.0032,r.r-bd));}`;
F.read =
  HEAD +
  `out vec4 o;uniform sampler2D uS,uW;uniform ivec2 uD;uniform vec2 uGd;uniform float uN,uWet;void main(){ivec2 x=ivec2(gl_FragCoord.xy/uGd*vec2(uD));vec4 s=texelFetch(uS,x,0);o=vec4(s.r+s.g,s.g*uN,s.b,uWet>0.?texelFetch(uW,x,0).r:0.);}`;
