'use strict';
/* How the water behaves, and how it looks. */

/* shallow water over the sand: depth, velocity (cells a step) and the sand it carries */
F.wat =
  HEAD +
  ERODE +
  `out vec4 o;uniform sampler2D uS,uW,uBed,uDep;uniform ivec2 uD;uniform float uDx,uG,uDt,uFirst,uN;uniform vec2 uTilt;uniform vec4 uHole[4],uSpring;
ivec2 cl(ivec2 p){return clamp(p,ivec2(0),uD-1);}
ivec2 P0;float H(ivec2 q){q=cl(q);vec4 s=texelFetch(uS,q,0);return s.r+s.g+dot(uTilt,vec2(q-P0))*uDx;}
vec4 W(ivec2 q){return texelFetch(uW,cl(q),0);}
const float EP=2e-5;
/* a neighbour's surface: dry ground above the water acts as a bank, not a slope */
float et(float ec,float hn,float dn){return dn>EP?hn+dn:min(hn,ec);}
vec2 push(vec4 w,float ec,float e,float a,float n,float s){if(w.r<=EP)return vec2(0);vec2 g=vec2(e-a,n-s)*.5/uDx;float G=min(uG,.30*uDx/max(w.r,uDx));vec2 u=w.gb-g*G/sqrt(1.+.5*dot(g,g));
 float v=length(u);u/=1.+.004+.055*v*uDx/max(w.r,.12*uDx);v=length(u);return v>.40?u*.40/v:u;}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);P0=p;const ivec2 X=ivec2(1,0),Y=ivec2(0,1);vec4 c=W(p),e=W(p+X),w=W(p-X),n=W(p+Y),s=W(p-Y);vec4 S0=texelFetch(uS,p,0);float hc=S0.r+S0.g;vec2 x=gl_FragCoord.xy/uN;
 float add=0.;if(uFirst>0.){add=texelFetch(uDep,p,0).b*.001;if(uSpring.w>0.)add+=uSpring.w*uDt*smoothstep(uSpring.z,uSpring.z*.3,length(x-uSpring.xy));}
 if(c.r+e.r+w.r+n.r+s.r+add<=0.){o=vec4(0,0,0,0);return;}
 float he=H(p+X),hw=H(p-X),hn=H(p+Y),hs=H(p-Y),hne=H(p+X+Y),hnw=H(p-X+Y),hse=H(p+X-Y),hsw=H(p-X-Y),hee=H(p+2*X),hww=H(p-2*X),hnn=H(p+2*Y),hss=H(p-2*Y);
 float ne=W(p+X+Y).r,nw=W(p-X+Y).r,se=W(p+X-Y).r,sw=W(p-X-Y).r,ee=W(p+2*X).r,ww=W(p-2*X).r,nn=W(p+2*Y).r,ss=W(p-2*Y).r;
 float Ec=hc+c.r,Ee=he+e.r,Ew=hw+w.r,En=hn+n.r,Es=hs+s.r;
 vec2 uc=push(c,Ec,et(Ec,he,e.r),et(Ec,hw,w.r),et(Ec,hn,n.r),et(Ec,hs,s.r)),
 ue=push(e,Ee,et(Ee,hee,ee),et(Ee,hc,c.r),et(Ee,hne,ne),et(Ee,hse,se)),uw=push(w,Ew,et(Ew,hc,c.r),et(Ew,hww,ww),et(Ew,hnw,nw),et(Ew,hsw,sw)),
 un=push(n,En,et(En,hne,ne),et(En,hnw,nw),et(En,hnn,nn),et(En,hc,c.r)),us=push(s,Es,et(Es,hse,se),et(Es,hsw,sw),et(Es,hc,c.r),et(Es,hss,ss));
 #define FX(ok,uo,ui,d2,E2,h2) (ok?vec2(E2>h2-1.&&h2>Ec?0.:max(uo,0.)*c.r+max(clamp(.10*(Ec-E2),-.10*d2,.10*c.r),0.),hc>E2?0.:max(ui,0.)*d2+max(-clamp(.10*(Ec-E2),-.10*d2,.10*c.r),0.)):vec2(0))
 vec2 fE=FX(p.x<uD.x-1,uc.x,-ue.x,e.r,Ee,he),fW=FX(p.x>0,-uc.x,uw.x,w.r,Ew,hw),fN=FX(p.y<uD.y-1,uc.y,-un.y,n.r,En,hn),fS=FX(p.y>0,-uc.y,us.y,s.r,Es,hs);
 float out_=fE.x+fW.x+fN.x+fS.x,in_=fE.y+fW.y+fN.y+fS.y,d=max(0.,c.r-out_+in_);
 vec2 u=((c.r-out_)*uc+fE.y*ue+fW.y*uw+fN.y*un+fS.y*us)/(d+1e-9);
 float q=c.a*(1.-out_/max(c.r,1e-9))+fE.y*e.a/max(e.r,1e-9)+fW.y*w.a/max(w.r,1e-9)+fN.y*n.a/max(n.r,1e-9)+fS.y*s.a/max(s.r,1e-9);
 if(uFirst>0.){q+=lift(c,S0.r-texelFetch(uBed,p,0).r);u*=d/(d+add+1e-9);d+=add;d=max(0.,d-uDt*(.00022+.010*smoothstep(.55,.0,S0.b)*step(d,.0014)));
  for(int i=0;i<4;i++)if(uHole[i].w>0.&&length(x-uHole[i].xy)<uHole[i].z*1.1)d*=.35;d=min(d,max(0.,.452-hc));}
 if(d<EP){d=0.;u=vec2(0);}o=vec4(d,u,max(q,0.));}`;
