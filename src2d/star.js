// 星の子の断面。単位 m、中心が原点、X = 右(弾は左から来る)、Y = 下。中身の判定は1Dのまま、ここは形(当たる点・通り道の長さ・開いた穴・音波)だけ
(function(M){'use strict';
const cl=(x,a,b)=>Math.min(b,Math.max(a,x)),TAU=2*Math.PI;
// 円(半径 R)に、向き e・中心からのずれ c(下向きが+)の線が当たる所。b = |c|、L = 通り道の長さ、deg = 当たる角度
M.starRay=(R,c,e,A)=>{const d=[Math.cos(e),Math.sin(e)],n=[-d[1],d[0]],A0=A||[0,0],o=c-(A0[0]*n[0]+A0[1]*n[1]),b=Math.abs(o);if(!(b<R))return null;const h=Math.sqrt(R*R-b*b),X=A0[0]+n[0]*o-d[0]*h,Y=A0[1]+n[1]*o-d[1]*h;return{X,Y,d,n:[(X-A0[0])/R,(Y-A0[1])/R],b,c:o,L:2*h,deg:Math.min(89.5,Math.asin(b/R)*180/Math.PI),cs:h/R}};
// 開く穴の半径 a(s):落としたエネルギーで押し広げ、まわりの圧力とつり合う所まで(π a² P = 長さあたりのエネルギー)。
// 全体は、同じエネルギーの半球(2/3 π a³ P)より大きくしない。steps:[{len,E}]、P(d) = 深さ d の圧力、dep(s) = 通り道 s の深さ
M.starCavity=function(o){const E=o.steps.reduce((a,q)=>a+q.E,0),mx=.92*o.R,D2=o.D/2;let lo=1e-9,hi=mx;const f=a=>2/3*Math.PI*a**3*Math.max(o.P(a*.6),o.Pmin);if(!(E>0))hi=lo=0;else if(f(mx)<E)lo=mx;else for(let i=0;i<60;i++){const m=Math.sqrt(lo*hi);if(f(m)<E)lo=m;else hi=m}
  const a0=lo,len=o.steps.reduce((a,q)=>a+q.len,0),s1=Math.max(Math.min(len,o.len??len),0),N=40,a=[];if(!(s1>1e-9))return{a0,s1:0,a:[]};
  for(let i=0;i<=N;i++){const s=s1*i/N;let z=0,e=0;for(const q of o.steps){if(s<=z+q.len+1e-12){e=q.len>0?q.E/q.len:0;break}z+=q.len}a.push(Math.min(Math.max(a0,o.solid?D2:0),Math.sqrt(e/(Math.PI*Math.max(o.P(o.dep(s)),o.Pmin)))))}
  // 外側ほど圧力が低いので、入口側は奥より狭くならない
  for(let i=N-1;i>=0;i--)if(o.dep(s1*i/N)<=o.dep(s1*(i+1)/N))a[i]=Math.max(a[i],a[i+1]);
  for(let k=0;k<3;k++){const b=a.slice();for(let i=1;i<N;i++)a[i]=(b[i-1]+2*b[i]+b[i+1])/4}if(o.solid)for(let i=0;i<=N;i++)a[i]=Math.max(a[i],Math.min(D2,mx));return{a0,s1,a}};
// 穴の輪郭。g(u):開き具合(u = 通り道の割合)
function hole(ev,g){const v=ev.cav,O=[],d=ev.d,n=[-d[1],d[0]],at=(s,r)=>[ev.X+d[0]*s+n[0]*r,ev.Y+d[1]*s+n[1]*r];if(v.s1>0){const N=v.a.length-1,A=[],B=[],r0=v.a[0]*g(0);A.push(at(-ev.R*.12-r0,-r0));B.push(at(-ev.R*.12-r0,r0));for(let i=0;i<=N;i++){const u=i/N,r=v.a[i]*g(u)*(1+.04*Math.sin(v.s1*u/Math.max(v.a0,ev.D)*3+ev.sd)),s=v.s1*u;A.push(at(s,-r));B.push(at(s,r))}const rN=v.a[N]*g(1);if(ev.pass){A.push(at(v.s1+ev.R*.12,-rN*1.4));B.push(at(v.s1+ev.R*.12,rN*1.4))}else for(let i=1;i<24;i++){const t=i*Math.PI/24;A.push(at(v.s1+rN*(v.s1<rN?.7:1)*Math.sin(t),-rN*Math.cos(t)))}O.push(A.concat(B.reverse()))}
  // 入口のえぐれ(深さは浅め)
  const r=v.a0*g(0);if(r>0){const A=[],nn=ev.n,t=[-nn[1],nn[0]],dp=v.s1>0&&!ev.flat?Math.min(r,Math.max(ev.dep||0,.35*r)):(ev.flat?ev.dep||0:.35*r);for(let i=0;i<=28;i++){const f=-Math.PI/2+Math.PI*i/28,k=1,x=dp*Math.cos(f)*k,y=r*Math.sin(f)*k;A.push([ev.X-nn[0]*x+t[0]*y,ev.Y-nn[1]*x+t[1]*y])}const w=ev.flat?r*.05+1e-4:ev.R*.3;A.push([ev.X+nn[0]*w+t[0]*r*1.1,ev.Y+nn[1]*w+t[1]*r*1.1],[ev.X+nn[0]*w-t[0]*r*1.1,ev.Y+nn[1]*w-t[1]*r*1.1]);O.push(A)}return O}
M.starHole=hole;
// 音波:∂²p/∂t² = ∇·(c²∇p)。円の外は圧力 0(表面で押しと引きが入れ替わってはね返る)
M.starWave=function(R,cs,n=104){const h=2*R/n,N=n*n,ins=new Uint8Array(N),c2=new Float32Array(N);let cm=0;for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){const r=Math.hypot((i+.5)*h-R,(j+.5)*h-R);if(r<R-h*.3){ins[j*n+i]=1;const c=cs(R-r);c2[j*n+i]=c*c;cm=Math.max(cm,c)}}
  const dt=.58*h/cm,k=dt*dt/(h*h);let p=new Float32Array(N),q=new Float32Array(N),z=new Float32Array(N),steps=0;
  return{n,dt,ins,get p(){return p},get steps(){return steps},add(P){for(const[x,y,w,a]of P){const i0=(x+R)/h-.5,j0=(y+R)/h-.5,s=Math.max(2.4,w/h),m=Math.ceil(3*s);for(let j=Math.max(1,Math.floor(j0-m));j<=Math.min(n-2,j0+m);j++)for(let i=Math.max(1,Math.floor(i0-m));i<=Math.min(n-2,i0+m);i++){const t=j*n+i;if(!ins[t])continue;const v=a*Math.exp(-((i-i0)**2+(j-j0)**2)/(2*s*s));p[t]+=v;q[t]+=v}}},
    step(m){for(let u=0;u<m;u++){for(let j=1;j<n-1;j++)for(let t=j*n+1,e=j*n+n-1;t<e;t++)if(ins[t]){const l=p[t-1]+p[t+1]+p[t-n]+p[t+n]-4*p[t],l0=q[t-1]+q[t+1]+q[t-n]+q[t+n]-4*q[t];z[t]=(2*p[t]-q[t]*.9985+k*c2[t]*l+.035*(l-l0))/1.0015}const o=q;q=p;p=z;z=o;steps++}},max(){let a=0;for(let i=0;i<N;i++){const v=Math.abs(p[i]);if(v>a)a=v}return a}}};
const LOOK={siril:{st:[[0,'#fff6c8'],[.11,'#fffbe8'],[.35,'#d6f7ff'],[.7,'#8fe0fa'],[1,'#4fb9e6']],halo:'#6fd0f5',hole:'#0c2c46',rim:'#ffffff',line:'rgba(10,50,80,.5)',ink:'#0b2c40'},anti:{st:[[0,'#fff8dc'],[.4,'#ffe49a'],[.85,'#ffb54d'],[1,'#f08a2c']],halo:'#ff5ad1',hole:'#4a1540',rim:'#ff9be4',line:'rgba(110,50,0,.5)',ink:'#4a2400'},ansel:{st:[[0,'#ffe9d0'],[.12,'#ffd3a6'],[.55,'#ff9a52'],[1,'#e8612c']],halo:'#ff7a3d',hole:'#3b1208',rim:'#ffd9a8',line:'rgba(110,30,0,.45)',ink:'#4a1800'},alsira:{st:[[0,'#e8eaff'],[.6,'#98a4ff'],[1,'#4a55b8']],halo:'#a4adff',hole:'#10133a',rim:'#ffffff',line:'rgba(20,24,80,.5)',ink:'#14183f'},lich:{st:[[0,'#ffffff'],[.7,'#dbe6ff'],[1,'#a9bfe8']],halo:'#7fb0ff',hole:'#141c30',rim:'#ffffff',line:'rgba(30,50,90,.5)',ink:'#1a2540'},eye:{st:[[0,'#f4f1ff'],[.6,'#cfd6ff'],[1,'#a99cf0']],halo:'#a4adff',hole:'#1a1440',rim:'#ffffff',line:'rgba(50,40,110,.5)',ink:'#241a55'}};
const LIFE=2.6;
M.createStar=function(host){const cv=host.canvas,x=cv.getContext('2d');let S=null,raf=0,W=0,H=0,d=1,ev=null,t0=0,wave=null,wk='',amp=0,ref=1,bits=[],last=0,inset=null;const im=document.createElement('canvas'),ix=im.getContext('2d');
  function sync(s){S=s;if(!s.on){cv.style.display='none';cancelAnimationFrame(raf);raf=0;ev=null;wave=null;bits=[];return}cv.style.display='';const nd=Math.min(2,devicePixelRatio||1);if(W!==s.W||H!==s.H||d!==nd){W=s.W;H=s.H;d=nd;cv.width=Math.round(W*d);cv.height=Math.round(H*d)}
    if(!s.ev){ev=null;wave=null;bits=[];amp=0}else if(s.ev!==ev){const f=s.ev.fresh;ev=s.ev;ev.fresh=0;if(f&&!host.noAnim()){t0=performance.now();hit(ev)}else{t0=-1e9;amp=0}}
    if(!raf)raf=requestAnimationFrame(frame)}
  function hit(e){if(!(e.E>0))return;const g=cl((Math.log10(e.E)-1)/9,.12,1);if(wk!==e.key||!wave){wave=M.starWave(e.R,e.cs);wk=e.key;amp=0}
    // 波のもと:通り道に沿って、落としたエネルギーの多い所ほど強く押す
    const P=[],v=e.cav,N=v.s1>0?v.a.length-1:0;if(N){const m=Math.max(...v.a,1e-12);for(let i=0;i<=N;i+=2)P.push([e.X+e.d[0]*v.s1*i/N,e.Y+e.d[1]*v.s1*i/N,v.a[i]*.6,(v.a[i]/m)**2*.5])}P.push([e.X-e.n[0]*e.R*.03,e.Y-e.n[1]*e.R*.03,Math.max(v.a0*.5,e.wide?e.R*.35:0),1]);wave.add(P);ref=Math.max(wave.max(),1e-9);amp=g;
    const r=Math.random,n=Math.round(6+34*g),lk=LOOK[e.look];for(let i=0;i<n;i++){const o=e.pass&&r()<.6,s=o?e.cav.s1:0,ax=o?e.d:e.n,a=(r()-.5)*(o?.9:1.7),c=Math.cos(a),q=Math.sin(a),u=e.R*(1.2+3.2*r())*(.4+g);bits.push({x:e.X+e.d[0]*s,y:e.Y+e.d[1]*s,vx:(ax[0]*c-ax[1]*q)*u,vy:(ax[1]*c+ax[0]*q)*u,r:e.R*(.004+.018*r()*r())*(.5+g),t:o?-.05:0,l:.5+.9*r(),c:r()<.35?'#ffffff':lk.halo,back:e.back})}if(bits.length>260)bits.splice(0,bits.length-260)}
  // 星を1つ描く(画面の倍率は変換にまかせる)。g:穴の開き具合(null = 穴なし)
  function star(c,s,px,g,wv,txt){const R=s.R,L=LOOK[s.look],gr=c.createRadialGradient(0,0,0,0,0,R);for(const[u,q]of L.st)gr.addColorStop(u,q);const dead=s.sh<1;
    c.save();c.beginPath();c.arc(0,0,R,0,TAU);c.clip();c.fillStyle=gr;c.fillRect(-R,-R,2*R,2*R);
    if(s.facet){c.fillStyle='rgba(255,255,255,.16)';for(let i=0;i<7;i++){const a=i*.9+.3;c.beginPath();c.moveTo(0,0);c.lineTo(R*Math.cos(a)*1.1,R*Math.sin(a)*1.1);c.lineTo(R*Math.cos(a+.42)*1.1,R*Math.sin(a+.42)*1.1);c.fill()}}
    if(wv&&wave){c.globalAlpha=1;c.imageSmoothingEnabled=true;c.drawImage(im,-R,-R,2*R,2*R)}
    c.strokeStyle=L.line;c.lineWidth=px;c.setLineDash([4*px,4*px]);for(const l of s.lay)if(l.r>0&&l.r<R*.999){c.beginPath();c.arc(0,0,l.r,0,TAU);c.stroke()}c.setLineDash([]);
    if(s.core>0){c.fillStyle='#fffbe0';c.beginPath();c.arc(0,0,s.core,0,TAU);c.fill();c.strokeStyle='rgba(120,70,0,.7)';c.lineWidth=1.2*px;c.stroke()}
    if(g&&ev){for(const P of hole(ev,g)){M.pathOf(c,P);c.strokeStyle=ev.anti?'#ff5ad1':L.rim;c.globalAlpha=.75;c.lineWidth=2*px;c.stroke()}c.globalAlpha=1;for(const P of hole(ev,g)){M.pathOf(c,P);c.fillStyle=L.hole;c.fill()}}
    c.restore();c.strokeStyle=s.guard?'#e8fbff':L.rim;c.globalAlpha=s.guard?1:.8;c.lineWidth=(s.guard?4:1.5)*px;if(s.guard)c.setLineDash([10*px,6*px]);c.beginPath();c.arc(0,0,R,0,TAU);c.stroke();c.setLineDash([]);c.globalAlpha=1}
  function frame(now){raf=0;if(!S||!S.on)return;const s=S,dt=Math.min(.05,(now-last)/1000);last=now;const t=ev?(now-t0)/1000:99,k=s.k*s.sh,px=1/k,L=LOOK[s.look];let live=t<LIFE;
    const same=ev&&ev.key===s.key;x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,W,H);const base=(sx=1)=>x.setTransform(d*k*sx,0,0,d*k*sx,d*s.ox,d*s.oy);
    // 音波を進めて絵にする
    let wt=null;if(wave&&same&&t<LIFE&&amp>0){if(dt>0&&!s.gone)wave.step(Math.min(10,Math.max(1,Math.round(dt*460))));const n=wave.n,D=ix.createImageData(n,n),p=wave.p,f=amp*cl((LIFE-t)/.9,0,1);ref=Math.max(ref*Math.exp(-dt*2.2),wave.max()*.55,1e-12);if(im.width!==n)im.width=im.height=n;for(let i=0;i<n*n;i++){const v=p[i]/ref,a=Math.min(1,Math.abs(v));if(a<.02)continue;const c=v>0?[255,92,20]:[20,70,255];D.data.set([c[0],c[1],c[2],255*Math.min(.8,Math.sqrt(a)*.95)*f],4*i)}ix.putImageData(D,0,0);wt=1}
    base();
    if(s.gone){x.setLineDash([8*px,8*px]);x.strokeStyle=L.halo;x.globalAlpha=.6;x.lineWidth=1.5*px;x.beginPath();x.arc(0,0,s.R/s.sh,0,TAU);x.stroke();x.setLineDash([]);x.globalAlpha=1}
    else{// まわりの光・円盤・腕
      const hr=s.R*1.32,hg=x.createRadialGradient(0,0,s.R*.9,0,0,hr);hg.addColorStop(0,L.halo+'70');hg.addColorStop(1,L.halo+'00');x.fillStyle=hg;x.beginPath();x.arc(0,0,hr,0,TAU);x.fill();
      if(s.sh<.985){x.setLineDash([3*px,6*px]);x.strokeStyle=L.halo;x.globalAlpha=.55;x.lineWidth=px;x.beginPath();x.arc(0,0,s.R/s.sh,0,TAU);x.stroke();x.setLineDash([]);x.globalAlpha=1}
      const disk=(a,b)=>{x.strokeStyle='#a4adff';x.globalAlpha=.55;x.lineWidth=s.disk*px;x.beginPath();x.ellipse(0,0,s.R*1.9,s.R*.42,0,a,b);x.stroke();x.globalAlpha=1};if(s.disk)disk(Math.PI,TAU);
      if(s.arm){const A=s.arm,g=x.createRadialGradient(A.x,A.y,0,A.x,A.y,A.r);g.addColorStop(0,L.st[1][1]);g.addColorStop(1,L.halo);x.fillStyle=g;x.beginPath();x.arc(A.x,A.y,A.r,0,TAU);x.fill();x.strokeStyle=L.rim;x.lineWidth=1.5*px;x.stroke();if(ev&&same&&t<1&&ev.arm){const o=ev.arm,q=1-cl((t-.2)/.7,0,1);x.save();x.clip();x.strokeStyle=L.hole;x.lineWidth=Math.max(ev.D*1.2,3*px)*q;x.beginPath();x.moveTo(o.X-ev.d[0]*.01,o.Y-ev.d[1]*.01);x.lineTo(o.X+ev.d[0]*o.s,o.Y+ev.d[1]*o.s);x.stroke();x.restore()}}
      // 体が揺れる:当たった向きにつぶれて戻る(面積は同じ)
      const w=same&&t<LIFE&&ev.shake>0?ev.shake*Math.exp(-t*1.5)*Math.cos(t*13):0,a=ev?Math.atan2(ev.d[1],ev.d[0]):0;x.save();if(w){x.rotate(a);x.scale(1-w,1/(1-w));x.rotate(-a)}
      const op=cl(t/.1,0,1),g=same&&t<LIFE&&!s.busy0?u=>op*(1-(z=>z*z*(3-2*z))(cl((t-.35-.45*(1-u))/.9,0,1))):null;star(x,s,px,g,wt);x.restore();if(s.disk)disk(0,Math.PI);
      if(!s.busy){const h=s.hit;x.setLineDash([5*px,4*px]);x.strokeStyle='#fff';x.globalAlpha=.8;x.lineWidth=1.4*px;x.beginPath();x.moveTo(h.X,h.Y);x.lineTo(h.X+h.d[0]*h.L,h.Y+h.d[1]*h.L);x.stroke();x.setLineDash([]);x.globalAlpha=1;x.lineWidth=1.6*px;const o=s.arm&&s.arm.hit||h;x.beginPath();x.moveTo(o.X-h.d[0]*26*px,o.Y-h.d[1]*26*px);x.lineTo(o.X-h.d[0]*6*px,o.Y-h.d[1]*6*px);x.stroke();x.beginPath();x.arc(h.X,h.Y,5*px,0,TAU);x.stroke()}}
    for(let i=bits.length-1;i>=0;i--){const b=bits[i];b.t+=dt;if(b.t<0){live=true;continue}if(b.t>b.l){bits.splice(i,1);continue}live=true;if(b.back){const r=Math.hypot(b.x,b.y)||1;b.vx-=b.x/r*s.R*14*dt;b.vy-=b.y/r*s.R*14*dt}b.x+=b.vx*dt;b.y+=b.vy*dt;x.globalAlpha=1-b.t/b.l;x.fillStyle=b.c;x.beginPath();x.arc(b.x,b.y,b.r,0,TAU);x.fill()}x.globalAlpha=1;
    // 文字
    x.setTransform(d,0,0,d,0,0);x.font='13px system-ui,sans-serif';x.fillStyle='#fff';x.shadowColor='#000';x.shadowBlur=3;x.textAlign='left';x.fillText(s.label,14,24);if(wt&&!s.gone)x.fillText('音波(押し 橙 ⋅ 引き 青) '+host.time(wave.steps*wave.dt),14,42);
    if(s.gone){x.textAlign='center';x.fillText('体は失われた(リセットで元に戻る)',s.ox,s.oy);x.textAlign='left'}
    const bar=(X,Y,kk,mw)=>{const p=Math.log10(mw/kk),e=Math.floor(p),m=10**(p-e),u=(m>=5?5:m>=2?2:1)*10**e;x.strokeStyle='#fff';x.lineWidth=1.5;x.beginPath();x.moveTo(X,Y-5);x.lineTo(X,Y);x.lineTo(X+u*kk,Y);x.lineTo(X+u*kk,Y-5);x.stroke();x.fillText(host.len(u),X+u*kk+6,Y+3)};bar(14,H-15,k,W*.2);x.shadowBlur=0;
    // 層の名前
    if(!s.gone){x.font='11.5px system-ui,sans-serif';x.fillStyle=L.ink;x.textAlign='center';let y0=-1e9;for(const l of s.lay){const y=s.oy+l.y*k;if(l.h*k<13&&!l.on||y-y0<13||y>H-6)continue;x.fillText(l.nm,s.ox,y+4);y0=y}x.textAlign='left'}
    // 縮小図(全体が見えていないとき)
    inset=null;if(!s.whole&&!s.gone){const h=Math.min(110,H*.3),q=h/(2.4*s.R),X=W-h-10,Y=10;inset={X,Y,w:h,h,q,x0:-1.2*s.R,y0:-1.2*s.R};panel(X,Y,h,h);x.save();x.beginPath();x.roundRect(X,Y,h,h,8);x.clip();x.setTransform(d*q,0,0,d*q,d*(X+h/2),d*(Y+h/2));star(x,s,1/q,null);const g=s.hit;x.strokeStyle='#ff3d7f';x.lineWidth=2/q;x.beginPath();x.moveTo(g.X-g.d[0]*s.R*2,g.Y-g.d[1]*s.R*2);x.lineTo(g.X,g.Y);x.stroke();x.strokeStyle='#fff';x.lineWidth=1.2/q;x.strokeRect(-s.ox/k,-s.oy/k,W/k,H/k);x.restore()}
    // 当たった所の拡大図:一番大きく開いたときの形を残す
    if(ev&&same&&!s.gone&&ev.lens>0&&t>.1){const h=Math.min(150,W*.34,H*.44),X=W-h-10,Y=H-h-10,q=h/ev.lens,cx=X+h*.42,cy=Y+h/2;panel(X,Y,h,h);x.save();x.beginPath();x.roundRect(X,Y,h,h,8);x.clip();x.setTransform(d*q,0,0,d*q,d*(cx-ev.X*q),d*(cy-ev.Y*q));star(x,s,1/q,()=>1);if(ev.flat){const n=ev.n,a=Math.atan2(n[1],n[0]);x.translate(ev.X+n[0]*ev.D*.09,ev.Y+n[1]*ev.D*.09);x.rotate(a);x.fillStyle='#aeb4bf';x.beginPath();x.ellipse(0,0,ev.D*.09,ev.D*.95,0,0,TAU);x.fill()}
      else if(ev.dep>0&&!ev.pass){const u=ev.dep,X1=ev.X+ev.d[0]*u,Y1=ev.Y+ev.d[1]*u,z=5/q;x.strokeStyle='#ff3d7f';x.lineWidth=2/q;x.beginPath();x.moveTo(ev.X-ev.d[0]*z*3,ev.Y-ev.d[1]*z*3);x.lineTo(X1,Y1);x.moveTo(X1-z,Y1-z);x.lineTo(X1+z,Y1+z);x.moveTo(X1-z,Y1+z);x.lineTo(X1+z,Y1-z);x.stroke()}
      x.restore();x.font='11.5px system-ui,sans-serif';x.fillStyle='#fff';x.shadowColor='#000';x.shadowBlur=3;x.shadowBlur=0;x.fillStyle='rgba(14,16,26,.72)';x.beginPath();x.roundRect(X+1,Y+1,h-2,ev.cap2?35:20,[7,7,0,0]);x.fill();x.fillStyle='#fff';x.fillText(ev.cap,X+7,Y+15);if(ev.cap2){x.fillStyle='#ff9dbd';x.fillText(ev.cap2,X+7,Y+30);x.fillStyle='#fff'}bar(X+8,Y+h-9,q,h*.32);x.shadowBlur=0}
    if(live)raf=requestAnimationFrame(frame)}
  function panel(X,Y,w,h){x.fillStyle='rgba(14,16,26,.9)';x.beginPath();x.roundRect(X,Y,w,h,8);x.fill();x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=1;x.stroke()}
  return{sync,get inset(){return inset}}};
})(globalThis.M2=globalThis.M2||{});
