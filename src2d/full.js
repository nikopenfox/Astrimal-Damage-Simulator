// 車両の全体図(外から見た左側面。前が左)と、車両が吹き飛ぶ動き。単位 m、X = 右、Y = 下(地面が 0)
(function(M){'use strict';
const cl=(x,a,b)=>Math.min(b,Math.max(a,x)),hash=s=>{let h=7;for(const c of String(s))h=(h*31+c.charCodeAt(0))%233280;return i=>{h=(h*9301+49297)%233280;return h/233280}};
// w:{st 1 砲塔だけ/2 ばらばら/3 溶ける/4 蒸発, X,Y 爆発の中心, dx,dy 弾の向き, v 飛び散る速さ(m/s)}。破片の速さは見せるためのもの(実際の速さの対数に合わせる)
M.WR_T=3.6;
M.wreckMove=function(x,w,key,cx,cy,t){const r=hash(key),a=r(),b=r(),c=r(),tur=w.st===1,sp=tur?1:cl(1.5+2.4*Math.log10(1+w.v),3,11)*(.55+.7*a);let ex=cx-w.X+.35*w.dx,ey=cy-w.Y-.5;const L=Math.hypot(ex,ey)||1;ex/=L;ey/=L;
  const vx=tur?-1.2:ex*sp+w.dx*sp*.35,vy=tur?-6.4:ey*sp-2.4,G=9.8;let X=cx+vx*t,Y=cy+vy*t+.5*G*t*t,rot=tur?-Math.PI*Math.min(1,t/1.5):(c-.5)*7*t;const gr=tur?-.68:-.12;
  if(Y>gr&&t>0){const q=(-vy+Math.sqrt(Math.max(0,vy*vy+2*G*(gr-cy))))/G;if(q>=0){X=cx+vx*(q+(tur?0:.35*(1-Math.exp(-(t-q)*3))));Y=gr;if(!tur)rot=(c-.5)*7*q}}
  const f=w.st===4?1-t/.45:w.st===3?1-(t-.9)/1.3:tur?1:1-(t-2.4)/1.1;if(f<=0)return false;x.globalAlpha*=cl(f,0,1);x.translate(X,Y);x.rotate(rot);x.scale(w.st===3?1-.3*Math.min(1,t/2):1,w.st===3?1-.55*Math.min(1,t/2):1);x.translate(-cx,-cy);return true};
// 溶けた鋼・焼けた鋼の色
M.wreckTint=(w,t)=>w.st<3?null:w.st===4?'#fff6e0':t<.35?'#fff1c4':t<1?'#ffb450':'#e8641e';
// 火球の色:明るい→橙→赤→煙
const FR=[[255,244,200],[255,184,84],[214,88,32],[70,62,58],[52,48,46]],FB=[[236,246,255],[255,226,170],[232,132,60],[80,72,68],[56,52,50]],mix=(L,u)=>{const f=cl(u,0,1)*(L.length-1),i=Math.min(L.length-2,Math.floor(f));return L[i].map((v,k)=>Math.round(v+(L[i+1][k]-v)*(f-i))).join()};
// 火球・煙・地面の焼け跡
M.wreckBlast=function(x,w,t,D){const cx=w.X+.6*w.dx,cy=w.Y,r=hash('b'+w.st),big=w.st>=2;if(big){x.fillStyle='rgba(18,14,12,.72)';x.beginPath();x.ellipse(D.mid,.02,D.half*cl(t/.5,.2,1),.16,0,0,6.283);x.fill()}
  const T=big?1.5:1.1;if(t<T+1.4){for(let i=0;i<(big?26:12);i++){const a=r()*6.283,q=r(),z=r(),u=cl(t/(T*(.6+.4*z)),0,1),R=(big?2.6:1.1)*(w.st===4?1.7:1),e=1-(1-u)**3,X=cx+Math.cos(a)*R*q*e*1.4,Y=Math.min(-.1,cy+Math.sin(a)*R*q*e-(t*t*.35+t*.5)),s=(big?1.15:.6)*(.4+.8*z)*(.25+e),h=1-cl(t/(T*.75),0,1),A=.62*(1-cl((t-T*.5)/(T*.5+1.4),0,1));if(A<=0)continue;
      const c=mix(w.st===4?FB:FR,1-h),G=x.createRadialGradient(X,Y,0,X,Y,s);G.addColorStop(0,`rgba(${c},1)`);G.addColorStop(.55,`rgba(${c},.75)`);G.addColorStop(1,`rgba(${c},0)`);x.globalAlpha=Math.min(1,A*1.4);x.fillStyle=G;x.beginPath();x.arc(X,Y,s,0,6.283);x.fill()}x.globalAlpha=1}
  if(t<.22){x.globalAlpha=1-t/.22;x.fillStyle='#fff';x.beginPath();x.arc(cx,cy,(big?4:1.6)*(.4+t/.22),0,6.283);x.fill();x.globalAlpha=1}};
// 外観。部品ごとに {k, c:[中心], d:描く}
const poly=(x,P)=>{x.beginPath();P.forEach((q,i)=>x[i?'lineTo':'moveTo'](q[0],q[1]));x.closePath()};
const ART={
 plate:{col:'#8d8a72',dk:'#6b6957',lt:'#a5a287',hull:[[0,-1.12],[.85,-1.27],[.923,-1.73],[6.23,-1.73],[6.12,-.95],[.12,-.95]],line:[[.95,-1.62,6.2,-1.62]],fend:[.02,-1.2,6.2,.09],
  tur:[[1.62,-2.5],[2.3,-2.6],[3.95,-2.6],[3.95,-1.78],[1.62,-1.78]],bin:[3.97,-2.42,.5,.52],man:[1.38,-2.5,.28,.68],cup:[3.0,-2.9,.7,.32],gun:{x:-2.6,y:-2.13,r:.075,br:[-2.95,.13,.4],sl:[.75,.12]},vis:[[2.35,-2.32],[3.2,-2.32]],
  wh:[.95,1.45,1.95,2.45,2.95,3.45,3.95,4.45,4.95],R:.4,sp:[.12,-.72,.4],id:[5.72,-.56,.31],tk:[-.32,6.08],sk:0,ex:[6.02,-1.62]},
 panther:{col:'#a8975f',dk:'#7c6d42',lt:'#c0b079',hull:[[0,-1.06],[1.171,-1.88],[6.72,-1.88],[6.36,-1.05],[.02,-1.0]],line:[[.42,-1.32,6.45,-1.32]],fend:[.1,-1.32,6.35,.06],
  tur:[[1.86,-2.575],[3.72,-2.56],[4.02,-1.91],[1.72,-1.91]],bin:null,man:null,arc:[1.9,-2.24,.35],cup:[2.95,-2.86,.65,.3],gun:{x:-2.95,y:-2.24,r:.058,br:[-3.25,.105,.36],sl:[1.05,.1]},vis:[[2.75,-2.3]],
  wh:[1.15,1.68,2.21,2.74,3.27,3.8,4.33,4.86],R:.43,sp:[.3,-.82,.38],id:[5.85,-.62,.34],tk:[-.12,6.24],sk:1,ex:[6.55,-1.6]}};
function pieces(t){const a=ART[t],L=[],ink='#1d2018',st=(x,px)=>{x.strokeStyle=ink;x.lineWidth=1.2*px;x.stroke()},add=(k,cx,cy,d,g)=>L.push({k,c:[cx,cy],d,g});const g=a.gun,wheel=(x,px,c,y,r,sp)=>{x.fillStyle='#2a2c26';x.beginPath();x.arc(c,y,r,0,6.283);x.fill();st(x,px);x.fillStyle=a.dk;x.beginPath();x.arc(c,y,r*.8,0,6.283);x.fill();st(x,px*.7);x.fillStyle=ink;for(let i=0;i<8;i++){x.beginPath();x.arc(c+Math.cos(i*.785)*r*.55,y+Math.sin(i*.785)*r*.55,r*(sp?.1:.05),0,6.283);x.fill()}x.fillStyle=a.lt;x.beginPath();x.arc(c,y,r*.24,0,6.283);x.fill();st(x,px*.7)};
 const [t0,t1]=a.tk,top=-(a.R*2+.2);
 add('track',(t0+t1)/2,-.5,(x,px)=>{x.fillStyle='#1c1e1a';x.beginPath();x.roundRect(t0,Math.min(top,a.sp[1]-a.sp[2]-.06),t1-t0,-Math.min(top,a.sp[1]-a.sp[2]-.06),.42);x.fill();x.strokeStyle='#4b4d44';x.lineWidth=.05;x.setLineDash([.09,.05]);x.beginPath();x.roundRect(t0+.03,Math.min(top,a.sp[1]-a.sp[2]-.06)+.03,t1-t0-.06,-Math.min(top,a.sp[1]-a.sp[2]-.06)-.06,.4);x.stroke();x.setLineDash([])});
 a.wh.forEach((c,i)=>{if(i%2===0)add('w'+i,c,-a.R-.04,(x,px)=>wheel(x,px,c,-a.R-.04,a.R))});a.wh.forEach((c,i)=>{if(i%2)add('w'+i,c,-a.R-.04,(x,px)=>wheel(x,px,c,-a.R-.04,a.R))});
 add('sp',a.sp[0],a.sp[1],(x,px)=>wheel(x,px,...a.sp,1));add('id',a.id[0],a.id[1],(x,px)=>wheel(x,px,...a.id));
 // 車体は3つに分けておく(ばらばらに飛ぶとき用。ふだんは継ぎ目を描かない)
 const hull=(x,px,cut)=>{poly(x,a.hull);const G=x.createLinearGradient(0,-1.9,0,-.95);G.addColorStop(0,a.lt);G.addColorStop(.35,a.col);G.addColorStop(1,a.dk);x.fillStyle=G;x.fill();st(x,px*(cut?1.2:1.3));x.save();poly(x,a.hull);x.clip();x.strokeStyle='rgba(20,20,14,.4)';x.lineWidth=px;for(const l of a.line){x.beginPath();x.moveTo(l[0],l[1]);x.lineTo(l[2],l[3]);x.stroke()}
   // 牽引ロープ・工具
   x.strokeStyle='#4c4a3a';x.lineWidth=Math.max(px,.03);x.beginPath();x.moveTo(1.4,a.line[0][1]+.12);x.quadraticCurveTo(3.4,a.line[0][1]+.2,5.6,a.line[0][1]+.1);x.stroke();x.fillStyle=a.dk;x.fillRect(4.7,a.line[0][1]-.14,.75,.07);x.restore();
   const f=a.fend;x.fillStyle=a.dk;x.fillRect(f[0],f[1],f[2],f[3]);if(a.sk){x.fillStyle=a.col;for(let i=0;i<5;i++){const X=.75+i*1.03;x.beginPath();x.rect(X,-1.29,1.0,.42);x.fill();st(x,px*.8)}}
   x.fillStyle='#55503f';x.beginPath();x.roundRect(a.ex[0],a.ex[1],.22,.62,.05);x.fill();st(x,px)};
 for(const[i,x0,x1]of[[0,-9,2.2],[1,2.2,4.3],[2,4.3,9]])add('hull'+i,cl((x0+x1)/2,1.1,5.3),-1.4,(x,px,whole)=>{if(whole){if(i===0)hull(x,px);return}x.save();x.beginPath();x.rect(x0,-3,x1-x0,3);x.clip();hull(x,px,1);x.restore()});
 add('tur',2.8,-2.18,(x,px)=>{const b=a.bin;x.fillStyle='#4f4c3d';x.beginPath();x.rect(g.x,g.y-g.r,3.6-g.x,2*g.r);const Gg=x.createLinearGradient(0,g.y-g.r,0,g.y+g.r);Gg.addColorStop(0,a.lt);Gg.addColorStop(1,a.dk);x.fillStyle=Gg;x.fill();st(x,px);x.beginPath();x.rect(g.sl[0],g.y-g.sl[1],1.2,2*g.sl[1]);x.fill();st(x,px);x.beginPath();x.roundRect(g.br[0],g.y-g.br[1],g.br[2],2*g.br[1],.04);x.fill();st(x,px);x.fillStyle=ink;x.fillRect(g.br[0]+.12,g.y-g.br[1]*.7,.07,g.br[1]*1.4);
   const c=a.cup;x.fillStyle=a.dk;x.beginPath();x.roundRect(c[0],c[1],c[2],c[3],.05);x.fill();st(x,px);x.fillStyle=ink;for(let i=0;i<4;i++)x.fillRect(c[0]+.08+i*c[2]/4.4,c[1]+.1,.08,.04);
   if(b){x.fillStyle=a.dk;x.beginPath();x.roundRect(...b,.05);x.fill();st(x,px)}poly(x,a.tur);const G=x.createLinearGradient(0,-2.6,0,-1.78);G.addColorStop(0,a.lt);G.addColorStop(1,a.col);x.fillStyle=G;x.fill();st(x,px*1.3);
   if(a.man){x.fillStyle=a.col;x.beginPath();x.roundRect(...a.man,.06);x.fill();st(x,px)}if(a.arc){x.fillStyle=a.col;x.beginPath();x.arc(...a.arc,1.25,5.03);x.closePath();x.fill();st(x,px)}for(const v of a.vis){x.fillStyle=a.dk;x.beginPath();x.arc(v[0],v[1],.12,0,6.283);x.fill();st(x,px*.7)}},1);
 return L}
const PC={};
// 傷を側面の図に置く:前から当たった傷はその場所(輪郭の上)、横から当たった傷は側面のまん中あたり
M.sidePos=function(car,m){const[v,id]=m.pid.split('.'),pl=car[v].P.find(p=>p.id===id);if(!pl)return null;const q=pl.map(0,m.y);if(v==='front')return{x:q[0],y:q[1],tur:M.TUR.has(id),n:pl.at(m.y)};if(!['su','sl','ts'].includes(id))return null;const r=hash(m.y.toFixed(5)+id)();return{x:(id==='ts'?2.75:3.3)+(r-.5)*.5,y:q[1],tur:id==='ts',side:1}};
M.createFull=function(cv,noAnim,hot,color){const x=cv.getContext('2d');let S=null,raf=0,wid=null,t0=0;
  function sync(s){S=s;if(!s.on){cancelAnimationFrame(raf);raf=0;return}const w=s.wr;if(!w)wid=null;else if(w.id!==wid){wid=w.id;t0=performance.now()-(noAnim()?1e7:0)}const W=cv.clientWidth,H=cv.clientHeight,d=Math.min(2,devicePixelRatio||1);if(cv.width!==Math.round(W*d)||cv.height!==Math.round(H*d)){cv.width=Math.round(W*d);cv.height=Math.round(H*d)}if(!raf)raf=requestAnimationFrame(frame)}
  function frame(now){raf=0;if(!S||!S.on)return;const s=S,W=cv.clientWidth,H=cv.clientHeight,d=cv.width/Math.max(W,1),k=Math.min(W/10.6,(H-14)/3.75),ox=W/2-1.75*k,oy=H-.38*k,px=1/k,w=s.wr,t=w?Math.max(0,(now-t0)/1000):0;let live=false;
    x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,W,H);const g=x.createLinearGradient(0,0,0,oy);if(s.gnd){g.addColorStop(0,'#1d3a63');g.addColorStop(1,'#6f93b4')}else{g.addColorStop(0,'#070914');g.addColorStop(1,'#141a30')}x.fillStyle=g;x.fillRect(0,0,W,oy+1);x.fillStyle=s.gnd?'#3d4b2c':'#2b2d38';x.fillRect(0,oy,W,H-oy);
    x.setTransform(d*k,0,0,d*k,d*ox,d*oy);const L=PC[s.t]=PC[s.t]||pieces(s.t),D={mid:3,half:3.4};
    if(!w||w.st<2){x.fillStyle='rgba(0,0,0,.35)';x.beginPath();x.ellipse(3,.03,3.5,.13,0,0,6.283);x.fill()}
    // 傷
    const dec=tur=>{for(const m of s.marks){if(!m.d2.pid||m.d2.fresh)continue;const q=M.sidePos(s.car,m.d2);if(!q||q.tur!==tur)continue;const a=M.shapesOf(m.d2)[0];if(!a)continue;const r=cl((a.box[3]-a.box[1])/2,.035,1.2);x.save();let c='#15130f';if(m.hot){const h=hot(m.hot,now);if(h.T>750){c=color(h.T);live=true}}
        if(q.side){x.fillStyle=m.d2.through?'#0d0c0b':'#3a382f';x.beginPath();x.arc(q.x,q.y,r,0,6.283);x.fill();x.strokeStyle=c;x.lineWidth=Math.max(1.5*px,.12*r);x.stroke()}else{x.translate(q.x,q.y);x.rotate(Math.atan2(q.n.ey,q.n.ex));x.fillStyle=c==='#15130f'?c:c;x.beginPath();x.ellipse(0,0,Math.max(.05,Math.min(m.d2.dep||.05,.4)),r,0,0,6.283);x.fill()}x.restore()}};
    const mv=(p,whole)=>{x.save();if(M.wreckMove(x,w,p.k.startsWith('hull')&&whole?'hull':p.k,p.c[0],p.c[1],t)){p.d(x,px,false);if(p.k==='tur'){dec(true)}const c=M.wreckTint(w,t);if(c){x.globalAlpha*=.55;x.fillStyle=c;x.beginPath();x.arc(p.c[0],p.c[1],p.k==='tur'?.7:p.k.startsWith('hull')?.8:.35,0,6.283);x.fill()}}x.restore()};
    if(!w){for(const p of L)if(!p.g)p.d(x,px,true);dec(false);for(const p of L)if(p.g)p.d(x,px,true);dec(true)}
    else if(w.st===1){for(const p of L)if(!p.g)p.d(x,px,true);dec(false);x.fillStyle='#17140f';x.beginPath();x.ellipse(2.9,s.t==='panther'?-1.9:-1.75,.9,.07,0,0,6.283);x.fill();for(const p of L)if(p.g)mv(p);M.wreckBlast(x,{...w,X:2.9,Y:-1.9,dx:0},Math.min(t,9),D);
      // 砲塔の跡から上がる火
      if(!noAnim()&&t<14){const f=cl((14-t)/4,0,1);for(let i=0;i<7;i++){const u=(now/700+i/7)%1;x.globalAlpha=.5*f*(1-u);x.fillStyle=u<.35?'#ffd27a':u<.65?'#f07a2a':'#37312e';x.beginPath();x.arc(2.9+Math.sin(i*2.4+now/400)*.35,-1.85-u*1.5,.16+.3*u,0,6.283);x.fill()}x.globalAlpha=1;live=true}}
    else{if(t<M.WR_T)for(const p of L)mv(p);M.wreckBlast(x,w,t,D)}
    if(w&&t<M.WR_T)live=true;
    // 狙い
    if(!(w&&w.st>=2)&&s.aim){const a=s.aim;x.strokeStyle='#ff3d7f';x.lineWidth=2*px;if(a.side){const q=a.tur?2.75:3.3;x.beginPath();x.arc(q,a.Y,7*px,0,6.283);x.stroke();x.fillStyle='#ff3d7f';x.beginPath();x.arc(q,a.Y,2.2*px,0,6.283);x.fill()}else{x.beginPath();x.moveTo(a.X-a.dx*9,a.Y-a.dy*9);x.lineTo(a.X,a.Y);if(a.trap)x.lineTo(a.trap[0],a.trap[1]);x.stroke();x.fillStyle='#fff';x.beginPath();x.arc(a.X,a.Y,3*px,0,6.283);x.fill()}}
    x.setTransform(d,0,0,d,0,0);x.font='13px system-ui,sans-serif';x.fillStyle='#fff';x.shadowColor='#000';x.shadowBlur=3;x.fillText('全体図 '+s.car.nm+(w?w.st===1?'(砲塔が飛んだ)':'(車両は失われた。リセットで元に戻る)':''),12,20);if(!w||w.st<2){x.strokeStyle='#fff';x.lineWidth=1.5;x.beginPath();x.moveTo(12,H-12);x.lineTo(12,H-8);x.lineTo(12+k,H-8);x.lineTo(12+k,H-12);x.stroke();x.fillText('1 m',18+k,H-6)}x.shadowBlur=0;
    S.map={k,ox,oy};if(live&&!noAnim())raf=requestAnimationFrame(frame)}
  return{sync,get map(){return S&&S.map},get t(){return wid==null?-1:(performance.now()-t0)/1000}}};
})(globalThis.M2=globalThis.M2||{});
