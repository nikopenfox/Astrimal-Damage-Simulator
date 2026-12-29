// 断面を Canvas に描く。画面とのつなぎは host が持つ
// host:{canvas, color(T)→熱放射の色, hot(h,now)→{T,lat,dep}, noAnim()}
(function(M){'use strict';
const cl=(x,a,b)=>Math.min(b,Math.max(a,x)),CUT=.17;
const RAMP=[[293,[40,60,120]],[450,[40,140,170]],[700,[90,190,110]],[1100,[240,210,70]],[1800,[240,110,40]],[3100,[255,240,225]]];
const ramp=T=>{let i=0;while(i<RAMP.length-2&&T>RAMP[i+1][0])i++;const[a,p]=RAMP[i],[b,q]=RAMP[i+1],f=cl((T-a)/(b-a),0,1);return`rgb(${p.map((v,j)=>Math.round(v+(q[j]-v)*f)).join(',')})`};
M.create=function(host){const cv=host.canvas,x=cv.getContext('2d');let F=null,ev=null,base=null,pre=null,W=0,H=0,d=1,raf=0,last=0,S=null,ms=null,sig='',parts=[],info={},pl=null,inset=null;const srcs=new Map();
  const born=new WeakMap(),shapesOf=new WeakMap(),distOf=new WeakMap();
  const shp=m=>{let s=shapesOf.get(m);if(!s){shapesOf.set(m,s=M.shapes(m));for(const h of s)h.id=++nid}return s};let nid=0,tM=0,late=0,wid=null,wt=0;M.shapesOf=shp;
  // s:{on,W,H,k(1 m の画素),ox,oy(世界の原点の画素),car,sec,act:{pl,y,ang}(分割して解く板と狙い),hit:{gx,gy,dx,dy},D,marks:[{d2,hot}],clean,gone,lines,mode,traj,label,whole}
  const mine=m=>m.d2.pid===pl.k;
  function sync(s){S=s;if(!s.on){cv.style.display='none';cancelAnimationFrame(raf);raf=0;parts=[];settle();return}
    if(s.clean){F=null;ev=base=pre=null;srcs.clear();parts=[]}else if(s.gone)F=null;
    cv.style.display='';const nd=Math.min(2,devicePixelRatio||1);if(W!==s.W||H!==s.H||d!==nd){W=s.W;H=s.H;d=nd;cv.width=Math.round(W*d);cv.height=Math.round(H*d)}
    if(!s.wr)wid=null;else if(s.wr.id!==wid){wid=s.wr.id;wt=performance.now()-(host.noAnim()?1e7:0);if(s.wr.st>1)parts=[]}
    s.ppm=s.k;if(s.act.pl!==pl){if(pl)settle();if(pl)parts=[];pl=s.act.pl;base=null}s.T=pl.t;s.aim=s.act.y;s.ang=s.act.ang;const now=performance.now(),hs=[],own=[];
    for(const m of s.marks)if(mine(m))for(const h of shp(m.d2)){hs.push(h);own.push(m)}
    const ah=cl((s.D||.02)/3,.0025,.012),sg=[pl.k,s.aim.toFixed(4),s.ang.toFixed(3),ah.toFixed(4),hs.length,hs.map(h=>h.id).join()].join("|");
    // 連射のあいだは、分割のし直しは間をあける(0.45 秒に1回まで)
    clearTimeout(late);if(sg!==sig&&ms&&ms.pl===pl&&hs.length>ms.holes.length&&ms.holes.length&&now-tM<(s.busy?450:250)&&!host.noAnim()&&!s.gone){late=setTimeout(()=>S===s&&sync(s),(s.busy?460:260)-(now-tM));kick();return}
    if(sg!==sig||s.ev&&s.ev!==ev)settle();
    if(sg!==sig){sig=sg;tM=now;const t0=performance.now();ms=M.mesh({k0:ms&&ms.pl===pl&&hs.length>8&&hs.length>=ms.holes.length?Math.max(1,ms.k*.9):1,T:s.T,Hp:pl.L,holes:hs,aim:{y:s.aim,tan:Math.tan(cl(s.ang,-1.4,1.4)),h:ah}});ms.own=own;ms.pl=pl;{const q=srcs.get(pl.k);base=q?M.carry(q,ms):null}if(pre&&ev&&ev.pid===pl.k&&!(s.ev&&s.ev!==ev))pre=preSrc?M.carry(preSrc,ms):null;info={ms:performance.now()-t0,nt:ms.nt,nn:ms.nn}}
    // 新しい攻撃の応力波:分割した板で解き始める
    if(s.gone||host.noAnim()){F=null;if(s.ev)ev=s.ev}else if(s.ev&&s.ev!==ev){ev=s.ev;pre=base;preSrc=srcs.get(pl.k)||null;start(ev.loads.length>0)}
    hs.forEach((h,i)=>{const m=own[i];if(born.has(h))return;const an=!host.noAnim();const wt=m.d2.wait||0;born.set(h,an&&m.d2.fresh?now+wt*1000:-1e9);if(an&&m.d2.fresh&&!s.gone)parts.push(...M.spawn(ms,i,{ang:m.d2.ang||0,kin:m.d2.kin,T0:m.hot?m.hot.T0:m.d2.T0||293,frac:h.V3>0?m.d2.V/h.V3:1,view:s.H/s.ppm,delay:xx=>wt+xx/s.T*CUT}))});
    for(const m of s.marks)if(mine(m)||!s.busy)m.d2.fresh=0;
    if(parts.length>1500)parts.splice(0,parts.length-1500);kick()}
  // 波の時計:波が裏ではね返るまでの最初の 45 µs をゆっくり(2.6 秒)、残りを 1.8 秒で見せる。穴が開く絵は弾の動きに合わせて先に終わる
  // 計算を途中で終えるとき(次の弾・狙いの変更):荷重が終わる所まで、40 ms(連射中は 20 ms)を限度に進めてから形を残す
  let preSrc=null;
  function commit(){const q=F.q.snap();const src={ms:F.ms,U:q.U,ep:q.ep.slice(),fail:q.fail.slice(),gone:q.gone.slice()};srcs.set(F.ms.pl.k,src);if(ms===F.ms)base=src;else if(ms.pl===F.ms.pl)base=M.carry(src,ms)}
  function settle(){if(!F)return;if(F.ms.pl!==pl)parts=[];const te=Math.min(F.win,Math.max(...ev.loads.map(l=>l.tp))+5e-6),t1=performance.now();let i=0;while(F.q.t<te&&(++i%8||performance.now()-t1<(S&&S.busy?20:40)))F.q.step();F.snap=F.q.snap();fly();commit();F=null}
  // 板から離れた塊を飛ばす
  function fly(){const L=F.snap.chunks;for(;F.nc<L.length;F.nc++){const c=L[F.nc],U=F.snap.U,co=F.ms.co,t=F.ms.tri;let x0=0,y0=0;const P=[];for(const e of c.els)for(let i=0;i<3;i++){const k=t[3*e+i],a=co[2*k]+U[2*k],b=co[2*k+1]+U[2*k+1];P.push(a,b);x0+=a;y0+=b}x0/=P.length/2;y0/=P.length/2;for(let i=0;i<P.length;i+=2){P[i]-=x0;P[i+1]-=y0}
      const sp=Math.hypot(c.v[0],c.v[1]),k=S.H/S.ppm*(.25+.25*Math.log10(1+sp/5))/Math.max(sp,1e-6),out=x0>S.T*.5?1:-1;parts.push({x:x0,y:y0,vx:Math.max(Math.abs(c.v[0])*k,.08*S.H/S.ppm)*out,vy:c.v[1]*k,p:P,r:Math.sqrt(c.A/Math.PI),kind:3,T:293,rot:0,w:(Math.random()-.5)*4,t0:0,life:2.2,age:0})}}
  function start(go,wt=1){F=null;if(!go||!ms||!ev||!ev.loads.length||ev.pid!==ms.pl.k||!ms.hole.some(q=>q<0))return;const q=M.fem(ms,{y:ev.y,ang:ev.ang,pass:ev.pass,loads:ev.loads,own:i=>ms.own[i]&&ms.own[i].d2.ev===ev.id&&ms.holes[i].kind!=='spall'&&ms.holes[i].kind!=='crack'},ev.cold?M.COLD:M.STEEL,pre),win=M.waveWin(ev),te=4.5e-5;
    F={q,ms,win,te,r1:te/2.6,r2:(win-te)/1.8,clock:0,fade:1,nc:0,wait:wt?ev.wait||0:0};let p=0;for(const l of ev.loads)p=Math.max(p,l.p);F.ref=cl(p*.2,2e6,1e9);F.snap=q.snap()}
  function advance(dt){if(F.wait>0){F.wait-=dt;return true}if(F.clock>=F.win){F.fade-=dt/.7;if(F.fade<=0){commit();F=null;return false}return true}
    const t1=performance.now();F.clock=Math.min(F.win,F.clock+dt*(F.clock<F.te?F.r1:F.r2));let i=0;while(F.q.t<F.clock){F.q.step();if(++i%4===0&&performance.now()-t1>14){F.clock=Math.min(F.clock,F.q.t);break}}F.snap=F.q.snap();fly();return true}
  function replay(){if(S&&S.on&&!S.gone&&!host.noAnim()&&ev){F=null;start(true,0);kick()}}
  function kick(){if(!raf){last=performance.now();raf=requestAnimationFrame(frame)}}
  function frame(now){raf=0;if(!S||!S.on)return;const dt=Math.min(.05,(now-last)/1000);last=now;let live=false;
    const fr=pl.at(S.aim);M.stepParticles(parts,dt,S.H/S.ppm,fr.ey,fr.ex);if(parts.length)live=true;if(F&&advance(dt))live=true;if(paint(now))live=true;if(live)raf=requestAnimationFrame(frame)}
  // 面は画素ごとに塗る:画素→要素の表 pix を視点ごとに作り、要素の色を引く(三角形を毎回パスで塗るより20倍ほど速い)。線は別の層に描いて使い回す
  let pix=null;const off=document.createElement('canvas');
  // sc:節点の画面の位置(画素)。板は傾いたり丸まったりするので、画面に写した三角形で表を作る
  let scr=null;
  function screen(dc,ver){const k=S.k*d,ox=S.ox*d-.5,oy=S.oy*d-.5;if(scr&&scr.ms===ms&&scr.ver===ver&&scr.k===k&&scr.ox===ox&&scr.oy===oy)return scr;const sc=new Float64Array(2*ms.nn);let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let i=0;i<ms.nn;i++){const q=pl.map(dc[2*i],dc[2*i+1]),X=ox+q[0]*k,Y=oy+q[1]*k;sc[2*i]=X;sc[2*i+1]=Y;if(X<x0)x0=X;if(X>x1)x1=X;if(Y<y0)y0=Y;if(Y>y1)y1=Y}
    return scr={ms,ver,k,ox,oy,sc,x0:Math.max(0,Math.floor(x0)-1),y0:Math.max(0,Math.floor(y0)-1),x1:Math.min(cv.width,Math.ceil(x1)+2),y1:Math.min(cv.height,Math.ceil(y1)+2)}}
  function pixels(q){const w=Math.max(1,q.x1-q.x0),h=Math.max(1,q.y1-q.y0);if(pix&&pix.q===q)return pix;
    const id=pix&&pix.w===w&&pix.h===h?pix.id.fill(-1):new Int32Array(w*h).fill(-1),sc=q.sc,t=ms.tri,at=(p,q,y)=>q[1]-p[1]<1e-9?q[0]:p[0]+(q[0]-p[0])*cl((y-p[1])/(q[1]-p[1]),0,1);const tri=e=>{const p=[0,1,2].map(i=>[sc[2*t[3*e+i]]-q.x0,sc[2*t[3*e+i]+1]-q.y0]).sort((a,b)=>a[1]-b[1]),[a,b,c]=p;if(c[1]<0||a[1]>h)return;
      for(let y=Math.max(0,Math.ceil(a[1]));y<=Math.min(h-1,Math.floor(c[1]));y++){let l=at(a,c,y),r=y<b[1]?at(a,b,y):at(b,c,y);if(l>r)[l,r]=[r,l];for(let u=Math.max(0,Math.ceil(l-1e-6));u<=Math.min(w-1,Math.floor(r+1e-6));u++)id[y*w+u]=e}};for(let e=0;e<ms.nt;e++)if(ms.hole[e]>=0)tri(e);for(let e=0;e<ms.nt;e++)if(ms.hole[e]<0)tri(e);
    if(off.width!==w)off.width=w;if(off.height!==h)off.height=h;return pix={q,x0:q.x0,y0:q.y0,w,h,id,ox:off.getContext('2d'),im:pix&&pix.im.width===w&&pix.im.height===h?pix.im:new ImageData(w,h)}}
  const rgbOf=new Map(),rgb=c=>{let v=rgbOf.get(c);if(!v){v=c[0]==='#'?[1,3,5].map(i=>parseInt(c.substr(i,2),16)):c.match(/[\d.]+/g).slice(0,3).map(Number);rgbOf.set(c,v)}return v};
  function paint(now){let live=false;const s=S,k=s.ppm;x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,W,H);const B=F&&F.ms===ms?F.snap:base;
    const px=1/k,worldT=()=>x.setTransform(d*k,0,0,d*k,d*s.ox,d*s.oy),holes=p=>{const L=[];for(const m of s.marks)if(m.d2.pid===p.k)for(const h of shp(m.d2))if((born.get(h)??-1e9)<=now||m.d2.pid!==pl.k&&!m.d2.fresh)L.push(h);return L};
    worldT();
    // 車両が吹き飛ぶ:板・足まわり・機関を、部品ごとに飛ばす
    const w=s.wr,wtm=w?Math.max(0,(now-wt)/1000):0,lost=w&&w.st>1,D3=w&&{mid:(s.sec.box[0]+s.sec.box[1])/2,half:(s.sec.box[1]-s.sec.box[0])/2};
    if(lost){if(wtm<M.WR_T){live=true;M.drawTank(x,s.car,s.sec.full||s.sec,{px,holes,cold:s.cold,steel:M.wreckTint(w,wtm),move:(c,k,a,b)=>M.wreckMove(c,w,k,a,b,wtm)})}M.wreckBlast(x,w,wtm,D3)}
    else M.drawTank(x,s.car,s.sec,{px,act:pl,holes,cold:s.cold});
    if(!s.gone&&!lost){
      // 穴は弾の動きに合わせて数段で開く
      const alive=new Uint8Array(ms.nt);let dead=0;for(let e=0;e<ms.nt;e++){const h=ms.hole[e];if(h<0){alive[e]=1;continue}const hb=Math.floor((now-(born.get(ms.holes[h])??-1e9))/45)*45;if(hb<ms.cx[e]/s.T*CUT*1000){alive[e]=1;live=true}else dead++}
      const D=B?B.U:null,dc=D?ms.co.map((a,i)=>a+D[i]):ms.co,Q=screen(dc,D||ms),P=pixels(Q),tm=s.mode==='temp',col=new Float32Array(4*ms.nt);// 要素の色(rgb と、下地に重ねる濃さ)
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
      const{id,im,w,h}=P,D8=im.data,g0=tm?[rgb(ramp(293)),rgb(ramp(293)),rgb(ramp(293))]:['#dfe4ec','#9aa4b2','#667080'].map(rgb),base=new Float32Array(3*ms.nt);for(let i=0;i<ms.nt;i++){const u=cl(ms.cx[i]/s.T,0,1),a=u<.4?u/.4:(u-.4)/.6,p=u<.4?g0[0]:g0[1],q=u<.4?g0[1]:g0[2];for(let c=0;c<3;c++)base[3*i+c]=p[c]+(q[c]-p[c])*a}
      for(let i=0,y=0;y<h;y++)for(let u=0;u<w;u++,i++){const e=id[i],j=4*i,q=e;if(e<0){D8[j+3]=0;continue}if(alive[e]!==1){if(alive[e]===2){D8[j+3]=0;continue}// 穴:切り口の向こう側の壁(暗い)。割れ目は向こうが見える
          D8[j]=23;D8[j+1]=22;D8[j+2]=28;D8[j+3]=ms.holes[ms.hole[e]].kind==='crack'?0:255;continue}
        const a=col[4*e+3];D8[j]=base[3*q]+(col[4*e]-base[3*q])*a;D8[j+1]=base[3*q+1]+(col[4*e+1]-base[3*q+1])*a;D8[j+2]=base[3*q+2]+(col[4*e+2]-base[3*q+2])*a;D8[j+3]=255}
      // メッシュの線(にじませた1画素の線を直接書く)と、外形・穴・割れ目の縁(太線)
      const t=ms.tri,nn=ms.nn,E=new Map(),kd=k*d,sc=Q.sc,vis=e=>{for(let i=0;i<3;i++){const n=2*t[3*e+i],X=sc[n],Y=sc[n+1];if(X>-40&&X<cv.width+40&&Y>-40&&Y<cv.height+40)return true}return false};for(let e=0;e<ms.nt;e++)if(alive[e]===1&&vis(e))for(let i=0;i<3;i++){const a=t[3*e+i],b=t[3*e+(i+1)%3],q=a<b?a*nn+b:b*nn+a;E.set(q,E.has(q)?-1:a*nn+b)}
      if(s.lines){const al=.6*cl(.01*kd/8/d,.4,1)*(d>1?1.3:1),dot=(X,Y,a)=>{if(X<0||Y<0||X>=w||Y>=h)return;const j=4*(Y*w+X);if(!D8[j+3])return;D8[j]+=(15-D8[j])*a;D8[j+1]+=(20-D8[j+1])*a;D8[j+2]+=(32-D8[j+2])*a};
        for(const[q,o]of E){if(o>=0)continue;const a=Math.floor(q/nn),b=q%nn;let xa=sc[2*a]-P.x0,yy=sc[2*a+1]-P.y0,xb=sc[2*b]-P.x0,y2=sc[2*b+1]-P.y0;const st=Math.abs(y2-yy)>Math.abs(xb-xa);if(st){[xa,yy]=[yy,xa];[xb,y2]=[y2,xb]}if(xa>xb){[xa,xb]=[xb,xa];[yy,y2]=[y2,yy]}if(xb-xa<1.3)continue;const g=(y2-yy)/(xb-xa);for(let q=Math.max(0,Math.ceil(xa)),n=Math.min(st?h-1:w-1,Math.floor(xb));q<=n;q++){const u=yy+g*(q-xa),f=Math.floor(u),r=u-f;if(st){dot(f,q,al*(1-r));dot(f+1,q,al*r)}else{dot(q,f,al*(1-r));dot(q,f+1,al*r)}}}}
      P.ox.putImageData(im,0,0);x.save();worldT();M.clipCut(x,pl);x.setTransform(1,0,0,1,0,0);x.drawImage(off,P.x0,P.y0);x.translate(.5,.5);x.beginPath();for(const o of E.values())if(o>=0){const a=Math.floor(o/nn),b=o%nn;x.moveTo(sc[2*a],sc[2*a+1]);x.lineTo(sc[2*b],sc[2*b+1])}x.strokeStyle='#1c212b';x.lineWidth=1.5*d;x.stroke();x.restore()}
    // 粒子(板の座標。狙う点での板の向きに合わせる)
    {const o=pl.at(s.aim),q=d*k;x.setTransform(q*o.ex,q*o.ey,-q*o.ey,q*o.ex,d*s.ox+q*(o.ox+o.ey*s.aim),d*s.oy+q*(o.oy-o.ex*s.aim))}
    for(const p of parts){if(p.t0>0)continue;const f=1-p.age/p.life;x.globalAlpha=p.kind===2?f*.5:Math.min(1,f*2);const hotc=p.T>750?host.color(p.T):'#c3cad6';x.fillStyle=p.kind===2?'#ffd9a0':hotc;x.beginPath();
      if(p.kind===3){const c=Math.cos(p.rot),n=Math.sin(p.rot);x.fillStyle='#8d97a6';x.strokeStyle='#1c212b';x.lineWidth=.6*px;for(let i=0;i<p.p.length;i+=6){for(let q=0;q<6;q+=2){const a=p.p[i+q],b=p.p[i+q+1];x[q?'lineTo':'moveTo'](p.x+a*c-b*n,p.y+a*n+b*c)}x.closePath()}x.stroke()}else if(p.kind===0){const c=Math.cos(p.rot),n=Math.sin(p.rot),z=Math.max(1,1.3*px/Math.max(p.r,1e-9));for(let i=0;i<3;i++){const a=p.p[2*i]*z,b=p.p[2*i+1]*z;x[i?'lineTo':'moveTo'](p.x+a*c-b*n,p.y+a*n+b*c)}x.closePath()}else x.arc(p.x,p.y,Math.max(p.r*(p.kind===2?2.2:.9),1.3*px),0,6.283);x.fill()}
    x.globalAlpha=1;x.setTransform(d,0,0,d,0,0);
    if(s.traj&&!s.gone){const g=s.traj;x.strokeStyle='#ff3d7f';x.lineWidth=3;x.lineCap='round';x.beginPath();x.moveTo(g.gx,g.gy);x.lineTo(g.gx+g.dx*g.len,g.gy+g.dy*g.len);x.stroke()}
    // 弾の先端がいまどこを押しているか(波の時計で)
    if(F&&F.ms===ms&&(s.mode==='wave'||s.mode==='mises')){const l=ev.loads[0],q=Math.min(1,F.q.t/l.tp);if(l.t==='pen'&&q<1){const xx=l.pass?s.T*q:l.dep*(1-(1-q)*(1-q));const u=pl.map(xx,ev.y+Math.tan(ev.ang)*xx);x.fillStyle='#fff';x.beginPath();x.arc(s.ox+u[0]*k,s.oy+u[1]*k,Math.max(3,Math.min(l.a*k*.5,9)),0,6.283);x.fill()}}
    // 狙う点・縮尺・温度の目盛り
    x.font='13px system-ui,sans-serif';x.fillStyle='#fff';x.strokeStyle='#fff';x.lineWidth=1.5;
    if(w&&w.st===1){worldT();if(wtm<2.6){live=true;x.save();x.globalAlpha=cl((2.6-wtm)/.5,0,1);M.wreckMove(x,w,'tur',w.X,w.Y,wtm);M.drawTank(x,s.car,s.sec.full||s.sec,{px,holes,only:M.TUR});x.restore()}M.wreckBlast(x,{...w,dx:0},wtm,D3);x.setTransform(d,0,0,d,0,0);x.fillStyle='#fff';x.strokeStyle='#fff';x.lineWidth=1.5}
    if(lost){if(wtm>1.2){x.textAlign='center';x.fillText('車両は失われた(リセットで元に戻る)',W/2,H*.4);x.textAlign='left'}}else{const h=s.hit;x.beginPath();x.moveTo(h.gx-h.dx*22,h.gy-h.dy*22);x.lineTo(h.gx-h.dx*4,h.gy-h.dy*4);x.stroke();x.beginPath();x.arc(h.gx,h.gy,4,0,6.283);x.stroke()
      if(s.trap){const a=s.trap;x.setLineDash([6,5]);x.strokeStyle='#ffd24a';x.beginPath();x.moveTo(h.gx,h.gy);x.lineTo(a[0],a[1]);x.stroke();x.setLineDash([]);x.beginPath();x.arc(a[0],a[1],4,0,6.283);x.stroke();x.strokeStyle='#fff'}
      if(s.gone){x.textAlign='center';x.fillText('この板は失われた(リセットで元に戻る)',cl(h.gx,130,W-130),h.gy-14);x.textAlign='left'}}
    const u=[.005,.01,.02,.05,.1,.2,.5,1,2].find(v=>v*k>=46)||2,bx=14,by=H-16;x.beginPath();x.moveTo(bx,by-4);x.lineTo(bx,by);x.lineTo(bx+u*k,by);x.lineTo(bx+u*k,by-4);x.stroke();x.shadowColor='#000';x.shadowBlur=3;x.fillText(u<.01?'5 mm':u>=1?u+' m':u*100+' cm',bx+u*k+8,by+1);x.fillText(s.label+(s.cold?'(脆い)':'')+(s.lines&&!s.gone?` ⋅ ${info.nt.toLocaleString()}要素`:''),14,24);x.shadowBlur=0;
    if(F&&(s.mode==='wave'||s.mode==='mises')){const us=F.q.t*1e6,R=F.ref,fp=v=>v>=1e9?(v/1e9).toFixed(1)+' GPa':(v/1e6).toFixed(v<1e7?1:0)+' MPa',it=s.mode==='mises'?[['#8a5cff','降伏(1 GPa)未満'],['#e0218a','降伏を超える']]:[['#ff6a1a','押す'],['#12b5ff','引っ張る']];x.font='12px system-ui,sans-serif';x.shadowColor='#000';x.shadowBlur=3;x.fillText(`応力波 ${us.toFixed(us<10?1:0)} µs`,14,46);
      it.forEach(([c,l],i)=>{x.fillStyle=c;x.fillRect(14,57+i*18,12,12);x.fillStyle='#fff';x.fillText(l,32,68+i*18)});x.fillText(s.mode==='mises'?'最大 '+fp(F.snap.peak):'濃い色 '+fp(R)+' 以上',14,106);x.shadowBlur=0}
    if(s.mode==='strain'){const y=40,w=120,g=x.createLinearGradient(14,0,14+w,0);for(let i=0;i<=20;i++)g.addColorStop(i/20,ramp(293*Math.exp(i/20*2.2)));x.fillStyle=g;x.fillRect(14,y,w,8);x.fillStyle='#fff';x.font='12px system-ui,sans-serif';x.fillText('0.2%',14,y+22);x.textAlign='right';x.fillText('50%',14+w,y+22);x.textAlign='left'}
    if(s.mode==='temp'){const y=40,w=120,g=x.createLinearGradient(14,0,14+w,0),a=Math.log(293),b=Math.log(3100);for(let i=0;i<=20;i++)g.addColorStop(i/20,ramp(Math.exp(a+(b-a)*i/20)));x.fillStyle=g;x.fillRect(14,y,w,8);x.fillStyle='#fff';x.font='12px system-ui,sans-serif';x.fillText('293 K',14,y+22);x.textAlign='right';x.fillText('3,100 K',14+w,y+22);x.textAlign='left'}
    // 縮小図:戦車のどこを見ているか(全体を見ているときは出さない)
    inset=null;if(!s.whole&&!lost){const b=s.sec.box,ww=b[1]-b[0],hh=3.25,w=Math.min(190,W*.32,150*ww/hh*.75),q=w/ww,h=hh*q,X=W-w-10,Y=H-h-10;inset={X,Y,w,h,q,x0:b[0]};x.save();x.fillStyle='rgba(10,16,30,.72)';x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=1;x.beginPath();x.roundRect(X-4,Y-4,w+8,h+8,6);x.fill();x.stroke();x.beginPath();x.rect(X,Y,w,h);x.clip();
      x.setTransform(d*q,0,0,d*q,d*(X-b[0]*q),d*(Y+3.1*q));M.drawTank(x,s.car,s.sec,{px:.7/q,holes,cold:s.cold});const e=s.hit;x.strokeStyle='#ff3d7f';x.lineWidth=2/q;x.beginPath();x.moveTo(e.X-e.dx*3,e.Y-e.dy*3);x.lineTo(e.X,e.Y);if(s.trap)x.lineTo(s.trap[2],s.trap[3]);x.stroke();x.strokeStyle='#fff';x.lineWidth=1/q;x.strokeRect(-s.ox/k,-s.oy/k,W/k,H/k);x.restore()}
    return live}
  return{get inset(){return inset},sync,kick,replay,get wave(){return F},get shape(){return F?F.snap:base},get info(){return info},get mesh(){return ms},get parts(){return parts}}};
})(globalThis.M2=globalThis.M2||{});
