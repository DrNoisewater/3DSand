'use strict';
/* What everything looks like: sand, stone, table, glass, balls, and the finished picture. */

const SAND = `
uniform sampler2D uGr,uR,uLt,uC,uPs,uBed;uniform vec3 uCam;uniform float uTime,uGS;
vec3 sandLit(vec3 p,vec3 N,vec3 base,float wet,float flow,float sun,float ao,vec3 dx,vec3 dy,float wall){
 vec3 V=normalize(uCam-p);vec3 a=abs(N);vec2 u,ux,uy;vec3 T,B;
 if(a.z>.62){u=p.xy;ux=dx.xy;uy=dy.xy;T=vec3(1,0,0);B=vec3(0,1,0);}else if(a.x>a.y){u=p.yz;ux=dx.yz;uy=dy.yz;T=vec3(0,1,0);B=vec3(0,0,1);}else{u=p.xz;ux=dx.xz;uy=dy.xz;T=vec3(1,0,0);B=vec3(0,0,1);}
 float fp=max(length(dx),length(dy))*uGS*112.;/* grains per pixel */
 vec4 g=textureGrad(uGr,u*uGS,ux*uGS,uy*uGS);
 vec4 g2=textureGrad(uGr,u*uGS*.171+.37,ux*uGS*.171,uy*uGS*.171);
 if(flow>.01&&wall<.5){vec2 d=-textureLod(uR,UV(p.xy),0.).yz;d/=length(d)+.05;float t=uTime*7.,p1=fract(t),p2=fract(t+.5);vec2 o1=vec2(floor(t))*.377,o2=vec2(floor(t+.5))*.619+.2;
  vec4 m=mix(textureGrad(uGr,(u-d*.020*p1)*uGS+o1,ux*uGS,uy*uGS),textureGrad(uGr,(u-d*.020*p2)*uGS+o2,ux*uGS,uy*uGS),abs(p1*2.-1.));g=mix(g,m,flow);}
 float near=clamp(1.4-fp*.55,0.,1.);
 vec2 gn=(g.xy*2.-1.)*1.05+(g2.xy*2.-1.)*.30*(1.-wall);
 vec3 n=normalize(N+(T*gn.x+B*gn.y)*mix(1.,.55,wet)*mix(1.,.55,wall));
 float id=g.a,id2=fract(id*17.31),id3=fract(id*43.7);
 vec3 alb=base*(mix(1.,.62+.76*id,near));float lum=dot(base,vec3(.3,.6,.1));
 alb=mix(alb,base*vec3(.20,.17,.15)+.006,near*step(.955,id2));alb=mix(alb,mix(base,vec3(.86,.80,.70),.62),near*step(.90,id3)*step(id2,.955)*smoothstep(.03,.2,lum));
 alb*=mix(1.,.90+.20*g2.a,.7);
 vec3 dry=alb;alb=mix(alb,pow(alb,vec3(1.10))*.60,wet);
 float cav=mix(1.,mix(.34,1.12,smoothstep(.05,.75,g.z)),mix(.45,.95,near));cav*=mix(.86,1.05,g2.z);
 float nl=dot(n,L),Nl=dot(N,L),nv=max(dot(n,V),.02);float s=sun*smoothstep(-.06,.22,Nl);
 float l0=max(nl,0.);float st=dot(L,V)-l0*nv;float on=l0*(.80+.36*(st>0.?st/max(max(l0,nv),.05):st));on=max(on,0.);
 vec3 dif=SUN*s*on/PI*2.;
 dif+=SUN*sun*vec3(1.,.50,.24)*.085*max(0.,(Nl+.45)/1.45);
 float up=.5+.5*n.z;vec3 amb=SKY*mix(.42,1.,up)*ao+SUN*base*.20*(1.-ao*.55)*(.35+.65*sun)*ao;
 vec3 fd=FL.xyz-p;dif+=vec3(1.,.50,.18)*FL.w*max(dot(n,normalize(fd)),0.)/(dot(fd,fd)+.012);
 vec3 c=alb*(dif*cav+amb*cav);
 /* at night, sand that moves glows like a bioluminescent beach */
 c+=NIGHT*flow*vec3(.006,.30,.52)*(.30+1.7*step(.55,id)*g.z);
 vec3 H=normalize(L+V);
 float sp=pow(max(dot(n,H),0.),mix(22.,34.,wet))*mix(.05,.16,wet);c+=SUN*s*sp*.35;
 /* sparkle: whichever grain happens to face the light */
 float lv=max(0.,log2(max(fp,.001)));float q=exp2(floor(lv));vec3 h=rnd(uvec3(ivec3(floor(vec3(u*uGS*112./q,q*7.+a.x*3.))+4096.)));
 vec2 fc=fract(u*uGS*112./q)-.5;float spot=lv<.5?smoothstep(.34,.16,length(fc+(h.yz-.5)*.3)):1.;vec3 m=normalize(N*1.1+(h*2.-1.)*1.5);float gl=pow(max(dot(m,H),0.),1500.);c+=SUN*s*gl*spot*(1.-wet)*mix(.6,6.,near)*(.12+dry*1.2)*(1.-.75*wall);
 return c;}
vec3 stoneLit(vec3 p,vec3 N,vec4 bd,float sun,float ao){vec2 pq=p.xy+p.z*vec2(.83,-.56);float n=fbm(pq*38.),m=fbm(pq*150.);vec3 a=mix(vec3(.052,.050,.050),vec3(.105,.098,.090),n);a=mix(a,mix(vec3(.23,.17,.115),vec3(.42,.34,.25),m),bd.b);float gl=.25;
 if(bd.a>.004){/* a river stone: grey, rust or slate, with veins and speckle */float t=bd.a;vec3 b=t<.35?vec3(.20,.21,.215):t<.65?vec3(.235,.175,.140):vec3(.105,.120,.130);
  float w=fbm(pq*9.+t*40.),v=smoothstep(.035,.0,abs(fract(w*3.+p.z*6.*t)-.5)-.015);a=b*(.72+.65*n)*(.86+.3*m);a=mix(a,vec3(.42,.41,.38),v*.45*step(.3,fract(t*13.)));a*=.80+.5*step(.62,m)*step(.5,n);gl=.42;}
 vec3 k=normalize(N+vec3(m-.5,n-.5,0)*(bd.a>.004?.10:.25));vec3 V=normalize(uCam-p);float s=pow(max(dot(k,normalize(L+V)),0.),30.)*gl;vec3 fd=FL.xyz-p;
 return a*(SUN*sun*max(dot(k,L),0.)*.64+SKY*ao*(.6+.4*k.z)+vec3(1.,.5,.18)*FL.w*max(dot(k,normalize(fd)),0.)/(dot(fd,fd)+.012))+SUN*sun*s*.14;}
`;
const VTOP =
  HEAD +
  `uniform sampler2D uR;uniform mat4 uVP;uniform ivec2 uM;out vec3 vP;
void main(){vec2 u=vec2(gl_VertexID%(uM.x+1),gl_VertexID/(uM.x+1))/vec2(uM);float h=textureLod(uR,u,0.).r;vP=vec3(u*SZ,h);gl_Position=uVP*vec4(vP,1);}`;
F.top =
  HEAD +
  SAND +
  `in vec3 vP;out vec4 o;uniform vec4 uHole[4];
void main(){vec3 dx=dFdx(vP),dy=dFdy(vP);vec2 uv=UV(vP.xy);vec4 r=texture(uR,uv);vec3 N=normalize(vec3(-r.yz,1.));vec4 l=texture(uLt,uv);float sh=exp(-1.7*texture(uPs,uv).r);
 vec3 b=texture(uC,uv).rgb;vec3 c=sandLit(vP,N,b,l.b,r.a,l.r*sh,l.g,dx,dy,0.);
 if(l.a<.995){vec4 bd=texture(uBed,uv);vec4 g=texture(uGr,vP.xy*uGS);float k=smoothstep(.0,.3,l.a-g.a*.7);vec3 st=stoneLit(vP,N,bd,l.r*sh,l.g)*mix(1.,.62,l.b);
  for(int i=0;i<4;i++)if(uHole[i].w>0.){float q=length(vP.xy-uHole[i].xy)/uHole[i].z;st*=smoothstep(.82,1.,q);k*=smoothstep(.80,.95,q);}c=mix(st,c,k);}
 o=vec4(c,distance(uCam,vP));}`;