/* water surface for drawing: level carried a cell past the shore so the waterline is smooth */
F.wres =
  HEAD +
  `out vec4 o;uniform sampler2D uS,uW;uniform ivec2 uD;uniform float uN;
vec2 D(ivec2 p){p=clamp(p,ivec2(0),uD-1);float d=texelFetch(uW,p,0).r;vec4 s=texelFetch(uS,p,0);return vec2(s.r+s.g+d,d>4e-5?1.:0.);}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);float S=0.,K=0.;vec2 A=vec2(0),B=vec2(0),c=D(p);
 for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 q=D(p+ivec2(i,j));float w=q.y*exp(-float(i*i+j*j)*.42);S+=q.x*w;K+=w;A+=vec2(i,j)*q.x*w;B+=vec2(i,j)*w;}
 if(K<.02){o=vec4(c.x-.02,0,0,0);return;}float m=S/K;vec2 G=A-B*m;
 float e=c.y>0.?mix(c.x,m,.6):m-.0008;vec4 w=texelFetch(uW,p,0);o=vec4(e,G/K*uN*.85,c.y>0.?length(w.gb):0.);}`;
const VWAT =
  HEAD +
  `uniform sampler2D uWr;uniform mat4 uVP;uniform ivec2 uM;out vec3 vP;
void main(){vec2 u=vec2(gl_VertexID%(uM.x+1),gl_VertexID/(uM.x+1))/vec2(uM);vP=vec3(u*SZ,textureLod(uWr,u,0.).r);gl_Position=uVP*vec4(vP,1);}`;
F.watt =
  HEAD +
  ENV +
  MIRROR +
  `in vec3 vP;out vec4 o;uniform sampler2D uWr,uGr;uniform vec3 uCam;uniform float uTime,uGS;
vec2 rn(vec2 p,float l){return textureLod(uGr,p,l).xy*2.-1.;}
void main(){vec2 uv=UV(vP.xy);vec4 w=texture(uWr,uv);float d=w.r-textureLod(uR,uv,0.).r;if(d<.00015)discard;vec3 V=normalize(uCam-vP);float t=uTime,sp=w.a;
 vec2 r=rn(vP.xy*.62+vec2(t*.021,t*.013),4.2)+rn(vP.xy*.95-vec2(t*.017,-t*.024),3.6)*.8;r+=(rn(vP.xy*2.3+vec2(t*.13,t*.09),3.)+rn(vP.xy*2.9-vec2(t*.11,t*.15),3.))*smoothstep(.03,.25,sp)*1.4;
 float sh=smoothstep(0.,.012,d);vec3 n=normalize(vec3(-w.gb*.9+r*(.05+.30*smoothstep(.02,.3,sp))*mix(.4,1.,sh),1.));
 /* bend the view ray and look the bottom up */
 vec3 rf=refract(-V,n,.75);vec3 q=vP;float l=d/max(-rf.z,.25);for(int i=0;i<2;i++){q=vP+rf*l;l+=(q.z-textureLod(uR,UV(clamp(q.xy,vec2(.002),SZ-.002)),0.).r)/max(-rf.z,.3)*.8;}
 q=vP+rf*l;vec2 qv=UV(clamp(q.xy,vec2(.002),SZ-.002));vec4 rb=textureLod(uR,qv,0.),lt=textureLod(uLt,qv,0.);vec3 bn=normalize(vec3(-rb.yz,1.));vec4 g=texture(uGr,q.xy*uGS);
 float ca=0.;{vec2 k=q.xy*13.+n.xy*1.2;float a=fbm(k*1.3+t*.45),b=fbm(k*1.7-t*.38+9.);ca=pow(1.-abs(a-b),12.);}
 vec3 bc=textureLod(uC,qv,0.).rgb*.60*(.72+.55*g.a);vec3 bot=bc*(SUN*lt.r*max(dot(bn,L),0.)*.60*(.80+.75*ca*smoothstep(.002,.02,d)*exp(-d*9.))+SKY*lt.g);
 vec3 ab=exp(-l*vec3(19.,5.2,4.0));vec3 deep=(SUN*lt.r*.05+SKY*.42)*vec3(.06,.40,.42);vec3 c=bot*ab+deep*(1.-ab);
 float F=.02+.98*pow(1.-clamp(dot(n,V),0.,1.),5.);vec3 R=reflect(-V,n);R.z=abs(R.z);c=mix(c,scene(vP+vec3(0,0,.003),R,20),F);c+=SUN*lt.r*pow(max(dot(R,L),0.),520.)*3.2;
 float fo=smoothstep(.16,.38,sp)*smoothstep(.40,.72,.5*texture(uGr,vP.xy*2.1+vec2(t*.2,0)).b+.5*vn(vP.xy*60.+t*2.))*sh;c=mix(c,(SUN*lt.r*.24+SKY*.9),fo*.75);
 c+=NIGHT*vec3(.01,.50,.72)*(smoothstep(.05,.30,sp)*(.25+fo)+.05*ca);
 float a=smoothstep(.0001,.0045,d);o=vec4(c*a,a);}`;
