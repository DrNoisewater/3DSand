'use strict';
/* Grains in the air: how they fly, land, cast shadows and look. */

/* grains in the air. P0 pos,life  P1 vel,volume  P2 colour,kind */
F.part =
  HEAD +
  BALLS +
  `
layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;layout(location=2)out vec4 o2;
uniform sampler2D uP0,uP1,uP2,uR,uC,uImg;uniform float uDt,uG,uHopV;uniform vec2 uTilt;uniform int uW,uNE,uFrame,uEn;
uniform vec3 uBv[8];uniform ivec2 uEI[8];uniform vec4 uEA[8],uEB[8],uEV[8],uER[8],uEC[8];
void main(){ivec2 ip=ivec2(gl_FragCoord.xy);int i=ip.y*uW+ip.x;vec3 r=rnd(uvec3(ip,uFrame)),r2=rnd(uvec3(ip,uFrame+7919));
 if(i<uNE)for(int e=0;e<uEn;e++){int k=i-uEI[e].x;if(k<0)k+=uNE;if(k<uEI[e].y){
  vec4 A=uEA[e],B=uEB[e],V=uEV[e],Q=uER[e],C=uEC[e];vec3 p=mix(A.xyz,B.xyz,r.x);float a=r.y*6.2832;vec2 d=vec2(cos(a),sin(a));p.xy+=d*A.w*sqrt(r.z);if(B.w>1.5)p.xy=r.xy*SZ;
  float g=rnd(uvec3(ip,uFrame+31)).x;vec3 v=V.xyz+(r2-.5)*V.w+vec3(d*Q.x,Q.y)*(.25+.75*g);
  if(B.w>.5&&B.w<2.5){p.xy=clamp(p.xy,vec2(.003),SZ-.003);p.z=textureLod(uR,UV(p.xy),0.).r+.0025;}else{float t=uDt*fract(r.x*7.31+g);p+=v*t;v.z-=uG*t;}
  float kd=Q.w;vec3 c=C.a>1.5?sqrt(toLin(textureLod(uImg,UV(p.xy),0.).rgb)):C.a>.5?sqrt(textureLod(uC,UV(p.xy),0.).rgb):pow(C.rgb,vec3(1.1));if(kd<.5)c*=.80+.36*g;
  o0=vec4(p,kd==1.?.7+1.1*g:kd==3.?.4+1.3*g*g:kd==0.&&Q.z==0.?.25+.5*g:4.);o1=vec4(v,Q.z);o2=vec4(c,kd/3.);return;}}
 vec4 P=texelFetch(uP0,ip,0),V=texelFetch(uP1,ip,0),C=texelFetch(uP2,ip,0);float kd=floor(C.a*3.+.5);
 if(P.w==-1.){vec4 R=textureLod(uR,UV(P.xy),0.);if(kd==0.&&r.x<.55){float sl=length(R.yz);vec2 d=-R.yz/(sl+.3);P=vec4(P.xy,R.r+.0012,.10+.22*r.y);V=vec4(d*(.12+.30*r.z)+(r2.xy-.5)*.16,.05+.22*r2.z,0.);}else P.w=0.;}
 if(P.w<=0.){P.w=0.;if(i>=uNE){vec4 R=textureLod(uR,r.xy,0.);R.yz+=uTilt;if(R.a>.22&&r.z<.5*R.a){float sl=length(R.yz);vec2 d=-R.yz/(sl+.2);
   P=vec4(r.xy*SZ,R.r+.0012,.10+.26*r2.x);V=vec4(d*(.20+.30*r2.y)+(r2.xz-.5)*.10,.04+.14*r2.z+uHopV*r2.z*r2.y,0.);C=vec4(sqrt(textureLod(uC,r.xy,0.).rgb)*(.80+.36*r2.y),0.);}}
  o0=P;o1=V;o2=C;return;}
 vec3 p=P.xyz,v=V.xyz;float life=P.w-uDt;
 if(kd==1.){v*=exp(-2.6*uDt);v+=(r-.5)*vec3(.5,.5,.3)*uDt*3.;p+=v*uDt;if(all(greaterThan(p.xy,vec2(0)))&&all(lessThan(p.xy,SZ)))p.z=max(p.z,textureLod(uR,UV(p.xy),0.).r+.004);o0=vec4(p,max(life,0.));o1=vec4(v,V.w);o2=C;return;}
 v.z-=uG*uDt;v.xy-=uTilt*uG*uDt;v*=1.-.25*uDt;v.xy+=(r.xy-.5)*.9*uDt;p+=v*uDt;
 for(int b=0;b<uBn;b++){vec3 d=p-uBall[b].xyz;float l=length(d),q=uBall[b].w+.0015;if(l<q){vec3 n=d/l;vec3 rv=v-uBv[b];float k=dot(rv,n);if(k<0.)rv-=(1.25+.3*r.x)*k*n;rv*=.88;v=rv+uBv[b]+(r2-.5)*.10;p=uBall[b].xyz+n*q;}}
 bool in_=p.x>-.012&&p.x<SZ.x+.012&&p.y>-.012&&p.y<SZ.y+.012;
 if(in_&&p.z<BOXH){if(p.x<.003){p.x=.003;v.x=abs(v.x)*.3;}if(p.x>SZ.x-.003){p.x=SZ.x-.003;v.x=-abs(v.x)*.3;}if(p.y<.003){p.y=.003;v.y=abs(v.y)*.3;}if(p.y>SZ.y-.003){p.y=SZ.y-.003;v.y=-abs(v.y)*.3;}
  vec4 R=textureLod(uR,UV(p.xy),0.);if(p.z<=R.r){vec3 n=normalize(vec3(-R.yz,1.));float k=dot(v,n),s=max(-k,0.);p.z=R.r;
   if(V.w==0.){v-=k*n;v*=.86;v.xy-=R.yz/(1.+length(R.yz))*4.*uDt;v+=n*s*.25*r.x;}
   else if(kd==0.&&s>.55&&r.x<.55){v=(v-k*n)*.5+n*s*(.05+.24*r.y*r.z)+(r2-.5)*s*.26;p.z+=.0012;}
   else{o0=vec4(p,-1.);o1=V;o2=C;return;}}}
 else if(p.z<TABLE){o0=vec4(p,0);o1=V;o2=C;return;}
 if(life<=0.)life=V.w!=0.&&in_?-1.:0.;
 o0=vec4(p,life);o1=vec4(v,V.w);o2=C;}`;
