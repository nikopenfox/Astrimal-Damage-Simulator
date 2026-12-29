// 断面を Canvas に描く。画面とのつなぎは host が持つ
// host:{canvas, color(T)→熱放射の色, hot(h,now)→{T,lat,dep}, noAnim()}
(function(M){'use strict';
const cl=(x,a,b)=>Math.min(b,Math.max(a,x)),CUT=.17;
const RAMP=[[293,[40,60,120]],[450,[40,140,170]],[700,[90,190,110]],[1100,[240,210,70]],[1800,[240,110,40]],[3100,[255,240,225]]];
const ramp=T=>{let i=0;while(i<RAMP.length-2&&T>RAMP[i+1][0])i++;const[a,p]=RAMP[i],[b,q]=RAMP[i+1],f=cl((T-a)/(b-a),0,1);return`rgb(${p.map((v,j)=>Math.round(v+(q[j]-v)*f)).join(',')})`};
M.create=function(host){const cv=host.canvas,x=cv.getContext('2d');let W=0,H=0,d=1,cam=0,raf=0,last=0,S=null,ms=null,sig='',parts=[],wasOn=false,info={};
  const born=new WeakMap(),shapesOf=new WeakMap(),distOf=new WeakMap();
  const shp=m=>{let s=shapesOf.get(m);if(!s){shapesOf.set(m,s=M.shapes(m));for(const h of s)h.id=++nid}return s};let nid=0,tM=0,late=0;
  // s:{on,W,H,cx,cy,ppm,T,Hp,aim,ang,D,marks:[{d2,hot}],gone,lines,mode,traj,label}
  function sync(s){S=s;if(!s.on){wasOn=false;cv.style.display='none';cancelAnimationFrame(raf);raf=0;parts=[];return}
    cv.style.display='';const nd=Math.min(2,devicePixelRatio||1);if(W!==s.W||H!==s.H||d!==nd){W=s.W;H=s.H;d=nd;cv.width=Math.round(W*d);cv.height=Math.round(H*d)}
    if(!wasOn||host.noAnim())cam=s.aim;wasOn=true;const now=performance.now(),hs=[],own=[];
    for(const m of s.marks)for(const h of shp(m.d2)){hs.push(h);own.push(m)}
    const ah=cl((s.D||.02)/3,.0025,.012),sg=[s.aim.toFixed(4),s.ang.toFixed(3),ah.toFixed(4),hs.length,hs.map(h=>h.id).join()].join("|");
    // 連射のあいだは、分割のし直しを 0.25 秒に1回までにする
    clearTimeout(late);if(sg!==sig&&ms&&hs.length>ms.holes.length&&ms.holes.length&&now-tM<250&&!host.noAnim()&&!s.gone){late=setTimeout(()=>S===s&&sync(s),260-(now-tM));kick();return}
    if(sg!==sig){sig=sg;tM=now;const t0=performance.now();ms=M.mesh({k0:ms&&hs.length>8&&hs.length>=ms.holes.length?Math.max(1,ms.k*.9):1,T:s.T,Hp:s.Hp,holes:hs,aim:{y:s.aim,tan:Math.tan(Math.min(s.ang,1.4)),h:ah}});ms.own=own;info={ms:performance.now()-t0,nt:ms.nt,nn:ms.nn}}
    hs.forEach((h,i)=>{const m=own[i];if(born.has(h))return;const an=!host.noAnim();born.set(h,an&&m.d2.fresh?now:-1e9);if(an&&m.d2.fresh&&!s.gone)parts.push(...M.spawn(ms,i,{ang:m.d2.ang||0,kin:m.d2.kin,T0:m.hot?m.hot.T0:m.d2.T0||293,frac:h.V3>0?m.d2.V/h.V3:1,view:s.H/s.ppm,delay:xx=>xx/s.T*CUT}))});
    for(const m of s.marks)m.d2.fresh=0;
    if(parts.length>1500)parts.splice(0,parts.length-1500);kick()}
  function kick(){if(!raf){last=performance.now();raf=requestAnimationFrame(frame)}}
  function frame(now){raf=0;if(!S||!S.on)return;const dt=Math.min(.05,(now-last)/1000);last=now;let live=false;
    if(Math.abs(cam-S.aim)>2e-4){cam+=(S.aim-cam)*(1-Math.exp(-dt*12));live=true}else cam=S.aim;
    M.stepParticles(parts,dt,S.H/S.ppm);if(parts.length)live=true;if(paint(now))live=true;if(live)raf=requestAnimationFrame(frame)}
  function tris(filter){const co=ms.co,t=ms.tri;x.beginPath();for(let e=0;e<ms.nt;e++)if(filter(e)){const a=2*t[3*e],b=2*t[3*e+1],c=2*t[3*e+2];x.moveTo(co[a],co[a+1]);x.lineTo(co[b],co[b+1]);x.lineTo(co[c],co[c+1]);x.closePath()}}
  function paint(now){let live=false;const s=S,k=s.ppm;x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,W,H);const X0=s.cx-s.T*k/2,Y0=s.cy-cam*k;
    const world=()=>x.setTransform(d*k,0,0,d*k,d*X0,d*Y0);world();const px=1/k;
    if(!s.gone){
      const alive=new Uint8Array(ms.nt);for(let e=0;e<ms.nt;e++){const h=ms.hole[e];if(h<0){alive[e]=1;continue}const hb=now-(born.get(ms.holes[h])??-1e9);if(hb<ms.cx[e]/s.T*CUT*1000){alive[e]=1;live=true}}
      // 穴:切り口の向こう側の壁(暗い)。割れ目は向こうが見える
      x.fillStyle='#17161c';x.strokeStyle='#17161c';x.lineWidth=.8*px;tris(e=>!alive[e]&&ms.holes[ms.hole[e]].kind!=='crack');x.fill();x.stroke();
      const g=x.createLinearGradient(0,0,s.T,0);if(s.mode==='temp'){g.addColorStop(0,ramp(293));g.addColorStop(1,ramp(293))}else{g.addColorStop(0,'#dfe4ec');g.addColorStop(.4,'#9aa4b2');g.addColorStop(1,'#667080')}
      x.fillStyle=g;x.strokeStyle=g;x.lineWidth=.8*px;tris(e=>alive[e]);x.fill();x.stroke();
      // 温度:1Dの熱(温まった幅・深さ・温度)を、穴の壁からの距離で要素に配る
      const hot=[];ms.own.forEach((m,i)=>{if(!m.hot||ms.holes[i].kind==='spall'||ms.holes[i].kind==='crack')return;const q=host.hot(m.hot,now);if(q.T>(s.mode==='temp'?330:750)){hot.push([i,q,m.hot.kind]);live=true}});
      if(hot.length){let dm=distOf.get(ms);if(!dm)distOf.set(ms,dm=[]);const te=new Float32Array(ms.nt).fill(293);
        for(const[i,q,kd]of hot){const h=ms.holes[i];let D=dm[i];if(!D){D=dm[i]=new Float32Array(ms.nt);for(let e=0;e<ms.nt;e++)D[e]=kd==='stop'?Math.max(0,Math.hypot(ms.cx[e]-h.tip[0],ms.cy[e]-h.tip[1])-h.a):M.dist(h,ms.cx[e],ms.cy[e])}
          const la=Math.max(kd==='surf'?q.dep:q.lat,.6*px);for(let e=0;e<ms.nt;e++){const u=D[e]/la;if(u<3){const T=293+(q.T-293)*Math.exp(-u*u);if(T>te[e])te[e]=T}}}
        const bins=new Map(),lo=s.mode==='temp'?310:750;for(let e=0;e<ms.nt;e++)if(alive[e]&&te[e]>lo){const b=Math.round(Math.log(te[e]/293)*14);(bins.get(b)||bins.set(b,[]).get(b)).push(e)}
        for(const[b,L]of bins){const T=293*Math.exp(b/14),c=s.mode==='temp'?ramp(T):host.color(T),set=new Set(L);x.globalAlpha=s.mode==='temp'?1:cl((T-700)/500,.15,1);x.fillStyle=x.strokeStyle=c;x.lineWidth=.6*px;tris(e=>set.has(e));x.fill();if(x.globalAlpha===1)x.stroke()}x.globalAlpha=1}
      if(s.lines){x.strokeStyle='rgba(15,20,32,.42)';x.lineWidth=.6*px;tris(e=>alive[e]&&ms.area[e]*k*k>3);x.stroke()}
      // 外形と穴の縁(片側だけ残っている辺)
      const co=ms.co,t=ms.tri,E=new Map(),nn=ms.nn;for(let e=0;e<ms.nt;e++)if(alive[e])for(let i=0;i<3;i++){const a=t[3*e+i],b=t[3*e+(i+1)%3],q=a<b?a*nn+b:b*nn+a;if(E.has(q))E.delete(q);else E.set(q,[a,b])}
      x.beginPath();for(const[a,b]of E.values()){x.moveTo(co[2*a],co[2*a+1]);x.lineTo(co[2*b],co[2*b+1])}x.strokeStyle='#1c212b';x.lineWidth=1.4*px;x.stroke()}
    // 粒子
    for(const p of parts){if(p.t0>0)continue;const f=1-p.age/p.life;x.globalAlpha=p.kind===2?f*.5:Math.min(1,f*2);const hotc=p.T>750?host.color(p.T):'#c3cad6';x.fillStyle=p.kind===2?'#ffd9a0':hotc;x.beginPath();
      if(p.kind===0){const c=Math.cos(p.rot),n=Math.sin(p.rot),z=Math.max(1,1.3*px/Math.max(p.r,1e-9));for(let i=0;i<3;i++){const a=p.p[2*i]*z,b=p.p[2*i+1]*z;x[i?'lineTo':'moveTo'](p.x+a*c-b*n,p.y+a*n+b*c)}x.closePath()}else x.arc(p.x,p.y,Math.max(p.r*(p.kind===2?2.2:.9),1.3*px),0,6.283);x.fill()}
    x.globalAlpha=1;x.setTransform(d,0,0,d,0,0);
    if(s.traj&&!s.gone){const g=s.traj;x.strokeStyle='#ff3d7f';x.lineWidth=3;x.lineCap='round';x.beginPath();x.moveTo(g.gx,g.gy);x.lineTo(g.gx+g.dx*g.len,g.gy+g.dy*g.len);x.stroke()}
    // 狙う点・縮尺・温度の目盛り
    x.font='13px system-ui,sans-serif';x.fillStyle='#fff';x.strokeStyle='#fff';x.lineWidth=1.5;
    if(!s.gone){x.beginPath();x.moveTo(X0-14,s.cy);x.lineTo(X0-4,s.cy);x.stroke();x.beginPath();x.arc(X0,s.cy,4,0,6.283);x.stroke()}
    const u=[.005,.01,.02,.05,.1,.2,.5].find(v=>v*k>=46)||.5,bx=14,by=H-16;x.beginPath();x.moveTo(bx,by-4);x.lineTo(bx,by);x.lineTo(bx+u*k,by);x.lineTo(bx+u*k,by-4);x.stroke();x.shadowColor='#000';x.shadowBlur=3;x.fillText(u<.01?'5 mm':u*100+' cm',bx+u*k+8,by+1);x.fillText(s.label+(s.lines&&!s.gone?` ⋅ ${info.nt.toLocaleString()}要素`:''),14,24);x.shadowBlur=0;
    if(s.mode==='temp'){const y=40,w=120,g=x.createLinearGradient(14,0,14+w,0),a=Math.log(293),b=Math.log(3100);for(let i=0;i<=20;i++)g.addColorStop(i/20,ramp(Math.exp(a+(b-a)*i/20)));x.fillStyle=g;x.fillRect(14,y,w,8);x.fillStyle='#fff';x.font='12px system-ui,sans-serif';x.fillText('293 K',14,y+22);x.textAlign='right';x.fillText('3,100 K',14+w,y+22);x.textAlign='left'}
    return live}
  return{sync,kick,get info(){return info},get mesh(){return ms},get parts(){return parts}}};
})(globalThis.M2=globalThis.M2||{});
