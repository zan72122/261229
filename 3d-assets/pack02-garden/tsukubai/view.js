window.kit=(()=>{const{sin:O,cos:Te,min:de,max:ne,abs:Ve,floor:G,sqrt:Z,hypot:Re,PI:he}=Math,J=(t,a,i=1)=>t.map((c,h)=>c+i*a[h]),H=(t,a)=>J(t,a,-1),q=(t,a)=>t.reduce((i,c,h)=>i+c*a[h],0),ie=([t,a,i],[c,h,p])=>[a*p-h*i,i*c-t*p,t*h-a*c],le=t=>{let a=Re(...t);return t.map(i=>i/a)},g=(t,a,i)=>t+(a-t)*i,P=t=>de(1,ne(t,0)),Q=t=>t*t*(3-2*t),me=(t,a,i)=>Q(P((i-t)/(a-t))),x=(t,a)=>Array.from({length:t},(i,c)=>a(c,c/t));function e(t){return t=Math.imul(t^t>>>16,2146121005),t=Math.imul(t^t>>>15,2221713035),((t^t>>>16)>>>0)/4294967296}function ce(t,a,i,c){t/=c,a/=c,i/=c;let h=G(t),p=G(a),w=G(i),F=Q(t-h),M=Q(a-p),z=Q(i-w);const r=h+1597*p+89317*w,n=E=>g(e(E),e(E+1),F);return 2*g(g(n(r),n(r+1597),M),g(n(r+89317),n(r+90914),M),z)-1}function I(t,a,i){let c=a*Te(i*he/180),h=a*O(i*he/180),p=(t+.3963377774*c+.2158037573*h)**3,w=(t-.1055613458*c-.0638541728*h)**3,F=(t-.0894841775*c-1.291485548*h)**3;return[4.076741662*p-3.307711591*w+.230969929*F,-1.268438005*p+2.609757401*w-.341319397*F,-.004196086*p-.703418615*w+1.707614701*F].map(M=>ne(4e-4,M))}function pe(){let t=[],a=[],i=[];function c(r){i.push({name:r,base:t.length,start:a.length})}function h(r,n){return t.push({p:r,...n})-1}function p(r,n,E){a.push(r,n,E)}function w(r,n,E=!1,A=!0){if(E)return w(n,r,!1,A);let S=r.length;for(let d=0;d<S-(A?0:1);d++){let T=(d+1)%S;d+a.length/6&1?a.push(r[d],r[T],n[d],r[T],n[T],n[d]):a.push(r[d],r[T],n[T],r[d],n[T],n[d])}}function F(r,n,E=!1){r.forEach((A,S)=>{let d=r[(S+1)%r.length];E?p(d,A,n):p(A,d,n)})}function M(){for(let r of t)r.n=[0,0,0];for(let r=0;r<a.length;r+=3){let n=t[a[r]],E=t[a[r+1]],A=t[a[r+2]],S=ie(H(E.p,n.p),H(A.p,n.p)),d=le(S);for(let T of[n,E,A])for(let D=0;D<3;D++)T.n[D]+=d[D]}for(let r of t)r.n=le(r.n)}function z(){M();let r=new Float32Array(t.length*16);return t.forEach(({p:n,n:E,c:A,lo:S,hi:d,rough:T,metal:D=0,glow:j=0},ve)=>r.set([...n.map($=>$*.001),...E,...A,...S||A,...d||A,j?-j:T+D*2],16*ve)),{data:r,index:new Uint16Array(a),parts:i}}return{v:t,f:a,parts:i,part:c,put:h,face:p,join:w,cap:F,normals:M,pack:z}}return{mesh:pe,add:J,sub:H,dot:q,cross:ie,unit:le,mix:g,sat:P,smooth:me,seq:x,hash:e,noise:ce,lch:I}})(),(()=>{const{lch:O,seq:Te,sub:de,add:ne,dot:Ve,unit:G,cross:Z,mix:Re,sat:he}=kit,{PI:J,sin:H,cos:q,sqrt:ie,abs:le,min:g,max:P,floor:Q,hypot:me}=Math,x=document.querySelector("canvas"),e=x.getContext("webgl2",{alpha:!1,antialias:!0,preserveDrawingBuffer:!0}),ce=performance.now(),I=basin(),pe=performance.now(),t=soil(),a=performance.now(),i=new URLSearchParams(location.search),c=i.get("depth")==="1",h=I.cameras[i.get("cam")]||I.cameras.hero;let[p,w,F,M,z,r=0,n=0]=h;function E(o){const f=o.reduce((R,C)=>R+C.data.length/16,0);let m=new Float32Array(328*328),l=new Float32Array(f),v=l.slice(),k=l.slice(),fe=l.slice(),oe=l.slice();for(let R=0;R<26;R++){let C=(R+.5)*2/26-1,ue=R*2.39996323,Le=ie(1-C*C),X=[Le*H(ue),C,Le*q(ue)],ye=[q(ue),0,-H(ue)],be=Z(X,ye),U=0;m.fill(-9);for(let{data:B,index:V}of o){for(let y=0,_=U;y<B.length;y+=16,_++){let b=B[y],L=B[y+1]-.28,N=B[y+2];l[_]=328/2+187*(b*ye[0]+N*ye[2]),v[_]=328/2+187*(b*be[0]+L*be[1]+N*be[2]),k[_]=b*X[0]+L*X[1]+N*X[2]}for(let y=0;y<V.length;y+=3){let _=U+V[y],b=U+V[y+1],L=U+V[y+2],N=l[_],K=v[_],Ie=l[b]-N,ze=v[b]-K,De=l[L]-N,ke=v[L]-K,xe=Ie*ke-De*ze;if(xe<.002)continue;let Ge=P(0,Math.ceil(g(N,l[b],l[L]))),Ye=P(0,Math.ceil(g(K,v[b],v[L]))),We=g(327,P(N,l[b],l[L])),Ke=g(327,P(K,v[b],v[L]));for(let re=Ye;re<=Ke;re++)for(let ae=Ge;ae<=We;ae++){let we=(ae-N)*ke-(re-K)*De,Ae=(re-K)*Ie-(ae-N)*ze;if(we>=0&&Ae>=0&&we+Ae<=xe){let Ce=k[_]+((k[b]-k[_])*we+(k[L]-k[_])*Ae)/xe,Be=ae+328*re;Ce>m[Be]&&(m[Be]=Ce)}}}U+=B.length/16}U=0;for(let{data:B}of o)for(let V=0;V<B.length;V+=16,U++){let y=B[V+3]*X[0]+B[V+4]*X[1]+B[V+5]*X[2];if(y<=0)continue;let _=Math.round(l[U]),b=Math.round(v[U]),L=_<0||_>=328||b<0||b>=328||(m[_+b*328]-k[U])*y<.005,N=y*(1+.65*X[1]);L&&(fe[U]+=N),oe[U]+=N}}let W=0;for(let R of o){R.ao=fe.slice(W,W+R.data.length/16);for(let C=0;C<R.ao.length;C++,W++)R.ao[C]=.135+.865*R.ao[C]/oe[W]}}E([I.model,t]);let A=performance.now();function S(o){let u=e.createVertexArray();e.bindVertexArray(u);function s(f,m){e.bindBuffer(f,e.createBuffer()),e.bufferData(f,m,e.STATIC_DRAW)}s(e.ARRAY_BUFFER,o.data);for(let f=0;f<6;f++)e.enableVertexAttribArray(f),e.vertexAttribPointer(f,f===5?1:3,e.FLOAT,!1,64,f*12);return s(e.ARRAY_BUFFER,o.ao),e.enableVertexAttribArray(6),e.vertexAttribPointer(6,1,e.FLOAT,!1,4,0),s(e.ELEMENT_ARRAY_BUFFER,o.index),e.bindVertexArray(null),{vao:u,count:o.index.length}}I.water.ao=new Float32Array(I.water.data.length/16).fill(1);let d=S(I.water),T=S(I.model),D=S(t),j=1536;const ve=`#version 300 es
precision highp float;
`;function $(o,u){let s=e.createProgram();for(let[f,m]of[[o,e.VERTEX_SHADER],[u,e.FRAGMENT_SHADER]]){let l=e.createShader(m);if(e.shaderSource(l,ve+f),e.compileShader(l),!e.getShaderParameter(l,e.COMPILE_STATUS))throw Error(e.getShaderInfoLog(l));e.attachShader(s,l)}if(e.linkProgram(s),!e.getProgramParameter(s,e.LINK_STATUS))throw Error(e.getProgramInfoLog(s));return f=>{e.useProgram(s);for(let m in f){let l=f[m],v=e.getUniformLocation(s,m);v!==null&&e["uniform"+l.length+"fv"](v,l)}}}const ge=G([-.98,1.06,.26]),_e=G(Z([0,1,0],ge)),He=Z(ge,_e),Fe=`
uniform vec3 sun,sx,sy;
vec3 beam(vec3 p){
 vec3 v=p-vec3(0,.27,0);
 return vec3(dot(sx,v)/.98,dot(sy,v)/.98,-dot(sun,v)/2.);
}`,Oe=$("layout(location=0) in vec3 pos;"+Fe+"void main(){gl_Position=vec4(beam(pos),1.);}","void main(){}"),qe=$(`
out vec2 xy;
void main(){xy=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(xy,.99999,1.);}`,`
in vec2 xy;out vec4 result;uniform vec3 sky,haze;
void main(){
 float k=1.-smoothstep(.1,1.8,length((xy+vec2(.35,.17))*vec2(.78,1.3)));
 result=vec4(pow(mix(sky,haze,k*k),vec3(.45455)),1.);
}`),Xe=$(`
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 color;
layout(location=3) in vec3 dark;
layout(location=4) in vec3 bright;
layout(location=5) in float mat;
layout(location=6) in float access;
out vec3 p,n,c,lo,hi;
out float type,ao;
uniform vec3 eye,right,up,back;
uniform vec2 scale;
void main(){
 p=pos;n=normal;c=color;lo=dark;hi=bright;type=mat;ao=access;
 vec3 t=pos-eye;
 float z=-dot(t,back);
 gl_Position=vec4(scale*vec2(dot(t,right),dot(t,up)),(10.03*z-.6)/9.97,z);
}`,c?`
uniform vec2 limit;
out vec4 result;
void main(){
 float g=1.-.99607843*clamp((1./gl_FragCoord.w-limit.x)/limit.y,0.,1.);
 result=vec4(vec3(g),1.);
}`:Fe+`
in vec3 p,n,c,lo,hi;
in float type,ao;
uniform highp sampler2DShadow map;
uniform vec3 eye,top,soil,key,edge;
out vec4 result;
const float PI=3.14159265;
`+I.surface+`
float PCFSoft(vec3 P,vec3 N){
 vec3 q=beam(P+.00115*N)*.5+.5;
 if(max(abs(q.x-.5),abs(q.y-.5))>.49)return 1.;
 float s=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)
  s+=texture(map,q+vec3((float(i)+float(j)*.34)/635.,(float(j)-float(i)*.34)/635.,-.00045));
 return s/9.;
}
vec3 N,V,F,baseColor;
float metal,rough,NV;
vec3 brdf(vec3 L,vec3 flux){
 float NL=max(dot(N,L),0.);
 vec3 H=normalize(V+L);
 float NH=clamp(dot(N,H),0.,1.),VH=clamp(dot(V,H),0.,1.);
 float a=rough*rough,a2=a*a,k=(rough+1.)*(rough+1.)*.125;
 vec3 f=F+(1.-F)*pow(1.-VH,5.);
 float D=a2/(PI*pow(NH*NH*(a2-1.)+1.,2.));
 float G=.25/(mix(NL,1.,k)*mix(NV,1.,k));
 return ((1.-f)*(1.-metal)*baseColor/PI+D*G*f)*flux*NL;
}
vec3 env(vec3 w,float r){
 vec3 sky=mix(soil,top,.5+.5*w.y);
 return sky+edge*pow(max(0.,dot(w,normalize(vec3(.68,.51,-.8)))),mix(19.,2.,r))*.7;
}
vec3 aces(vec3 x){
 vec3 y=x*(2.51*x+.03)/(x*(2.43*x+.59)+.14);
 return clamp(y,0.,1.);
}
void main(){
 V=normalize(eye-p);
 vec3 geo=normalize(cross(dFdx(p),dFdy(p)));
 N=normalize(mix(normalize(n),geo,type>.11&&type<2.?.15:.018));
 NV=max(.001,dot(N,V));
 metal=step(2.,type);
 rough=clamp(type-2.*metal,.2,1.);metal=0.;float alpha=1.;
 vec3 mineral=grain(p);
 baseColor=type>2.?fibre(p):mineral;
 F=mix(vec3(.036),baseColor,metal);
 vec3 R=reflect(-V,N);
 vec3 ambient=env(N,1.)*baseColor*(1.-metal)+env(R,rough)*(F+(max(vec3(1.-rough),F)-F)*pow(1.-min(1.,NV),5.))*.67;
 vec3 light=ambient*ao;
 float shadow=PCFSoft(p,N);
 light+=brdf(sun,key)*shadow;
 light+=brdf(normalize(vec3(.74,.37,-.61)),edge)*smoothstep(.16,.83,ao);
`+I.radiance+` float fog=smoothstep(.756,1.405,length(p.xz));
 light=mix(light,vec3(.007,.015,.018),fog*.96);
 vec3 y=aces(light);
 result=vec4(max(vec3(.0),1.055*pow(y,vec3(1./2.4))-.055),alpha);
}`);e.enable(e.DEPTH_TEST),e.enable(e.CULL_FACE);let ee=[];function te(o,u){e.bindVertexArray(o.vao),e.drawElements(e.TRIANGLES,o.count,e.UNSIGNED_SHORT,0),ee.push([u,o===T?"solid":o===D?"soil":"water",o.count/3])}const Ne={sun:ge,sx:_e,sy:He,key:O(1.35,.145,67),edge:O(.93,.074,236),top:O(.802,.074,242),soil:O(.5,.042,137)};if(!c){let o=e.createTexture();e.bindTexture(e.TEXTURE_2D,o),e.texStorage2D(e.TEXTURE_2D,1,e.DEPTH_COMPONENT24,j,j);for(let[s,f]of[[e.TEXTURE_MAG_FILTER,e.LINEAR],[e.TEXTURE_MIN_FILTER,e.LINEAR],[e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE],[e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE],[e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE]])e.texParameteri(e.TEXTURE_2D,s,f);let u=e.createFramebuffer();if(e.bindFramebuffer(e.FRAMEBUFFER,u),e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,o,0),e.drawBuffers([e.NONE]),e.readBuffer(e.NONE),e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE)throw Error("shadow target");e.viewport(0,0,j,j),e.clear(e.DEPTH_BUFFER_BIT),Oe(Ne),te(T,"shadow"),te(D,"shadow"),e.bindFramebuffer(e.FRAMEBUFFER,null)}function Pe(){let o=g(2,devicePixelRatio,2048/P(innerWidth,innerHeight)),u=f(innerWidth*o),s=f(innerHeight*o);function f(R){return P(1,Math.round(R))}(x.width!==u||x.height!==s)&&(x.width=u,x.height=s),e.viewport(0,0,u,s),e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT),c||(qe({sky:O(.177,.024,251),haze:O(.314,.034,212)}),e.bindVertexArray(null),e.drawArrays(e.TRIANGLES,0,3),ee.push(["sky","sky",1]));let m=p*J/180,l=w*J/180,v=[H(m)*q(l),H(l),q(m)*q(l)],k=[q(m),0,-H(m)],fe=Z(v,k),oe=2*F/z*g(1,u/s*(z<.69?.82:.8)),W=z<.69?[F-.47,1.03]:[F-.97,2.15];Xe({...Ne,eye:ne([r,M,n],v,F),back:v,right:k,up:fe,scale:[oe*s/u,oe],limit:W}),te(T,"view"),te(D,"view"),c||(e.enable(e.BLEND),e.blendFunc(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA)),te(d,"view"),e.disable(e.BLEND)}Pe(),e.readPixels(0,0,1,1,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array(4));let je=performance.now();window.__detail={buildMs:pe-ce,sceneMs:a-ce,bakeMs:A-a,log:ee,gl:e.getError(),samples:e.getParameter(e.SAMPLES)};let Me=ee.filter(o=>o[0]==="view"&&o[1]!=="soil");window.__metrics={triangles:Me.reduce((o,u)=>o+u[2],0),drawCalls:Me.length,loadMs:je};let Ee=0,Y=new Map;function se(){Ee||(Ee=requestAnimationFrame(()=>{ee=[],Pe(),Ee=0}))}function Se(o){z=g(3,P(.24,z*o)),se()}window.onresize=se,x.ondblclick=()=>{[p,w,F,M,z,r=0,n=0]=h,se()},x.onwheel=o=>{o.preventDefault(),Se(Math.exp(o.deltaY*.001))};const Ue=()=>me(...de(...Y.values()));x.onpointerdown=o=>{x.setPointerCapture(o.pointerId),Y.set(o.pointerId,[o.clientX,o.clientY])},x.onpointerup=x.onpointercancel=o=>Y.delete(o.pointerId),x.onpointermove=o=>{let u=Y.get(o.pointerId);if(!u)return;let s=[o.clientX,o.clientY],f=Y.size===2,m=f?Ue():0;Y.set(o.pointerId,s),f?Se((m+1)/(Ue()+1)):o.shiftKey?M=g(1.26,P(.02,M+(s[1]-u[1])*z/innerHeight)):(p-=(s[0]-u[0])*.31,w=g(82,P(1,w+(s[1]-u[1])*.26))),se()}})();