const PV = {};
PV.dep =
  HEAD +
  `uniform sampler2D uP0,uP1,uP2;uniform int uW;uniform float uN;out vec4 vC;flat out vec3 vK;
void main(){ivec2 t=ivec2(gl_VertexID%uW,gl_VertexID/uW);vec4 a=texelFetch(uP0,t,0);gl_PointSize=6.;if(a.w!=-1.){gl_Position=vec4(5,5,5,1);return;}
 float vol=texelFetch(uP1,t,0).w;vec4 c=texelFetch(uP2,t,0);float k=floor(c.a*3.+.5);vK=k==2.?(vol<0.?vec3(0,0,-vol*uN*uN*1000.):vec3(0,vol,0)):vec3(vol*uN*uN*1000.,0,0);vC=vec4(c.rgb*c.rgb,1);gl_PointSize=k==2.?15.:6.;gl_Position=vec4(UV(a.xy)*2.-1.,0,1);}`;
F.dep =
  HEAD +
  `in vec4 vC;flat in vec3 vK;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;
void main(){vec2 d=gl_PointCoord-.5;float q=dot(d,d);if(vK.y+vK.z>0.){float m=max(0.,1.-q*4.);o0=vec4(0,vK.y*m,vK.z*m/88.4,0);o1=vec4(0);return;}float w=exp(-q*36./2.6)/8.15;float h=vK.x*w;o0=vec4(h,0,0,0);o1=vec4(vC.rgb*h,h);}`;
PV.psh =
  HEAD +
  `uniform sampler2D uP0,uP2,uR;uniform int uW;flat out float vA;
void main(){ivec2 t=ivec2(gl_VertexID%uW,gl_VertexID/uW);vec4 a=texelFetch(uP0,t,0);float k=floor(texelFetch(uP2,t,0).a*3.+.5);gl_PointSize=2.;if(a.w<=0.||k==1.){gl_Position=vec4(5,5,5,1);return;}
 vec2 q=a.xy;for(int i=0;i<3;i++){float h=textureLod(uR,clamp(UV(q),0.,1.),0.).r;q=a.xy-L.xy/L.z*max(a.z-h,0.);}float d=distance(q,a.xy);gl_PointSize=2.+5.*d;vA=.16/(gl_PointSize*gl_PointSize)*4.;gl_Position=vec4(UV(q)*2.-1.,0,1);}`;