const VSIDE =
  HEAD +
  `uniform sampler2D uR;uniform mat4 uVP;uniform int uM;out vec3 vP;flat out vec3 vN;
void main(){int s=gl_InstanceID;float t=float(gl_VertexID/2)/float(uM);vec2 u=s==0?vec2(t,0):s==1?vec2(1,t):s==2?vec2(1.-t,1):vec2(0,1.-t);vN=s==0?vec3(0,-1,0):s==1?vec3(1,0,0):s==2?vec3(0,1,0):vec3(-1,0,0);
 float h=textureLod(uR,u,0.).r;vP=vec3(u*SZ,(gl_VertexID&1)==0?0.:h);gl_Position=uVP*vec4(vP,1);}`;
F.side =
  HEAD +
  VOLF +
  SAND +
  `in vec3 vP;flat in vec3 vN;out vec4 o;
void main(){vec3 dx=dFdx(vP),dy=dFdy(vP);if(dot(uCam-vP,vN)<0.)discard;vec2 u=abs(vN.x)>.5?vP.yz:vP.xz;vec4 g=texture(uGr,u*uGS);vec4 r=texture(uR,UV(vP.xy));vec4 l=texture(uLt,UV(vP.xy));
 vec3 j=(fract(g.a*vec3(1.,17.3,71.7))-.5);vec3 q=vP+vec3(j.xy*.012,j.z*.0085);vec3 b=volS(vec3(clamp(q.xy,vec2(.002),SZ-.002),min(q.z,r.r-.003)));
 float d=r.r-vP.z;float ao=mix(.62,.95,smoothstep(.0,.10,vP.z));float wet=l.b*smoothstep(.05,.0,d);
 vec3 c=sandLit(vP,vN,b,wet,r.a*smoothstep(.02,.0,d),.92,ao*.92,dx,dy,1.);
 vec4 bd=texture(uBed,UV(vP.xy));if(bd.a>.004&&vP.z<bd.r)c=stoneLit(vP.zxy+vP,vN,bd,.92,ao*.8);o=vec4(c,distance(uCam,vP));}`;
