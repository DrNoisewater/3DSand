'use strict';
/* Shared by every shader: tank size, light, noise, the room that shiny things reflect, and the grain texture. */

const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
#define PI 3.14159265
const float BOXH=.46,VH=.56,TABLE=-.05;
/* set for every program: tank size, layer-atlas tile, sun, sky, how much night, backdrop, flash */
uniform vec2 SZ,TV;uniform vec3 L,SUN,SKY,BG0,BG1;uniform float NIGHT;uniform vec4 FL;
#define UV(q_) ((q_)/SZ)
uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 rnd(uvec3 v){return vec3(pcg(v))/4294967296.;}
float vn(vec2 p){ivec2 i=ivec2(floor(p));vec2 f=fract(p);f=f*f*(3.-2.*f);
 #define H_(a,b) rnd(uvec3(i+ivec2(a,b)+4096,7)).x
 return mix(mix(H_(0,0),H_(1,0),f.x),mix(H_(0,1),H_(1,1),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}
vec3 toLin(vec3 c){return pow(c,vec3(2.2));}
`;
const VOLF = `
uniform sampler2D uVol;
vec3 volS(vec3 p){float z=clamp(p.z/VH*64.-.5,0.,62.999);float a=floor(z);vec2 q=clamp(UV(p.xy)*TV,vec2(.5),TV-.5),A=TV*8.;
 vec2 t0=vec2(mod(a,8.),floor(a/8.)),t1=vec2(mod(a+1.,8.),floor((a+1.)/8.));
 vec3 c=mix(textureLod(uVol,(t0*TV+q)/A,0.).rgb,textureLod(uVol,(t1*TV+q)/A,0.).rgb,z-a);return c*c;}
`;
const ENV = `
vec3 env(vec3 d){
 vec3 c=mix(vec3(.045,.065,.066),vec3(.17,.235,.235),smoothstep(-.1,.75,d.z))*(SKY/vec3(.31,.40,.434));
 vec3 s=normalize(vec3(L.xy,max(L.z,.38))+vec3(.06,-.18,.10)),u=normalize(cross(s,vec3(0,0,1))),v=cross(u,s);float t=dot(d,s);
 if(t>0.){vec2 q=vec2(dot(d,u),dot(d,v))/t;float r=smoothstep(.52,.46,abs(q.x))*smoothstep(.36,.31,abs(q.y));
  r*=smoothstep(.006,.016,abs(q.x))*smoothstep(.006,.016,abs(q.y));c+=r*mix(SUN,vec3(dot(SUN,vec3(.33))),.35);}
 vec3 s2=normalize(vec3(.8,.5,.35));c+=SKY*.6*smoothstep(.75,1.,dot(d,s2));
 return c;}
`;
const QUAD = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;

const F = {};
/* a tile of angular grains: normal.xy, height, id */
F.grain =
  HEAD +
  `out vec4 o;uniform float uSz;const int G=112;
void main(){vec2 u=gl_FragCoord.xy/uSz*float(G);ivec2 ip=ivec2(floor(u));vec2 f=fract(u);float best=-1.;vec4 r=vec4(.5,.5,0.,.5);
 for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++)for(int k=0;k<2;k++){
  ivec2 c=(ip+ivec2(i,j)+G)%G;vec3 a=rnd(uvec3(c,11+k*7)),b=rnd(uvec3(c,99+k*7)),e=rnd(uvec3(c,313+k*7));
  vec2 d=f-(vec2(i,j)+.5+(a.xy-.5)*1.05);float rad=mix(.42,.80,a.z*a.z)*(k==0?1.:.8);
  float t=b.x*6.283;vec2 q=mat2(cos(t),-sin(t),sin(t),cos(t))*d;q.x*=1.+.45*b.y;
  float s=0.;for(int m=0;m<5;m++){float an=float(m)*1.2566+e.x*.8*sin(float(m)*3.+e.y*9.);s=max(s,dot(q,vec2(cos(an),sin(an))));}
  float rr=mix(length(q),s*1.12,.6)/rad;if(rr>=1.)continue;
  float z=b.z*.55+sqrt(1.-rr*rr)*rad;if(z>best){best=z;vec2 n=d/rad*.85+(e.xy-.5)*.55;float l=length(n);if(l>.95)n*=.95/l;
   r=vec4(n*.5+.5,clamp(z/1.15,0.,1.)*mix(1.,.72,smoothstep(.7,1.,rr)),e.z);}}
 o=r;}`;