const VWSD =
  HEAD +
  `uniform sampler2D uR,uWr;uniform mat4 uVP;uniform int uMs;out vec3 vP;flat out vec3 vN;out float vT;
void main(){int s=gl_InstanceID;float t=float(gl_VertexID/2)/float(uMs);vec2 u=s==0?vec2(t,0):s==1?vec2(1,t):s==2?vec2(1.-t,1):vec2(0,1.-t);vN=s==0?vec3(0,-1,0):s==1?vec3(1,0,0):s==2?vec3(0,1,0):vec3(-1,0,0);
 float h=textureLod(uR,u,0.).r,e=max(h,textureLod(uWr,u,0.).r);vT=e;vP=vec3(u*SZ,(gl_VertexID&1)==0?h:e);gl_Position=uVP*vec4(vP,1);}`;
F.wsd =
  HEAD +
  ENV +
  `in vec3 vP;flat in vec3 vN;in float vT;out vec4 o;uniform vec3 uCam;uniform float uTime;
void main(){if(dot(uCam-vP,vN)<0.)discard;float d=vT-vP.z;vec3 c=(SUN*.055*(.5+.5*max(dot(vN,L),0.))+SKY*.40)*mix(vec3(.16,.62,.62),vec3(.05,.34,.38),smoothstep(0.,.14,d));float k=pow(1.-abs(vn(vP.xz*22.+vP.yz*22.+uTime*.6)-vn(vP.zx*27.+vP.y*27.-uTime*.5)),8.);c+=SUN*.035*k*exp(-d*14.);
 float e=smoothstep(.0045,.0,d);c+=e*(SKY*.9+SUN*.08);float a=.62+.25*e;o=vec4(c*a,a);}`;