/* table, plinth */
const VPLANE =
  HEAD +
  `uniform mat4 uVP;out vec3 vP;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vP=vec3(SZ*.5+q*10.,TABLE);gl_Position=uVP*vec4(vP,1);}`;
const BACK = `
uniform vec2 uRes;
vec3 back(vec2 f){vec2 q=f/uRes;float d=length((q-vec2(.36,.70))*vec2(uRes.x/uRes.y,1.)*vec2(.9,1.));return mix(BG0,BG1,smoothstep(0.,.95,d));}
`;
F.plane =
  HEAD +
  BACK +
  `in vec3 vP;out vec4 o;uniform sampler2D uR,uGr;uniform vec3 uCam,uAcc;
void main(){float D=distance(uCam,vP);vec2 x=vP.xy;vec2 q=abs(x-SZ*.5)-(SZ*.5+.03);float sd=length(max(q,0.))+min(max(q.x,q.y),0.);
 float v=1.;vec2 iv=1./L.xy,ta=(-vP.xy)*iv,tb=(SZ-vP.xy)*iv,mn=min(ta,tb),mx=max(ta,tb);float t0=max(max(mn.x,mn.y),.0),t1=min(min(mx.x,mx.y),.55/L.z);
 if(t1>t0)for(int i=0;i<24;i++){float t=mix(t0,t1,(float(i)+.5)/24.);vec3 r=vP+L*t;float h=textureLod(uR,UV(r.xy),2.).r;v=min(v,.5+(r.z-h)/(t*.075+.004));}
 v=mix(1.,clamp(v,0.,1.),t1>t0?smoothstep(0.,.05,t1-t0):0.);
 {vec2 ta=(-.022-vP.xy)*iv,tb=(SZ+.022-vP.xy)*iv,mn=min(ta,tb),mx=max(ta,tb);float a=max(max(mn.x,mn.y),0.),b=min(min(mx.x,mx.y),.05/L.z);v*=1.-smoothstep(-.004,.004,b-a);}
 v=mix(.0,1.,smoothstep(0.,1.,clamp(v,0.,1.)));float ao=mix(.34,1.,1.-exp(-max(sd,0.)*7.));
 float n=fbm(x*7.),m=vn(x*420.);vec3 a=vec3(.050,.092,.118)*(.93+.12*n)*(.95+.10*m);
 vec3 c=a*(SUN*L.z*.5*v+SKY*.85*ao);
 vec4 g=texture(uGr,x*2.6);float near=exp(-max(sd,0.)*7.);float k=step(1.-.05*near*near,g.a)*step(.55,g.z);c=mix(c,uAcc*(SUN*max(dot(normalize(vec3(g.xy*2.-1.,1.)),L),0.)*.6*v+SKY*ao),k);
 c+=a*vec3(1.,.5,.18)*FL.w*.7/(dot(FL.xyz-vP,FL.xyz-vP)+.05);float f=smoothstep(.9,3.6,length(x-SZ*.45)-max(SZ.x,SZ.y)*.35);o=vec4(mix(c,back(gl_FragCoord.xy),f),D);}`;