F.psh = HEAD + `flat in float vA;out vec4 o;void main(){vec2 d=gl_PointCoord-.5;o=vec4(vA*max(0.,1.-dot(d,d)*4.)*2.,0,0,1);}`;
/* flying grains */
const VGRN =
  HEAD +
  `uniform sampler2D uP0,uP1,uP2,uR;uniform mat4 uVP;uniform vec2 uRes;uniform int uW;uniform float uShut,uPx,uRad;
out vec2 vQ;flat out vec4 vC;flat out vec4 vK;
void main(){ivec2 t=ivec2(gl_InstanceID%uW,gl_InstanceID/uW);vec4 a=texelFetch(uP0,t,0);gl_Position=vec4(5,5,5,1);if(a.w<=0.)return;vec4 v=texelFetch(uP1,t,0),c=texelFetch(uP2,t,0);float kd=floor(c.a*3.+.5);
 vec4 q1=uVP*vec4(a.xyz,1),q0=uVP*vec4(a.xyz-v.xyz*(kd==1.?0.:uShut),1);if(q1.w<.05)return;vec2 s1=q1.xy/q1.w*uRes*.5,s0=q0.xy/q0.w*uRes*.5;vec2 d=s1-s0;float ln=length(d);vec2 u=ln>.01?d/ln:vec2(1,0),w=vec2(-u.y,u.x);
 vec3 rr=rnd(uvec3(t,77));float wr=uRad*(.65+.7*rr.x);if(kd==1.)wr=.018+.034*(1.-exp(-1.6*(1.8-min(a.w,1.8))))+.016*rr.y;if(kd==2.)wr*=1.7;if(kd==3.)wr*=1.15;
 float r=wr*uPx/q1.w,al=1.;if(r<.72){al=max(r/.72,.35);r=.72;}
 al*=clamp((r*2.2)/(r*1.6+ln*.75),.10,1.);if(kd==1.)al=.017*smoothstep(0.,.5,a.w)*smoothstep(1.9,1.5,a.w)+.002;else if(v.w==0.)al*=smoothstep(0.,.05,a.w);
 if(kd!=1.)al*=smoothstep(1.98,1.55,a.z);
 vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vQ=vec2(k.x*(ln*.5+r+.7),k.y*(r+.7));vec2 s=(s1+s0)*.5+u*vQ.x+w*vQ.y;
 float sun=1.;vec3 p=a.xyz;float st=.012;for(int i=0;i<6;i++){vec3 g=p+L*st;if(any(lessThan(g.xy,vec2(0)))||any(greaterThan(g.xy,SZ)))break;float h=textureLod(uR,UV(g.xy),0.).r;sun=min(sun,smoothstep(-.004,.006,g.z-h));st*=1.9;}
 vC=vec4(c.rgb*c.rgb,al);vK=vec4(r,ln*.5,sun,kd);float z=(q1.z/q1.w)-(kd==1.?.0006:.00004);gl_Position=vec4(s/(uRes*.5),z,1);}`;
F.grn =
  HEAD +
  `in vec2 vQ;flat in vec4 vC;flat in vec4 vK;out vec4 o;uniform vec3 uRt,uUp,uFw;
void main(){if(vK.w==1.){float d=length(vQ)/vK.x;float a=exp(-d*d*3.2)*smoothstep(1.05,.7,d)*vC.a;vec3 c=mix(vC.rgb,vec3(.8,.7,.55),.35)*(SUN*(.10+.30*vK.z)+SKY*.7);o=vec4(c*a,a);return;}
 vec2 q=vec2(max(abs(vQ.x)-vK.y,0.)*sign(vQ.x),vQ.y);float d=length(q);float a=clamp(vK.x+.5-d,0.,1.)*vC.a;if(a<.004)discard;
 vec2 m=q/vK.x;float z=sqrt(max(0.,1.-dot(m,m)));vec3 n=normalize(uRt*m.x+uUp*m.y-uFw*z);float nl=dot(n,L);
 vec3 c=vC.rgb*(SUN*vK.z*(max(nl,0.)*.50+.20)+SKY*(.6+.3*n.z));
 if(vK.w==0.)c+=NIGHT*vec3(.006,.26,.46)*.5;if(vK.w==3.){o=vec4(vC.rgb*9.*a,a);return;}
 if(vK.w==2.){c=(SKY*1.3+SUN*.06)*(.35+.9*pow(z,3.))+SUN*pow(max(nl,0.),8.)*.5+NIGHT*vec3(.01,.30,.45);a*=.55;}
 o=vec4(c*a,a);}`;
