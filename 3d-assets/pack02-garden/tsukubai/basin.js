window.basin=()=>{const{mesh:I1,seq:q,hash:M1,noise:z,unit:le,add:u1,sub:S,cross:ae,lch:o1,mix:I,sat:l1,smooth:g}=kit,{PI:L,cos:y,sin:m,floor:N1,abs:Ae,hypot:G,min:m1,max:P,sqrt:P1,exp:C1,round:re}=Math,B=2*L,T=-40,a1=406,M=96,C=I1(),{put:A,join:R,cap:J,v:D,f:N,part:r1}=C;function d1(e,t){let o=t*e.length;function l(a){let c=N1(a),s=B/e.length,n=e[(c+e.length)%e.length],r=e[(c+1)%e.length];return n*r*m(s)/(r*m((c+1-a)*s)+n*m((a-c)*s))}return .25*(l(o-.16)+2*l(o)+l(o+.16))}function H1(e,t){let o=t*e.length,l=N1(o),a=o-l,c=e.length;return I(e[l%c],e[(l+1)%c],I(a,a*a*(3-2*a),.52))}let W,V1;function v1(e,t){W?R(W,e):J(e,t,!0),W=e}r1("basin");const se=[338,375,430,406,369,387,405,327,300,359,428,447,399,405,388,326],ce=[308,336,368,390,351,372,348,311,318,369,391,436,396,368,334,342],E1=[420,428,450,463,441,432,450,465,455,451,470,454,431,446,457,425];for(let[e,t,o,l]of[[.72,0,0,0],[.8,9,0,.2],[.86,33,.15,.25],[.91,72,.28,.48],[.96,141,.42,.65],[1,174,.5,.55],[1.002,203,.57,.52],[.997,229,.54,.2],[.99,268,.64,.53],[1,312,.72,.85],[.997,344,.8,.65],[.98,381,.9,.86],[.963,404,.98,.79],[.94,424,1,.83],[.912,437,1,.63],[.85,441,.93,.36]]){let a=q(M,(c,s)=>{let n=B*s,r=H1(E1,s)-442,f=d1(se,s),p=d1(ce,s),h=I(f,p,g(84,404,t)),i=m(n)*h,u=y(n)*h,v=(b,f1,p1)=>C1(-(((i-b+.27*(t-266))/f1)**2+((t-326)/p1)**2))*g(0,185,u),x=v(155,35,140)*27+v(-207,48,111)*33,d=t+o*(r+z(i,t*.58,u,142)*27*(1-g(315,440,t)))+l*(z(i,t,u,42)*12+z(i,t,u,76)*13),w=e<.91&&t>400?I(255,.912*h,.52):e*h;return w+=l*(10*z(i,t,u,38)+16*z(i,t,u,87))-x*l,A([w*m(n),d,T+w*y(n)],{stone:1,edge:l,lock:!t})});v1(a,t?0:A([0,0,T],{lock:!0,stone:1}))}const x1=14;for(let[e,t,o,l]of[[261,441,.68,.23],[252,438,.43,.47],[246,434,.24,.65],[241,428,.16,.82],[237,419,.06,.89],[235,406,0,1],[233,390,0,1],[228,364,0,1],[218,336,0,1],[203,307,0,1],[183,283,0,1],[157,265,0,1],[125,252,0,1],[91,244,0,1],[58,239,0,1],[27,237,0,1]]){let a=q(M,(c,s)=>{let n=B*s,r=e*m(n),f=e*y(n),p=C1(-((r*r+(f-x1)**2)/3900)),h=l*(.74+.18*p+.08*m(3*n)),i=z(r,t,f,19),u=t+o*(H1(E1,s)-442),v=e,x=v-5+3*i,d=u+7+3*z(r,t,f,36);for(let w=0;w<12;w++){let b=.09+.34*h;x+=b*(v-x),d+=b*(u-7*p-d)}return A([x*m(n),t===a1?a1:d,T+x*y(n)],{stone:1,wet:l,lock:t===a1})});v1(a),t===a1&&(V1=a)}J(W,A([0,229,T],{stone:1,wet:1}));for(let[e,t,o,l,a,c,s]of[["step",-14,448,107,[159,176,243,266,217,168,142,173,186,229,249,189],-.08,1],["taper",-548,119,165,[166,181,157,130,158,181,201,215,161,128,132,162],-.26,-1],["ewer",537,115,143,[208,189,157,158,143,203,223,192,157,133,149,180],.31,.4]]){r1(e),W=null;for(let[n,r,f]of[[.75,0,0],[.85,.043,.4],[.943,.19,.7],[.976,.42,1],[1,.65,.6],[.968,.79,.92],[.911,.927,.78],[.82,.988,.5],[.68,1,.14],[.45,1,0],[.23,1,0]]){let p=q(44,(h,i)=>{let u=i*B+c,v=n*d1(a,i)+f*11*z(h,r,o,2.5),x=v*m(u),d=v*y(u),w=l*r+n*r*(s*x*.032-d*.014)+f*11*z(t+x,153*r,o+d,46);return A([t+x,w,o+d],{stone:2,edge:f,lock:!r,tread:(1-g(.51,.9,n))*r})});v1(p,r?0:A([t,0,o],{stone:2,lock:!0}))}J(W,A([t,l,o],{stone:2,tread:1}))}C.normals();for(let e of D){let{p:[t,o,l],n:a,stone:c,wet:s=0,tread:n=0,edge:r=0,lock:f}=e,p=Q=>z(t,o,l,Q),h=p(8),i=p(24),u=p(50),v=p(109),x=p(160),d=l1(-.6*a[2]-.002*l),w=l1(a[1]),b=g(112,10,o),f1=g(.06,.77,z(t,.22*o,l,54)+.28*i),p1=g(.35,.93,f1+.21*u),ee=c===1?g(348,430,o):0,ue=1-g(.49,.95,s),h1=f?0:ue*(1-.96*n)*g(.52,.88,.14+.32*w+.18*d+.54*b+.235*ee+.16*f1+.41*v+.37*u+.31*i+.19*h+.1*x-.24*l1(-a[1])),A1=l1(s+.42*p1+.23*b+.24*ee+s*i*.34),te=r*(P(0,-i-.08)*7+P(0,-h-.37)*5+p1*2),me=h1*(5+3*h+2.6*i),de=(1-s)**1.7*(1-.9*n),ve=(1.6*h+2.7*i+2.2*u-te)*de;if(!f){let Q=ve+me;c===1&&o>398&&G(t,l-T)<285&&(Q=P(-2,m1(Q,4.6))),e.p=u1(e.p,a,Q),e.p[1]=P(2.6,e.p[1])}let D1=.567+.05*x+.056*v+.047*u+.03*i+.049*h-.008*te+.036*n-.17*A1-.048*b,L1=.436+.052*w+.076*u+.076*h+.052*i+.02*d-.06*b,oe=.5+.5*p(87),xe=.012+.028*oe,ge=73+21*oe,R1=(Q,ye,we,ke,ze,be)=>{let qe=o1(ke,ze,be);return o1(Q,ye,we).map((je,Be)=>I(je,qe[Be],h1))};e.c=R1(D1,xe,ge,L1,.082+.018*w,125-9*u+6*d),e.lo=R1(D1*.37,.014,242,L1*.46,.048,137),e.hi=R1(D1+.23-.105*A1,.023,92,L1+.19,.137,110-9*v),e.rough=I(.855-.56*A1-.07*n,.96,h1),e.moss=h1}let s1=0;for(let e=0;e<C.parts.length;e++){let t=C.parts[e],o=C.parts[e+1]?.start??N.length-s1;t.start+=s1,o+=s1;let l=[];for(let a=t.start;a<o;a+=3){let[c,s,n]=N.slice(a,a+3),r=D[c],f=D[s],p=D[n];if(r.lock||f.lock||p.lock||r.wet>.5||M1(a+121)>.143)continue;let h=ae(S(f.p,r.p),S(p.p,r.p)),i=G(...h)/P(G(...S(f.p,r.p)),G(...S(p.p,r.p)),G(...S(f.p,p.p)));if(i<7||r.tread>.52)continue;let u=d=>r[d].map((w,b)=>(w+f[d][b]+p[d][b])/3),v=M1(a+211)>.31,x=A(u1(u("p"),le(h),(v?-1:1)*m1(1.8,.085*i)),{c:u(v?"lo":"hi").map((d,w)=>I(d,u("c")[w],.625)),lo:u("lo"),hi:u("hi"),rough:r.rough});N[a+2]=x,l.push(s,n,x,n,c,x)}N.splice(o,0,...l),s1+=l.length}const j=(e,t,o)=>[.8*e+.6*o,t,T+.8*o-.6*e],H=-526,V=734,K=52,E=24,g1=e=>e/32*B-L*.75;function F(e,t,o,l=0,a=0){let c=z(t*118,o*.05,46,4),s=z(t*240,o*.16,12,19),n=z(...e,36),r=g(228,0,e[1]),f=a===1,p=.61+.062*c+.049*s+.031*n+l-.26*r,h=92+c*7+s*10+24*r+11*n,i=(v,x,d)=>o1(P(.14,v),x,d);return a===2?A(e,{c:i(l+.295+.04*n,.036,57),lo:i(.14,.025,51),hi:i(.51,.05,74),rough:.78,metal:1}):A(e,{c:i(p,f?.066:.093,h),lo:i(p*.63,.08,h-14),hi:i(p+.118,.123,h-4),rough:f?.59:.415,metal:1})}r1("post");function O(e,t,o,l,a=!1){return q(E,(c,s)=>{let n=B*(c-4)/E;return F(j(e*m(n),t,H+e*y(n)),s,t,o,l)})}let y1,w1;function F1(e){let t=null;for(let[o,l,a=0,c=0]of e){let s=O(o,l,a,c);t?R(t,s):y1=s,t=s}w1=t}const c1=(e,t)=>[[t,e-11,.033],[t+2,e-5,.071],[t+3,e-3,.03],[t+2,e,-.181],[t,e+1,-.23],[t+2,e+3,.027],[t+2,e+5,.065],[t,e+9,-.012]];function Q1(e){let t=[[57,e-3,-.137],[57,e,-.2,2]];for(let o=0;o<4;o++){let l=e+6*o;t.push([60.3,l+.6,-.07,2],[61.7,l+3,.069,2],[60.4,l+5,.02,2],[59,l+6,-.08,2])}return t.concat([[57,e+25,-.142,2],[57,e+28,-.16]])}F1([[61,0,-.07],[61,22],[59,108],...c1(191,58),[56,295],[56,351],...c1(411,57),[56,514],...c1(599,57),...Q1(638),[57,V-K]]);let ne=y1,ie=w1;F1([[57,V+K],...Q1(799),...c1(849,57),[56,875],[55.6,877,.09,1],[53,878,.117,1],[44,878,.061,1],[42,877,-.018,1],[41,871,-.124,1],[40,862,-.17,1],[37,859,-.129,1]]);let fe=y1;J(w1,F(j(0,858,H),.23,850,-.115,1));let S1=O(41,0,-.32,1),T1=O(41,V-K,-.29,1),W1=O(41,V+K,-.29,1);R(S1,ne),R(T1,S1);let Z1=O(41,841,-.3,1);R(Z1,W1),J(Z1,F(j(0,843,H),.5,844,-.26,1),!0);function G1(e,t,o,l,a){let c=[e];for(let r=1;r<8;r++){let f=[];for(let p=8;p<=E;p++){let h=(p-4)*B/E,i=V+(r/4-1)*K;f[p%E]=F(j(o*m(h),i,H+o*y(h)),p%E/E,i,a?-.29:0,+a)}c.push(f)}c.push(t);let s=r=>r.slice(8).concat(r[0]);for(let r=0;r<8;r++)R(s(c[r]),s(c[r+1]),a,!1);let n=q(32,r=>r<8?e[r]:r<16?c[r-8][8]:r<24?t[24-r]:c[32-r][0]);for(let[r,f]of[[1.1,-.132],[0,-.225]]){let p=q(32,(h,i)=>{let u=(l+r)*y(g1(h)),v=V+(l+r)*m(g1(h));return F(j(u,v,H+P1(o*o-u*u)),i,v,a?-.32:f,1)});R(n,p,a),n=p}return n}let pe=G1(ie,fe,57,34,!1),J1=N.length,U=G1(T1,W1,41,25,!0),n1=D[U[1]].p[1],k1=new Map;const X=e=>D[e].p[1]-n1;for(let[e,t,o]of K1(N.splice(J1))){let l=[e,t,o];if(!l.some(a=>X(a)<0)||!l.some(a=>X(a)>0)){N.push(...l);continue}for(let a of[-1,1]){let c=[];l.forEach((s,n)=>{let r=l[(n+1)%3],f=X(s),p=X(r);if(a*f>=0&&c.push(s),f*p<0){let h=m1(s,r)*65536+P(s,r);if(!k1.has(h)){let i=u1(D[s].p,S(D[r].p,D[s].p),f/(f-p));i[1]=n1,k1.set(h,F(i,0,n1,-.32,1))}c.push(k1.get(h))}});for(let s=2;s<c.length;s++)C.face(c[0],c[s-1],c[s])}}function*K1(e){for(let t=0;t<e.length;t+=3)yield e.slice(t,t+3)}let z1=new Map;for(let e of K1(N.slice(J1))){let t=e.filter(o=>X(o)===0);if(t.length===2)for(let o of t)z1.set(o,new Set([...z1.get(o)||[],...t]))}let Y=[U[7]];for(;Y.at(-1)!==U[1];){let e=Y.at(-1);Y.push([...z1.get(e)].find(t=>t!==e&&t!==Y.at(-2)))}r1("spout");let b1=pe,_,O1,U1=[];for(let[e,t,o,l=0,a=0,c=0]of[[-458,734,34,-.065],[-449,733,34],[-406,726,33.7],[-341,716,33.4],[-336,715,35,.05],[-333,715,36,.064],[-331,714,35,-.139],[-329,714,34,-.158],[-326,714,35,.037],[-323,713,34],[-267,704,33],[-192,691,33.5],[-185,690,35,.06],[-182,690,36,.045],[-179,689,35,-.136],[-176,689,34,-.186],[-174,688,35,.04],[-171,688,34],[-125,680,33],[-82,675,33,.014,.82],[-80,675,32,.091,.82,1],[-80,675,26,.156,.82,1],[-81,675,25,.059,.82,1],[-156,685,25,-.24,0,1],[-251,701,25,-.26,0,1],[-406,726,25,-.3,0,1],[-458,734,25,-.335,0,1]]){let s=q(32,(n,r)=>{let f=g1(n),p=o*y(f),h=o*m(f);return F(j(p,h+t,e-a*h),r,e,l-(c?.106*g(-12,-23,h):0),c)});e===-81&&(_=s),e===-156&&(O1=s),c&&e<-156&&U1.push([s,e,t]),R(b1,s),b1=s}R(b1,U);const he=C.pack(),k=I1(),Z=(e,t=0)=>k.put(e,{c:o1(.463+t,.061,211),rough:.085}),$=e=>Z(D[e].p);k.part("thread");let X1=q(11,e=>{let t=(e/10-.5)*L;return[25*m(3*L/16)*m(t),-25*y(3*L/16)+7.1*y(t)]});function Y1(e,t){return X1.map(([o,l],a)=>!a||a===10?$(e[a?7:1]):Z(j(o,(e===_?675:685)+l,t-(e===_?.82:0)*l)))}let _1=Y1(O1,-156),q1=Y1(_,-81);k.join(_1,q1,!0,!1);let e1=[q1[0],..._.slice(2,7).map($)].concat(q1.slice(1).reverse()),$1=-L*.875;for(let[e,t,o,l,a]of[[-55,655,10.7,6.1,.14],[-49,653,8.5,6.2,.51],[-42,648,7.3,6.5,.8],[-35,639,6.6,6,.975],[-28,626,5.8,5.6,1.15],[-21,609,5.5,5.1,1.25],[-14,586,5.1,4.9,1.32],[-7,558,4.7,4.5,1.36],[0,521,4.5,4.25,1.4],[6,480,4.2,4,1.43],[11,438,4,3.8,1.47],[13,415,4,4,1.5],[x1,408,4.9,4.8,L/2]]){let c=q(16,(s,n)=>{let r=$1+B*n,f=l*m(r);return Z(j(o*y(r),t+f*y(a),e+f*m(a)))});k.join(e1,c),e1=c}k.part("pool");let t1,i1=M/2;for(let[e,t]of[[6,405.6],[8,404.8],[10.5,406.8],[13,408.2],[16,407.2],[22,405.3],[28,405.2],[34,406.45],[39,407.31],[43,406.92],[50,405.98],[59,405.36],[67,405.74],[74,406.56],[79,406.75],[87,406.25],[100,405.62],[111,405.85],[119,406.36],[124,406.4],[138,405.86],[154,406],[178,406]]){let o=q(i1,(l,a)=>{let c=$1+B*a,s=e+g(7,118,e)*(.67*m(3*c)+.54*y(7*c+.04*e));return Z(j(s*y(c),t+g(23,100,e)*.17*m(5*c+e*.1),x1+s*m(c)),.17*g(16,6,e))});if(t1)k.join(t1,o);else for(let l=0;l<16;l++){for(let a=0;a<3;a++)k.face(e1[(l+(a>=1?1:0))%16],o[(l*3+a+1)%i1],o[l*3+a]);k.face(e1[l],e1[(l+1)%16],o[3*l+1])}t1=o}let j1=q(M,e=>$(V1[(re(M*(.6875+.6435011088/B))-e+M)%M]));for(let e=0;e<i1;e++){let t=t1[e],o=t1[(e+1)%i1],l=j1[e*2],a=j1[e*2+1],c=j1[(e*2+2)%M];k.face(t,o,a),k.face(t,a,l),k.face(o,c,a)}k.part("supply");let B1=_1;for(let[e,t,o]of U1.concat([[U,H+P1(41**2-(25*m(3*L/16))**2),V]])){let l=X1.map(([a,c],s)=>!s||s===10?$(e[s?7:1]):Z(j(a,o+I(-25*y(3*L/16),c,g(-458,-156,t)),t)));k.join(l,B1,!0,!1),B1=l}return k.cap(B1.concat(Y.slice(1,-1).map($)),Z(j(0,n1,H))),{model:he,water:k.pack(),cameras:{hero:[-29,30,2.54,.323,1.427,.002,0],front:[0,24,2.72,.34,1.463],close:[-16,45,1.41,.448,.633,0,-.042],weak:[217,19,2.75,.266,1.318,-.065,.038],low:[-54,4,2.7,.4,1.25],high:[35,77,2.7,.2,1.55],side:[90,10,2.88,.39,1.245],back:[180,31,2.7,.32,1.59],port:[-22,14,.9,.745,.406,-.26,-.355],cut:[25,10,.7,.639,.241,-.052,-.105],pool:[-47,40,1.36,.42,.344,0,-.037],far:[-33,26,3.67,.186,2.35]},surface:`
float choose(vec3 cell){
 uvec3 a=uvec3(ivec3(floor(cell)));
 uint x=(a.x*1597334677u)^(a.y*3812015801u)^(a.z*2798796415u);
 x^=x>>16;x*=2246822519u;x^=x>>13;x*=3266489917u;x^=x>>16;
 return float(x)*(1./4294967296.);
}
vec3 grain(vec3 point){
 vec3 q=mat3(.8,0.,.6,.48,.6,-.64,-.36,.8,.48)*point;
 float width=length(fwidth(q))*.5;
 float k=choose(q*1479.)-.5;
 float a=choose(q*527.+k*.45)-.5;
 float b=choose((q.yzx+q.zxy*.49)*236.+a*.71)-.5;
 float z=b*max(.16,1.-width*155.)+.82*a*max(.15,1.-width*334.)+.53*k*max(.18,1.-width*771.);
 float t=z*(.34+1.52*z*z);
 return mix(c,t<0.?lo:hi,min(1.,abs(t)));
}

// Fibre direction follows the two different culm axes.
vec3 fibre(vec3 q){
 vec2 a=vec2(dot(q.xz+vec2(0,.04),vec2(.8,-.6)),dot(q.xz+vec2(0,.04),vec2(.6,.8))+.526);
 bool post=length(a)<.063;
 float u=post?atan(a.x,a.y)*.057:atan(q.y-clamp(.675+(.435-a.y)*.168,.675,.734),a.x)*.033;
 float v=post?q.y:a.y;
 if(type>2.71){u+=.8*v;v*=23.;}
 float k=choose(vec3(u*1531.,v*11.,0.))-.5;
 float s=k+.46*(choose(vec3(u*405.+k*.13,v*5.,1.))-.5);
 return mix(c,(s>0.?hi:lo),abs(s)*.36);
}
float foliage(vec2 a){
 vec2 k=fract(a); k=k*k*(3.-2.*k);
 vec3 i=vec3(floor(a),.2);
 return mix(mix(choose(i),choose(i+vec3(1,0,0)),k.x),mix(choose(i+vec3(0,1,0)),choose(i+vec3(1,1,0)),k.x),k.y);
}
vec3 garden(vec3 r){
 vec2 s=r.xz/max(.045,r.y+.14);
 float gap=foliage(3.5*s)+.49*foliage(12.*s)+.21*foliage(42.*s)+.11*foliage(91.*s);
 vec3 leaves=mix(soil*.24,soil*.88,smoothstep(.21,1.2,gap));
 vec3 sky=top*(2.2+.66*r.y)+key*pow(max(0.,dot(r,sun)),8.)*1.5;
 vec3 refl=mix(leaves,sky,smoothstep(.77,.92,gap+.35*r.y-.13));
 refl+=key*2.*pow(max(0.,dot(r,sun)),135.);
 // Truncated cylinder tests for the stalk, outlet and stone rim in reflection.
 vec2 origin=p.xz+vec2(0,.04);
 vec2 d=normalize(r.xz),base=origin+vec2(.3156,.4208);
 float l=-dot(base,d),rho=length(base+d*l),yr=p.y+r.y*l/max(.001,length(r.xz));
 if(l>0.&&rho<.058&&yr<.878)refl=key*(.124-.092*rho/.058);
 vec3 ex=vec3(.8,0,-.6),ez=vec3(.6,0,.8);
 vec3 u=p-vec3(-.048,.675,-.104);
 vec3 o=vec3(dot(u,ex),u.y,dot(u,ez)),v=vec3(dot(r,ex),r.y,dot(r,ez));
 vec2 m=vec2(o.x,o.y+.152*o.z),n=vec2(v.x,v.y+.152*v.z);
 float A=max(.00001,dot(n,n)),B=dot(m,n),D=B*B-A*(dot(m,m)-.001089);
 float t=(-B-sqrt(max(0.,D)))/A;
 vec3 h=o+t*v;
 if(t>0.&&D>0.&&h.z>-.39&&h.z+.82*h.y<0.){
  float lambert=clamp(-27.*h.x+14.*(h.y+.152*h.z),0.,1.);
  refl=key*(.062+.21*lambert)+top*.063;
 }
 float den=v.z+.82*v.y;
 float plane=-(o.z+.82*o.y)/den;
 float rad=length(o.xy+plane*v.xy);
 if(den<0.&&plane>0.&&rad<.033)refl=key*mix(.038,.29,smoothstep(.024,.026,rad));
 float dist=length(origin),a=dot(d,origin);
 float exitDist=sqrt(max(.0,.0605+a*a-dist*dist))-a;
 float rim=p.y+exitDist*r.y/max(.001,length(r.xz));
 return mix(soil*.44,refl,smoothstep(.431,.452,rim));
}
`,radiance:`
 if(type>2.){
  light*=1.-.3*smoothstep(.0,.27,.25-p.y);
 }
 if(type<.11){
  float fres=.021+.979*pow(1.-min(1.,NV),5.);
  float stream=smoothstep(.408,.416,p.y);
  float fr=mix(fres*1.26,.22+.5*fres,stream);
  vec3 spec=garden(R)*fr;
  float glint=pow(max(0.,dot(R,sun)),480.)*shadow+pow(max(0.,dot(R,normalize(vec3(.32,.65,-.82)))),840.);
  float froth=smoothstep(.468,.59,c.g*3.)*(1.-stream);
  light=c*(.33+stream*.12+froth*.4)*(.7+.3*shadow)+spec+edge*.61*glint;
  light+=stream*(top*pow(1.-NV,2.)*2.1+key*1.07*pow(max(0.,dot(R,normalize(vec3(-.8,.18,.46)))),14.)+top*.64*pow(max(0.,R.y+.13),3.)+top*2.42*pow(max(0.,dot(R,normalize(vec3(-.93,-.36,.04)))),14.));
  light*=1.-.61*smoothstep(.644,.665,p.y);
  float daylight=smoothstep(-.232,-.093,dot(p.xz+vec2(0,.04),vec2(.6,.8)));
  light*=mix(.012,1.,daylight);
  alpha=clamp(.56+.35*fr+.25*stream+glint+froth,.51,.96);
 }
`}};