const VBOX =
  HEAD +
  `uniform mat4 uVP;uniform vec3 uLo,uHi;out vec3 vP;flat out vec3 vN;
const int I[36]=int[36](0,2,1,1,2,3,4,5,6,5,7,6,0,1,4,1,5,4,2,6,3,3,6,7,0,4,2,2,4,6,1,3,5,3,7,5);
void main(){int k=I[gl_VertexID];vec3 q=vec3(k&1,(k>>1)&1,k>>2);int f=gl_VertexID/6;vN=f==0?vec3(0,0,-1):f==1?vec3(0,0,1):f==2?vec3(0,-1,0):f==3?vec3(0,1,0):f==4?vec3(-1,0,0):vec3(1,0,0);vP=mix(uLo,uHi,q);gl_Position=uVP*vec4(vP,1);}`;
F.plinth =
  HEAD +
  ENV +
  `in vec3 vP;flat in vec3 vN;out vec4 o;uniform vec3 uCam;
void main(){vec3 V=normalize(uCam-vP);vec2 u=abs(vN.x)>.5?vP.yz:abs(vN.y)>.5?vP.xz:vP.xy;float n=vn(u*vec2(9.,700.))*.5+vn(u*vec2(40.,1500.))*.5;vec3 N=normalize(vN+vec3(0,0,(n-.5)*.10));
 vec3 a=vec3(.060,.055,.050);float e=smoothstep(.0035,.0,abs(vP.z+.002))+smoothstep(.0035,0.,abs(vP.z-TABLE));vec3 r=reflect(-V,N);float F=.06+.5*pow(1.-clamp(dot(N,V),0.,1.),5.);
 vec3 c=a*(SUN*max(dot(N,L),0.)*.6+SKY*.6)+env(r)*F*(.7+.6*n);c+=e*vec3(.20,.19,.17)*(.3+max(dot(vN,L),0.))*(SKY.g/.40);c*=mix(.45,1.,smoothstep(TABLE,TABLE+.03,vP.z));o=vec4(c,distance(uCam,vP));}`;
F.glass =
  HEAD +
  ENV +
  `in vec3 vP;flat in vec3 vN;out vec4 o;uniform vec3 uCam;uniform float uEdge;
void main(){vec3 V=normalize(uCam-vP);float nv=abs(dot(vN,V));vec3 n=dot(vN,V)<0.?-vN:vN;float F=.035+.9*pow(1.-min(nv,1.),5.);vec3 r=env(reflect(-V,n));
 if(uEdge>.5){float k=abs(vN.z)>.5?1.:.5;k*=.55+.45*vn(vec2(vP.x*2.+vP.y*3.,vP.z*5.)*1.7);vec3 c=vec3(.20,.33,.31)*(.35+.65*k)*(SKY.g/.40)+r*(.10+F)+SUN*pow(max(dot(reflect(-V,n),L),0.),40.)*.6;o=vec4(c*.62,.62*k*.8);return;}
 float sm=smoothstep(.55,.9,fbm(vP.xy*3.+vP.z*4.))*.010;vec3 c=r*F+vec3(.010,.016,.015)+sm*vec3(.8,1.,1.)*.5;o=vec4(c,.025+F*.7);}`;
