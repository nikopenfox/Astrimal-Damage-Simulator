// 断面を Canvas に描く。画面とのつなぎは host が持つ
// host:{canvas, color(T)→熱放射の色, hot(h,now)→{T,lat,dep}, noAnim()}
(function(M){'use strict';
const cl=(x,a,b)=>Math.min(b,Math.max(a,x)),CUT=.17;
const RAMP=[[293,[40,60,120]],[450,[40,140,170]],[700,[90,190,110]],[1100,[240,210,70]],[1800,[240,110,40]],[3100,[255,240,225]]];
const ramp=T=>{let i=0;while(i<RAMP.length-2&&T>RAMP[i+1][0])i++;const[a,p]=RAMP[i],[b,q]=RAMP[i+1],f=cl((T-a)/(b-a),0,1);return`rgb(${p.map((v,j)=>Math.round(v+(q[j]-v)*f)).join(',')})`};
M.create=function(host){const cv=host.canvas,x=cv.getContext('2d');let F=null,ev=null,base=null,pre=null,W=0,H=0,d=1,cam=0,raf=0,last=0,S=null,ms=null,sig='',parts=[],wasOn=false,info={};
  const born=new WeakMap(),shapesOf=new WeakMap(),distOf=new WeakMap();
  const shp=m=>{let s=shapesOf.get(m);if(!s){shapesOf.set(m,s=M.shapes(m));for(const h of s)h.id=++nid}return s};let nid=0,tM=0,late=0;
  // s:{on,W,H,cx,cy,ppm,T,Hp,aim,ang,D,marks:[{d2,hot}],gone,lines,mode,traj,label}
  function sync(s){S=s;if(!s.on){wasOn=false;cv.style.display='none';cancelAnimationFrame(raf);raf=0;parts=[];settle();return}
    if(!s.ev&&!s.marks.length){F=null;ev=base=pre=null}else if(s.gone)F=null;
    cv.style.display='';const nd=Math.min(2,devicePixelRatio||1);if(W!==s.W||H!==s.H||d!==nd){W=s.W;H=s.H;d=nd;cv.width=Math.round(W*d);cv.height=Math.round(H*d)}
    if(!wasOn||host.noAnim())cam=s.aim;wasOn=true;const now=performance.now(),hs=[],own=[];
    for(const m of s.marks)for(const h of shp(m.d2)){hs.push(h);own.push(m)}
    const ah=cl((s.D||.02)/3,.0025,.012),sg=[s.aim.toFixed(4),s.ang.toFixed(3),ah.toFixed(4),hs.length,hs.map(h=>h.id).join()].join("|");
    // 連射のあいだは、分割のし直しは間をあける(0.45 秒に1回まで)
    clearTimeout(late);if(sg!==sig&&ms&&hs.length>ms.holes.length&&ms.holes.length&&now-tM<(s.busy?450:250)&&!host.noAnim()&&!s.gone){late=setTimeout(()=>S===s&&sync(s),(s.busy?460:260)-(now-tM));kick();return}
    if(sg!==sig||s.ev&&s.ev!==ev)settle();
    if(sg!==sig){sig=sg;tM=now;const t0=performance.now();ms=M.mesh({k0:ms&&hs.length>8&&hs.length>=ms.holes.length?Math.max(1,ms.k*.9):1,T:s.T,Hp:s.Hp,holes:hs,aim:{y:s.aim,tan:Math.tan(Math.min(s.ang,1.4)),h:ah}});ms.own=own;if(base)base=M.carry(src,ms);if(pre&&!(s.ev&&s.ev!==ev))pre=preSrc?M.carry(preSrc,ms):null;info={ms:performance.now()-t0,nt:ms.nt,nn:ms.nn}}
    // 新しい攻撃の応力波:分割した板で解き始める
    if(s.gone||host.noAnim()){F=null;if(s.ev)ev=s.ev}else if(s.ev&&s.ev!==ev){ev=s.ev;pre=base;preSrc=src;start(ev.loads.length>0)}
    hs.forEach((h,i)=>{const m=own[i];if(born.has(h))return;const an=!host.noAnim();born.set(h,an&&m.d2.fresh?now:-1e9);if(an&&m.d2.fresh&&!s.gone)parts.push(...M.spawn(ms,i,{ang:m.d2.ang||0,kin:m.d2.kin,T0:m.hot?m.hot.T0:m.d2.T0||293,frac:h.V3>0?m.d2.V/h.V3:1,view:s.H/s.ppm,delay:xx=>xx/s.T*CUT}))});
    for(const m of s.marks)m.d2.fresh=0;
    if(parts.length>1500)parts.splice(0,parts.length-1500);kick()}
  // 波の時計:波が裏ではね返るまでの最初の 45 µs をゆっくり(2.6 秒)、残りを 1.8 秒で見せる。穴が開く絵は弾の動きに合わせて先に終わる
  // 計算を途中で終えるとき(次の弾・狙いの変更):荷重が終わる所まで、40 ms(連射中は 20 ms)を限度に進めてから形を残す
  let src=null,preSrc=null;
  function commit(){const q=F.q.snap();src=base={ms:F.ms,U:q.U,ep:q.ep.slice(),fail:q.fail.slice(),gone:q.gone.slice()};if(ms!==F.ms)base=M.carry(src,ms)}
  function settle(){if(!F)return;const te=Math.min(F.win,Math.max(...ev.loads.map(l=>l.tp))+5e-6),t1=performance.now();let i=0;while(F.q.t<te&&(++i%8||performance.now()-t1<(S&&S.busy?20:40)))F.q.step();F.snap=F.q.snap();fly();commit();F=null}
  // 板から離れた塊を飛ばす
  function fly(){const L=F.snap.chunks;for(;F.nc<L.length;F.nc++){const c=L[F.nc],U=F.snap.U,co=F.ms.co,t=F.ms.tri;let x0=0,y0=0;const P=[];for(const e of c.els)for(let i=0;i<3;i++){const k=t[3*e+i],a=co[2*k]+U[2*k],b=co[2*k+1]+U[2*k+1];P.push(a,b);x0+=a;y0+=b}x0/=P.length/2;y0/=P.length/2;for(let i=0;i<P.length;i+=2){P[i]-=x0;P[i+1]-=y0}
      const sp=Math.hypot(c.v[0],c.v[1]),k=S.H/S.ppm*(.25+.25*Math.log10(1+sp/5))/Math.max(sp,1e-6),out=x0>S.T*.5?1:-1;parts.push({x:x0,y:y0,vx:Math.max(Math.abs(c.v[0])*k,.08*S.H/S.ppm)*out,vy:c.v[1]*k,p:P,r:Math.sqrt(c.A/Math.PI),kind:3,T:293,rot:0,w:(Math.random()-.5)*4,t0:0,life:2.2,age:0})}}
  function start(go){F=null;if(!go||!ms||!ev||!ev.loads.length)return;const q=M.fem(ms,{y:ev.y,ang:ev.ang,pass:ev.pass,loads:ev.loads,own:i=>ms.own[i]&&ms.own[i].d2.ev===ev.id&&ms.holes[i].kind!=='spall'&&ms.holes[i].kind!=='crack'},ev.cold?M.COLD:M.STEEL,pre),win=M.waveWin(ev),te=4.5e-5;
    F={q,ms,win,te,r1:te/2.6,r2:(win-te)/1.8,clock:0,fade:1,nc:0};let p=0;for(const l of ev.loads)p=Math.max(p,l.p);F.ref=cl(p*.2,2e6,1e9);F.snap=q.snap()}
  function advance(dt){if(F.clock>=F.win){F.fade-=dt/.7;if(F.fade<=0){commit();F=null;return false}return true}
    const t1=performance.now();F.clock=Math.min(F.win,F.clock+dt*(F.clock<F.te?F.r1:F.r2));let i=0;while(F.q.t<F.clock){F.q.step();if(++i%4===0&&performance.now()-t1>14){F.clock=Math.min(F.clock,F.q.t);break}}F.snap=F.q.snap();fly();return true}
  function replay(){if(S&&S.on&&!S.gone&&!host.noAnim()&&ev){F=null;start(true);kick()}}
  function kick(){if(!raf){last=performance.now();raf=requestAnimationFrame(frame)}}
  function frame(now){raf=0;if(!S||!S.on)return;const dt=Math.min(.05,(now-last)/1000);last=now;let live=false;
    if(Math.abs(cam-S.aim)>2e-4){cam+=(S.aim-cam)*(1-Math.exp(-dt*12));live=true}else cam=S.aim;
    M.stepParticles(parts,dt,S.H/S.ppm);if(parts.length)live=true;if(F&&advance(dt))live=true;if(paint(now))live=true;if(live)raf=requestAnimationFrame(frame)}
  // 面は画素ごとに塗る:画素→要素の表 pix を視点ごとに作り、要素の色を引く(三角形を毎回パスで塗るより20倍ほど速い)。線は別の層に描いて使い回す
  let pix=null;const off=document.createElement('canvas');
  function pixels(X0,Y0,dc,ver){const k=S.ppm*d,mg=Math.ceil(.03*k),x0=Math.floor(X0*d)-mg,w=Math.ceil((X0+S.T*S.ppm)*d)+mg-x0,h=cv.height;if(pix&&pix.ms===ms&&pix.k===k&&pix.x0===x0&&pix.Y0===Y0&&pix.w===w&&pix.h===h&&pix.ver===ver)return pix;
    const id=pix&&pix.w===w&&pix.h===h?pix.id.fill(-1):new Int32Array(w*h).fill(-1),co=dc,t=ms.tri,ox=X0*d-x0-.5,oy=Y0*d-.5;const tri=e=>{const p=[0,1,2].map(i=>[co[2*t[3*e+i]]*k+ox,co[2*t[3*e+i]+1]*k+oy]).sort((a,b)=>a[1]-b[1]),[a,b,c]=p;if(c[1]<0||a[1]>h)return;
      const at=(p,q,y)=>q[1]-p[1]<1e-9?q[0]:p[0]+(q[0]-p[0])*cl((y-p[1])/(q[1]-p[1]),0,1);for(let y=Math.max(0,Math.ceil(a[1]));y<=Math.min(h-1,Math.floor(c[1]));y++){let l=at(a,c,y),r=y<b[1]?at(a,b,y):at(b,c,y);if(l>r)[l,r]=[r,l];for(let q=Math.max(0,Math.ceil(l-1e-6));q<=Math.min(w-1,Math.floor(r+1e-6));q++)id[y*w+q]=e}};for(let e=0;e<ms.nt;e++)if(ms.hole[e]>=0)tri(e);for(let e=0;e<ms.nt;e++)if(ms.hole[e]<0)tri(e);
    if(off.width!==w)off.width=w;if(off.height!==h)off.height=h;return pix={ms,k,x0,Y0,w,h,id,ver,ox:off.getContext('2d'),im:pix&&pix.im.width===w&&pix.im.height===h?pix.im:new ImageData(w,h)}}
  const rgbOf=new Map(),rgb=c=>{let v=rgbOf.get(c);if(!v){v=c[0]==='#'?[1,3,5].map(i=>parseInt(c.substr(i,2),16)):c.match(/[\d.]+/g).slice(0,3).map(Number);rgbOf.set(c,v)}return v};
  function paint(now){let live=false;const s=S,k=s.ppm;x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,W,H);const X0=s.cx-s.T*k/2,Y0=s.cy-cam*k,B=F&&F.ms===ms?F.snap:base;
    const world=(c,yy)=>c.setTransform(d*k,0,0,d*k,d*X0,d*yy),px=1/k;
    if(!s.gone){
      // 穴は弾の動きに合わせて数段で開く
      const alive=new Uint8Array(ms.nt);let dead=0;for(let e=0;e<ms.nt;e++){const h=ms.hole[e];if(h<0){alive[e]=1;continue}const hb=Math.floor((now-(born.get(ms.holes[h])??-1e9))/45)*45;if(hb<ms.cx[e]/s.T*CUT*1000){alive[e]=1;live=true}else dead++}
      const D=B?B.U:null,dc=D?ms.co.map((a,i)=>a+D[i]):ms.co,P=pixels(X0,Y0,dc,D),tm=s.mode==='temp',col=new Float32Array(4*ms.nt);// 要素の色(rgb と、下地に重ねる濃さ)
      const put=(e,c,a)=>{const i=4*e,b=col[i+3],o=a+b*(1-a);if(o<=0)return;for(let q=0;q<3;q++)col[i+q]=(c[q]*a+col[i+q]*b*(1-a))/o;col[i+3]=o};
      // 応力波:押し(橙)と引き(水色)。ミーゼスは降伏強度 1 GPa との比
      if(F&&F.ms===ms&&(s.mode==='wave'||s.mode==='mises')){const mi=s.mode==='mises',Q=mi?F.snap.vm:F.snap.sm,R=mi?1e9:F.ref,C=['#ff6a1a','#12b5ff','#8a5cff','#e0218a'].map(rgb);for(let e=0;e<ms.nt;e++)if(ms.hole[e]<0){const r=Math.min(1,Math.abs(Q[e])/R);if(r<.004)continue;put(e,mi?r>=1?C[3]:C[2]:Q[e]<0?C[0]:C[1],F.fade*Math.sqrt(r)*.92)}}
      if(s.cold&&s.mode!=='temp')for(let e=0;e<ms.nt;e++)if(ms.hole[e]<0)put(e,[190,226,255],.22);// 冷えて(呪われて)脆くなった板
      if(s.mode==='strain'&&B)for(let e=0;e<ms.nt;e++)if(ms.hole[e]<0&&B.ep[e]>.002)put(e,rgb(ramp(293*Math.exp(cl(Math.log(B.ep[e]/.002)/Math.log(250),0,1)*2.2))),.9);
      // 割れた要素(割れ目)と、飛んでいった塊のあと
      if(B)for(let e=0;e<ms.nt;e++)if(ms.hole[e]<0){if(B.gone[e])alive[e]=2;else if(B.fail[e])put(e,[34,28,36],.82)}
      // 温度:1Dの熱(温まった幅・深さ・温度)を、穴の壁からの距離で要素に配る
      const hot=[];ms.own.forEach((m,i)=>{if(!m.hot||ms.holes[i].kind==='spall'||ms.holes[i].kind==='crack')return;const q=host.hot(m.hot,now);if(q.T>(tm?330:750)){hot.push([i,q,m.hot.kind]);live=true}});
      if(hot.length){let dm=distOf.get(ms);if(!dm)distOf.set(ms,dm=[]);const te=new Float32Array(ms.nt).fill(293);
        for(const[i,q,kd]of hot){const h=ms.holes[i];let D=dm[i];if(!D){D=dm[i]=new Float32Array(ms.nt);for(let e=0;e<ms.nt;e++)D[e]=kd==='stop'?Math.max(0,Math.hypot(ms.cx[e]-h.tip[0],ms.cy[e]-h.tip[1])-h.a):M.dist(h,ms.cx[e],ms.cy[e])}
          const la=Math.max(kd==='surf'?q.dep:q.lat,.6*px);for(let e=0;e<ms.nt;e++){const u=D[e]/la;if(u<3){const T=293+(q.T-293)*Math.exp(-u*u);if(T>te[e])te[e]=T}}}
        for(let e=0;e<ms.nt;e++)if(te[e]>(tm?310:750)){const T=293*Math.exp(Math.round(Math.log(te[e]/293)*24)/24);put(e,rgb(tm?ramp(T):host.color(T)),tm?1:cl((T-700)/500,.15,1))}}
      const{id,im,w,h}=P,D8=im.data,g0=tm?[rgb(ramp(293)),rgb(ramp(293)),rgb(ramp(293))]:['#dfe4ec','#9aa4b2','#667080'].map(rgb),base=new Float32Array(3*w);for(let i=0;i<w;i++){const u=cl((P.x0+i-X0*d)/(s.T*k*d),0,1),a=u<.4?u/.4:(u-.4)/.6,p=u<.4?g0[0]:g0[1],q=u<.4?g0[1]:g0[2];for(let c=0;c<3;c++)base[3*i+c]=p[c]+(q[c]-p[c])*a}
      for(let i=0,y=0;y<h;y++)for(let q=0;q<w;q++,i++){const e=id[i],j=4*i;if(e<0){D8[j+3]=0;continue}if(alive[e]!==1){if(alive[e]===2){D8[j+3]=0;continue}// 穴:切り口の向こう側の壁(暗い)。割れ目は向こうが見える
          D8[j]=23;D8[j+1]=22;D8[j+2]=28;D8[j+3]=ms.holes[ms.hole[e]].kind==='crack'?0:255;continue}
        const a=col[4*e+3];D8[j]=base[3*q]+(col[4*e]-base[3*q])*a;D8[j+1]=base[3*q+1]+(col[4*e+1]-base[3*q+1])*a;D8[j+2]=base[3*q+2]+(col[4*e+2]-base[3*q+2])*a;D8[j+3]=255}
      // メッシュの線(にじませた1画素の線を直接書く)と、外形・穴・割れ目の縁(太線)
      const co=dc,t=ms.tri,nn=ms.nn,E=new Map(),kd=k*d,ox=X0*d-P.x0-.5,oy=Y0*d-.5,ya=cam-s.cy/k-.03,yb=cam+(H-s.cy)/k+.03;for(let e=0;e<ms.nt;e++)if(alive[e]===1&&ms.cy[e]>ya&&ms.cy[e]<yb)for(let i=0;i<3;i++){const a=t[3*e+i],b=t[3*e+(i+1)%3],q=a<b?a*nn+b:b*nn+a;E.set(q,E.has(q)?-1:a*nn+b)}
      if(s.lines){const al=.6*cl(.01*kd/8/d,.4,1)*(d>1?1.3:1),dot=(X,Y,a)=>{if(X<0||Y<0||X>=w||Y>=h)return;const j=4*(Y*w+X);if(!D8[j+3])return;D8[j]+=(15-D8[j])*a;D8[j+1]+=(20-D8[j+1])*a;D8[j+2]+=(32-D8[j+2])*a};
        for(const[q,o]of E){if(o>=0)continue;const a=Math.floor(q/nn),b=q%nn;let xa=co[2*a]*kd+ox,yy=co[2*a+1]*kd+oy,xb=co[2*b]*kd+ox,y2=co[2*b+1]*kd+oy;const st=Math.abs(y2-yy)>Math.abs(xb-xa);if(st){[xa,yy]=[yy,xa];[xb,y2]=[y2,xb]}if(xa>xb){[xa,xb]=[xb,xa];[yy,y2]=[y2,yy]}if(xb-xa<1.3)continue;const g=(y2-yy)/(xb-xa);for(let q=Math.max(0,Math.ceil(xa)),n=Math.min(st?h-1:w-1,Math.floor(xb));q<=n;q++){const u=yy+g*(q-xa),f=Math.floor(u),r=u-f;if(st){dot(f,q,al*(1-r));dot(f+1,q,al*r)}else{dot(q,f,al*(1-r));dot(q,f+1,al*r)}}}}
      P.ox.putImageData(im,0,0);x.setTransform(1,0,0,1,0,0);x.drawImage(off,P.x0,0);
      world(x,Y0);x.beginPath();for(const o of E.values())if(o>=0){const a=Math.floor(o/nn),b=o%nn;x.moveTo(co[2*a],co[2*a+1]);x.lineTo(co[2*b],co[2*b+1])}x.strokeStyle='#1c212b';x.lineWidth=1.5*px;x.stroke()}
    world(x,Y0);
    // 粒子
    for(const p of parts){if(p.t0>0)continue;const f=1-p.age/p.life;x.globalAlpha=p.kind===2?f*.5:Math.min(1,f*2);const hotc=p.T>750?host.color(p.T):'#c3cad6';x.fillStyle=p.kind===2?'#ffd9a0':hotc;x.beginPath();
      if(p.kind===3){const c=Math.cos(p.rot),n=Math.sin(p.rot);x.fillStyle='#8d97a6';x.strokeStyle='#1c212b';x.lineWidth=.6*px;for(let i=0;i<p.p.length;i+=6){for(let q=0;q<6;q+=2){const a=p.p[i+q],b=p.p[i+q+1];x[q?'lineTo':'moveTo'](p.x+a*c-b*n,p.y+a*n+b*c)}x.closePath()}x.stroke()}else if(p.kind===0){const c=Math.cos(p.rot),n=Math.sin(p.rot),z=Math.max(1,1.3*px/Math.max(p.r,1e-9));for(let i=0;i<3;i++){const a=p.p[2*i]*z,b=p.p[2*i+1]*z;x[i?'lineTo':'moveTo'](p.x+a*c-b*n,p.y+a*n+b*c)}x.closePath()}else x.arc(p.x,p.y,Math.max(p.r*(p.kind===2?2.2:.9),1.3*px),0,6.283);x.fill()}
    x.globalAlpha=1;x.setTransform(d,0,0,d,0,0);
    if(s.traj&&!s.gone){const g=s.traj;x.strokeStyle='#ff3d7f';x.lineWidth=3;x.lineCap='round';x.beginPath();x.moveTo(g.gx,g.gy);x.lineTo(g.gx+g.dx*g.len,g.gy+g.dy*g.len);x.stroke()}
    // 弾の先端がいまどこを押しているか(波の時計で)
    if(F&&F.ms===ms&&(s.mode==='wave'||s.mode==='mises')){const l=ev.loads[0],q=Math.min(1,F.q.t/l.tp);if(l.t==='pen'&&q<1){const xx=l.pass?s.T*q:l.dep*(1-(1-q)*(1-q));x.fillStyle='#fff';x.beginPath();x.arc(X0+xx*k,Y0+(ev.y+Math.tan(ev.ang)*xx)*k,Math.max(3,Math.min(l.a*k*.5,9)),0,6.283);x.fill()}}
    // 狙う点・縮尺・温度の目盛り
    x.font='13px system-ui,sans-serif';x.fillStyle='#fff';x.strokeStyle='#fff';x.lineWidth=1.5;
    if(!s.gone){x.beginPath();x.moveTo(X0-14,s.cy);x.lineTo(X0-4,s.cy);x.stroke();x.beginPath();x.arc(X0,s.cy,4,0,6.283);x.stroke()}
    const u=[.005,.01,.02,.05,.1,.2,.5].find(v=>v*k>=46)||.5,bx=14,by=H-16;x.beginPath();x.moveTo(bx,by-4);x.lineTo(bx,by);x.lineTo(bx+u*k,by);x.lineTo(bx+u*k,by-4);x.stroke();x.shadowColor='#000';x.shadowBlur=3;x.fillText(u<.01?'5 mm':u*100+' cm',bx+u*k+8,by+1);x.fillText(s.label+(s.cold?'(脆い)':'')+(s.lines&&!s.gone?` ⋅ ${info.nt.toLocaleString()}要素`:''),14,24);x.shadowBlur=0;
    if(F&&(s.mode==='wave'||s.mode==='mises')){const us=F.q.t*1e6,R=F.ref,fp=v=>v>=1e9?(v/1e9).toFixed(1)+' GPa':(v/1e6).toFixed(v<1e7?1:0)+' MPa',it=s.mode==='mises'?[['#8a5cff','降伏(1 GPa)未満'],['#e0218a','降伏を超える']]:[['#ff6a1a','押す'],['#12b5ff','引っ張る']];x.font='12px system-ui,sans-serif';x.shadowColor='#000';x.shadowBlur=3;x.fillText(`応力波 ${us.toFixed(us<10?1:0)} µs`,14,46);
      it.forEach(([c,l],i)=>{x.fillStyle=c;x.fillRect(14,57+i*18,12,12);x.fillStyle='#fff';x.fillText(l,32,68+i*18)});x.fillText(s.mode==='mises'?'最大 '+fp(F.snap.peak):'濃い色 '+fp(R)+' 以上',14,106);x.shadowBlur=0}
    if(s.mode==='strain'){const y=40,w=120,g=x.createLinearGradient(14,0,14+w,0);for(let i=0;i<=20;i++)g.addColorStop(i/20,ramp(293*Math.exp(i/20*2.2)));x.fillStyle=g;x.fillRect(14,y,w,8);x.fillStyle='#fff';x.font='12px system-ui,sans-serif';x.fillText('0.2%',14,y+22);x.textAlign='right';x.fillText('50%',14+w,y+22);x.textAlign='left'}
    if(s.mode==='temp'){const y=40,w=120,g=x.createLinearGradient(14,0,14+w,0),a=Math.log(293),b=Math.log(3100);for(let i=0;i<=20;i++)g.addColorStop(i/20,ramp(Math.exp(a+(b-a)*i/20)));x.fillStyle=g;x.fillRect(14,y,w,8);x.fillStyle='#fff';x.font='12px system-ui,sans-serif';x.fillText('293 K',14,y+22);x.textAlign='right';x.fillText('3,100 K',14+w,y+22);x.textAlign='left'}
    return live}
  return{sync,kick,replay,get wave(){return F},get shape(){return F?F.snap:base},get info(){return info},get mesh(){return ms},get parts(){return parts}}};
})(globalThis.M2=globalThis.M2||{});
