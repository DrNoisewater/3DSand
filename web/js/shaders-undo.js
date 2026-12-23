'use strict';
/* Copies of the tank, for undo. */

F.copys =
  HEAD +
  `layout(location=0)out vec4 oS;layout(location=1)out vec4 oC;uniform sampler2D uS,uC,uW;void main(){ivec2 p=ivec2(gl_FragCoord.xy);oS=texelFetch(uS,p,0);oC=vec4(texelFetch(uC,p,0).rgb,texelFetch(uW,p,0).r);}`;
F.backs =
  HEAD +
  `layout(location=0)out vec4 oS;layout(location=1)out vec4 oC;layout(location=2)out vec4 oU;uniform sampler2D uS,uC;void main(){ivec2 p=ivec2(gl_FragCoord.xy);oS=texelFetch(uS,p,0);oS.a=10.;oC=vec4(texelFetch(uC,p,0).rgb,1);oU=vec4(0);}`;
F.backw = HEAD + `out vec4 o;uniform sampler2D uC;void main(){o=vec4(texelFetch(uC,ivec2(gl_FragCoord.xy),0).a,0,0,0);}`;
F.copyt = HEAD + `out vec4 o;uniform sampler2D uT;void main(){o=texelFetch(uT,ivec2(gl_FragCoord.xy),0);}`;