const VBALL =
  HEAD +
  `uniform mat4 uVP;uniform vec4 uBall[8],uBq[8];uniform float uBk[8];uniform vec3 uCam;out vec3 vP;flat out vec4 vB,vQ;flat out float vK;
void main(){vec4 b=uBall[gl_InstanceID];vB=b;vQ=uBq[gl_InstanceID];vK=uBk[gl_InstanceID];vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec3 f=normalize(uCam-b.xyz);vec3 r=normalize(cross(vec3(0,0,1),f)),u=cross(f,r);vP=b.xyz+(r*q.x+u*q.y)*b.w*1.12+f*b.w;gl_Position=uVP*vec4(vP,1);}`;
/* what a shiny thing sees: the sand, marched, then the room */
const MIRROR = `uniform sampler2D uR,uC,uLt;
vec3 scene(vec3 p,vec3 d,int n){if(d.z<.55){float t=.006;vec3 q=p;for(int i=0;i<n;i++){q=p+d*t;if(q.x<0.||q.x>SZ.x||q.y<0.||q.y>SZ.y||q.z>.5)break;vec2 uv=UV(q.xy);float h=textureLod(uR,uv,1.).r;float g=q.z-h;if(g<.0015){vec4 r=textureLod(uR,uv,1.),l=textureLod(uLt,uv,0.);vec3 n=normalize(vec3(-r.yz,1.));vec3 a=textureLod(uC,uv,0.).rgb*mix(1.,.55,l.b);return a*(SUN*l.r*max(dot(n,L),0.)*.62+SKY*l.g+SUN*a*.12)+NIGHT*r.a*vec3(.01,.42,.62)*.5;}t+=max(g*.62,.0035);}
  if(d.z<0.){float k=(TABLE-p.z)/d.z;vec2 x=p.xy+d.xy*k;return mix(vec3(.060,.10,.120)*(SUN*L.z*.5+SKY*.7),env(d),smoothstep(.8,3.,length(x-SZ*.5)-max(SZ.x,SZ.y)*.3));}}return env(d);}
`;
F.ball =
  HEAD +
  ENV +
  MIRROR +
  `in vec3 vP;flat in vec4 vB,vQ;flat in float vK;out vec4 o;uniform mat4 uVP;uniform vec3 uCam;uniform float uTime;
vec3 unrot(vec3 v){vec3 q=-vQ.xyz;return v+2.*cross(q,cross(q,v)+vQ.w*v);}
void main(){vec3 d=normalize(vP-uCam),e=uCam-vB.xyz;float b=dot(e,d),c=dot(e,e)-vB.w*vB.w,D=b*b-c;if(D<0.)discard;float t=-b-sqrt(D);vec3 p=uCam+d*t,n=(p-vB.xyz)/vB.w;float F=pow(1.-clamp(dot(n,-d),0.,1.),5.);vec3 col;
 if(vK==2.){/* meteor: black rock with fire in the cracks */vec3 m=unrot(n);float f=fbm(m.xy*3.+m.z*2.7),g=fbm(m.yz*6.-m.x*4.);float k=smoothstep(.10,.0,abs(f-.5))+smoothstep(.07,0.,abs(g-.48));col=vec3(.03,.025,.02)*SKY+vec3(9.,2.6,.45)*(.22+k*1.5)+vec3(10.,4.5,1.2)*pow(1.-max(dot(n,-d),0.),2.)*.6;}
 else if(vK==1.){/* beach ball */vec3 m=unrot(n);float a=(atan(m.y,m.x)/6.2832+.5)*6.;int s=int(floor(a))%6;vec3 k=s==0?vec3(.80,.05,.04):s==2?vec3(.02,.22,.62):s==4?vec3(.88,.55,.03):vec3(.82,.80,.76);float sm=smoothstep(.0,.03,min(fract(a),1.-fract(a)));k*=mix(.75,1.,sm);if(abs(m.z)>.94)k=vec3(.82,.80,.76);
  float nl=dot(n,L);float up=.5+.5*n.z;col=k*(SUN*(max(nl,0.)*.60+.05*max(0.,nl+.4))+SKY*(.45+.75*up)+SUN*textureLod(uC,clamp(UV(vB.xy),0.,1.),2.).rgb*.16*(1.-up));col+=scene(p+n*.002,reflect(d,n),24)*(.035+.6*F);col+=SUN*pow(max(dot(reflect(d,n),L),0.),180.)*1.2;}
 else{float s=rnd(uvec3(ivec3(n*90.+200.))).x;vec3 m=normalize(n+(s-.5)*.012);vec3 r=reflect(d,m);
  col=scene(p+n*.002,r,40)*mix(vec3(.60,.585,.57),vec3(1),F);col+=SUN*pow(max(dot(r,L),0.),900.)*9.+SUN*pow(max(dot(r,L),0.),60.)*.10;}
 if(vK!=2.){vec3 fd=FL.xyz-p;col+=vec3(1.,.5,.18)*FL.w*.25*max(dot(n,normalize(fd)),0.)/(dot(fd,fd)+.02);
  if(p.x>0.&&p.x<SZ.x&&p.y>0.&&p.y<SZ.y){float h=textureLod(uR,UV(p.xy),0.).r;float a=p.z-h;col*=mix(.42,1.,smoothstep(0.,.020,a));vec3 sc=textureLod(uC,UV(p.xy),0.).rgb;float du=smoothstep(.030,.0,a)*step(.45,rnd(uvec3(ivec3(p*620.+9.))).x);col=mix(col,sc*(SUN*max(dot(n,L),0.)*.4+SKY*.6),du*.55);}}
 vec4 q=uVP*vec4(p,1);gl_FragDepth=clamp(q.z/q.w*.5+.5,0.,1.);o=vec4(col,t);}`;
/* post */
F.down =
  HEAD +
  `out vec4 o;uniform sampler2D uT;uniform vec2 uPxl;uniform float uFirst;void main(){vec2 u=gl_FragCoord.xy*uPxl;vec2 h=uPxl*.5;vec3 c=(texture(uT,u+vec2(-h.x,-h.y)).rgb+texture(uT,u+vec2(h.x,-h.y)).rgb+texture(uT,u+vec2(-h.x,h.y)).rgb+texture(uT,u+h).rgb)*.25;
 if(uFirst>.5){c=min(c,vec3(24.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(.9,2.6,l);}o=vec4(c,1);}`;
F.up =
  HEAD +
  `out vec4 o;uniform sampler2D uT;uniform vec2 uPxl,uSrc;uniform float uA;void main(){vec2 u=gl_FragCoord.xy*uPxl;vec2 h=uSrc;vec3 c=texture(uT,u).rgb*4.;c+=(texture(uT,u+vec2(h.x,0)).rgb+texture(uT,u-vec2(h.x,0)).rgb+texture(uT,u+vec2(0,h.y)).rgb+texture(uT,u-vec2(0,h.y)).rgb)*2.;c+=texture(uT,u+h).rgb+texture(uT,u-h).rgb+texture(uT,u+vec2(h.x,-h.y)).rgb+texture(uT,u+vec2(-h.x,h.y)).rgb;o=vec4(c/16.*uA,1);}`;
F.back = HEAD + BACK + `out vec4 o;void main(){o=vec4(back(gl_FragCoord.xy),60.);}`;
F.post =
  HEAD +
  `out vec4 o;uniform sampler2D uT,uB;uniform vec2 uOut;uniform float uFoc,uAp,uFr,uBloom,uExp;
vec3 aces(vec3 x){const mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(b*x,0.,1.);}
float coc(float d){return clamp(abs(d-uFoc)/d*uAp,0.,uAp*.10);}
void main(){vec2 u=gl_FragCoord.xy/uOut;vec2 px=1./vec2(textureSize(uT,0));vec4 c=texture(uT,u);float r=coc(c.a);vec3 s=c.rgb;float w=1.;
 if(r>.6){float a0=rnd(uvec3(gl_FragCoord.xy,1)).x*6.283;for(int i=1;i<=18;i++){float q=sqrt(float(i)/18.),a=a0+float(i)*2.39996;vec4 t=texture(uT,u+vec2(cos(a),sin(a))*q*r*px);float k=(t.a>c.a-.05||coc(t.a)>q*r*.8)?1.:.12;s+=min(t.rgb,vec3(5.))*k;w+=k;}s/=w;}
 s+=texture(uB,u).rgb*uBloom;s*=1.02;vec2 v=u-.5;s*=1.-.38*dot(v,v);/* the eye loses warm colours by moonlight */if(NIGHT>0.){float y=dot(s,vec3(.25,.55,.20)),b=clamp(1.-3.*(s.b-s.r)/(y+.02),0.,1.);s=mix(s,y*vec3(.50,.78,1.30),NIGHT*.62*b);}s=aces(s*1.05*uExp);s=pow(s,vec3(1./2.2));s=mix(vec3(dot(s,vec3(.3,.59,.11))),s,1.06);
 float g=rnd(uvec3(gl_FragCoord.xy,int(uFr))).x-.5;o=vec4(s+g*.014,1);}`;
