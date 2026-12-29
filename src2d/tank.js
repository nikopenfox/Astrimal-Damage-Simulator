// 戦車の断面(単位 m)。X = 右(弾は左から来る)、Y = 下(地面が 0、上が負)。装甲板は外側の面と厚さで持つ
// 板の中の座標:x = 表面から奥へ、y = 外側の面に沿って(板のまん中が 0)。奥の向きは、面の進む向きを90°回した向き
(function(M){'use strict';
const D2R=Math.PI/180,cl=(x,a,b)=>Math.min(b,Math.max(a,x));
// 平らな板:外側の面が a → b(進む向きの左手が外)。t = 厚さ
const flat=(id,nm,t,a,b,o)=>{const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy),ex=dy/L,ey=-dx/L,mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;
  return Object.assign({id,nm,t,L,at:y=>({ox:mx+dx/L*y,oy:my+dy/L*y,ex,ey}),map:(x,y)=>[mx+dx/L*y+ex*x,my+dy/L*y+ey*x]},o)};
// 丸い板(防盾):中心 c、外側の半径 R、上端の向き f0 から下端の向き f1 まで(度。0 = 前、正 = 上)
const arc=(id,nm,t,c,R,f0,f1,o)=>{const L=R*(f0-f1)*D2R,fm=(f0+f1)/2*D2R,n=y=>{const f=fm-y/R;return[Math.cos(f),Math.sin(f)]};
  return Object.assign({id,nm,t,L,R,c,at:y=>{const[ex,ey]=n(y);return{ox:c[0]-R*ex,oy:c[1]-R*ey,ex,ey}},map:(x,y)=>{const[ex,ey]=n(y);return[c[0]-(R-x)*ex,c[1]-(R-x)*ey]}},o)};
const wheels=(L,r,y)=>L.map(x=>[x,y,r]);
const T1=(()=>{const h=-1.73,f=-.47;return{nm:'ティーガーI',M:57e3,Av:[7,13],ammo:.5,L:[-.35,6.65],top:-3,front:{nm:'前から(縦の断面)',box:[-.35,6.65],def:'hf',
  P:[flat('hf','車体前面',.1,[.923,h],[.85,-1.27]),flat('gl','車体前面の傾いた板',.06,[.85,-1.27],[0,-1.12]),flat('hl','車体前面の下側',.1,[0,-1.12],[.303,f]),
    flat('fl','底板',.025,[.303,f],[6.05,f]),flat('hb','車体後面',.08,[6.05,f],[6.23,h]),flat('rr','機関室の上面',.025,[6.23,h],[3.9,h]),flat('rf','車体上面',.025,[1.95,h],[.923,h]),
    flat('tm','防盾',.12,[1.62,-2.56],[1.62,-1.79]),flat('tb','砲塔後面',.08,[3.95,-1.77],[3.95,-2.6]),flat('tr','砲塔上面',.025,[3.95,-2.6],[1.62,-2.56]),
    flat('cf','車長用キューポラ',.08,[3.0,-2.88],[3.0,-2.59]),flat('cb','キューポラの後ろ側',.08,[3.7,-2.59],[3.7,-2.88]),flat('cr','キューポラの天板',.015,[3.7,-2.88],[3.0,-2.88])],
  room:[[[.9,-1.7],[.83,-1.24],[.06,-1.1],[.35,-.49],[6.02,-.49],[6.17,-1.7]],[[1.66,-1.8],[1.66,-2.54],[3.9,-2.58],[3.9,-1.7],[1.9,-1.7]],[[3.05,-2.86],[3.65,-2.86],[3.65,-2.55],[3.05,-2.55]]],
  gun:{y:-2.13,x0:-2.6,x1:2.7,r:.075},eng:[4.55,-1.55,1.15,.85],crew:[[1.35,-1.02],[2.45,-1.62],[3.3,-1.92]],ammo:[[2.1,-1.1,1.6,.42]],wheels:wheels([.95,1.45,1.95,2.45,2.95,3.45,3.95,4.45],.4,-.42).concat([[.1,-.82,.4],[5.75,-.62,.3]]),track:[-.32,6.1]},
 side:{nm:'横から(横の断面)',box:[-1.95,1.95],def:'su',
  P:(()=>{const R=[['su','車体側面の上側',.08,[-1.57,h],[-1.57,-1.12]],['sf','張り出しの底',.025,[-1.57,-1.12],[-.96,-1.12]],['sl','車体側面の下側',.06,[-.96,-1.12],[-.96,f]]].map(a=>flat(...a)),
    B=[['bl','反対側の側面(下側)',.06,[.96,f],[.96,-1.12]],['bf','反対側の張り出しの底',.025,[.96,-1.12],[1.57,-1.12]],['bu','反対側の側面(上側)',.08,[1.57,-1.12],[1.57,h]]].map(a=>flat(...a));
    return[...R,flat('fl','底板',.025,[-.96,f],[.96,f]),...B,flat('rb','車体上面(反対側)',.025,[1.57,h],[.93,h]),flat('rf','車体上面',.025,[-.93,h],[-1.57,h]),flat('ts','砲塔側面',.08,[-1.02,-2.6],[-1.02,-1.77]),flat('tb','砲塔の反対側',.08,[1.02,-1.77],[1.02,-2.6]),flat('tr','砲塔上面',.025,[1.02,-2.6],[-1.02,-2.6])]})(),
  room:[[[-1.5,-1.7],[-1.5,-1.14],[-.91,-1.14],[-.91,-.49],[.91,-.49],[.91,-1.14],[1.5,-1.14],[1.5,-1.7]],[[-.95,-2.58],[-.95,-1.7],[.95,-1.7],[.95,-2.58]]],crew:[[-.45,-1.62],[.45,-1.62]],ammo:[[-1.45,-1.6,.45,.42],[1.0,-1.6,.45,.42]],breech:[0,-2.13,.13],
  tr2:[[-1.7,.72],[.98,.72]]}}})();
const PZ=(()=>{const h=-1.88,f=-.56,c=[1.9,-2.24];return{nm:'パンター',M:44.8e3,Av:[7,13],L:[-.35,7.05],top:-3,front:{nm:'前から(縦の断面)',box:[-.35,7.05],def:'gl',ammo:.3,
  P:[flat('gl','車体前面',.08,[1.171,h],[0,-1.06]),flat('hl','車体前面の下側',.06,[0,-1.06],[.714,f]),flat('ff','底板(前)',.03,[.714,f],[2.6,f]),flat('fl','底板(後ろ)',.016,[2.6,f],[5.96,f]),
    flat('hb','車体後面',.04,[5.96,f],[6.72,h]),flat('rr','機関室の上面',.016,[6.72,h],[3.95,h]),flat('rf','車体上面',.016,[2.05,h],[1.171,h]),
    arc('tm','防盾(丸い)',.1,c,.35,72,-72),flat('tb','砲塔後面',.045,[4.02,-1.91],[3.72,-2.56]),flat('tr','砲塔上面',.016,[3.72,-2.56],[1.8,-2.575]),
    flat('cf','車長用キューポラ',.1,[2.95,-2.84],[2.95,-2.56]),flat('cb','キューポラの後ろ側',.1,[3.6,-2.56],[3.6,-2.84]),flat('cr','キューポラの天板',.016,[3.6,-2.84],[2.95,-2.84])],
  room:[[[1.19,-1.86],[.06,-1.05],[.73,-.58],[5.94,-.58],[6.66,-1.86]],[[1.75,-2.2],[1.85,-2.55],[3.7,-2.55],[3.98,-1.85],[1.85,-1.85]],[[3.0,-2.82],[3.55,-2.82],[3.55,-2.5],[3.0,-2.5]]],
  gun:{y:-2.24,x0:-2.6,x1:2.8,r:.06},eng:[4.75,-1.7,1.15,.95],crew:[[1.75,-1.08],[2.55,-1.72],[3.25,-1.95]],ammo:[[2.2,-1.15,1.5,.45]],wheels:wheels([1.05,1.6,2.15,2.7,3.25,3.8,4.35,4.9],.43,-.45).concat([[.3,-.95,.4],[6.05,-.72,.32]]),track:[-.15,6.4]},
 side:{nm:'横から(横の断面)',box:[-2,2],def:'su',ammo:.6,
  P:[flat('su','車体側面の上側',.04,[-1.15,h],[-1.637,-1.3]),flat('sf','張り出しの底',.016,[-1.637,-1.3],[-.93,-1.3]),flat('sl','車体側面の下側',.04,[-.93,-1.3],[-.93,f]),flat('fl','底板',.016,[-.93,f],[.93,f]),
    flat('bl','反対側の側面(下側)',.04,[.93,f],[.93,-1.3]),flat('bf','反対側の張り出しの底',.016,[.93,-1.3],[1.637,-1.3]),flat('bu','反対側の側面(上側)',.04,[1.637,-1.3],[1.15,h]),flat('rb','車体上面(反対側)',.016,[1.15,h],[.85,h]),flat('rf','車体上面',.016,[-.85,h],[-1.15,h]),
    flat('ts','砲塔側面',.045,[-.8,-2.56],[-1.1,-1.91]),flat('tb','砲塔の反対側',.045,[1.1,-1.91],[.8,-2.56]),flat('tr','砲塔上面',.016,[.8,-2.56],[-.8,-2.56])],
  room:[[[-1.12,-1.86],[-1.58,-1.32],[-.9,-1.32],[-.9,-.58],[.9,-.58],[.9,-1.32],[1.58,-1.32],[1.12,-1.86]],[[-.77,-2.54],[-1.05,-1.85],[1.05,-1.85],[.77,-2.54]]],crew:[[-.42,-1.7],[.42,-1.7]],ammo:[[-1.3,-1.68,.36,.34],[.94,-1.68,.36,.34]],breech:[0,-2.24,.12],
  tr2:[[-1.63,.66],[.97,.66]]}}})();
M.TANK={plate:T1,panther:PZ};for(const t in M.TANK)for(const v of['front','side'])for(const p of M.TANK[t][v].P)p.k=v+'.'+p.id;
// とがった角では、板の厚みがとなりの板の外へはみ出す。となりの外側の面で切る(cut:切る面の列)
for(const t in M.TANK)for(const v of['front','side']){const P=M.TANK[t][v].P,end=p=>[p.map(0,-p.L/2),p.map(0,p.L/2)],near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6;for(const p of P){p.cut=[];if(p.R)continue;const E=end(p);for(const q of P){if(q===p||q.R)continue;const F=end(q),o=q.at(0),into=e=>(e[0]-o.ox)*o.ex+(e[1]-o.oy)*o.ey;if(near(E[0],F[1])&&into(E[1])>0||near(E[1],F[0])&&into(E[0])>0)p.cut.push(o)}}}
M.clipCut=function(x,p){for(const o of p.cut){const q=(a,b)=>[o.ox+o.ex*a-o.ey*b,o.oy+o.ey*a+o.ex*b];x.beginPath();[[0,-20],[20,-20],[20,20],[0,20]].forEach((c,i)=>x[i?'lineTo':'moveTo'](...q(...c)));x.closePath();x.clip()}};
// 砲塔の板。砲塔が飛んだあとは、車体だけの断面を使う
M.TUR=new Set(['tm','tb','tr','cf','cb','cr','ts']);
for(const t in M.TANK)for(const v of['front','side']){const s=M.TANK[t][v];s.hull={...s,full:s,P:s.P.filter(p=>!M.TUR.has(p.id)),room:s.room.slice(0,1),gun:null,breech:null,crew:v==='front'?s.crew.slice(0,1):[],def:s.def}}
M.plateOf=(sec,id)=>sec.P.find(p=>p.id===id||p.k===id)||sec.P[0];
// 光線(p から向き d)が最初に外側の面へ当たる所。{pl,y,s(距離),X,Y,cos(法線との角)}。skip:今いる板(すぐ近くは見ない)
M.ray=function(sec,p,d,skip){let best=null;for(const pl of sec.P){const cand=[];
    if(pl.R){const ox=p[0]-pl.c[0],oy=p[1]-pl.c[1],b=ox*d[0]+oy*d[1],q=b*b-(ox*ox+oy*oy-pl.R**2);if(q>=0)for(const s of[-b-Math.sqrt(q),-b+Math.sqrt(q)]){const X=ox+d[0]*s,Y=oy+d[1]*s,f=Math.atan2(-Y,-X),y=(Math.asin(pl.at(0).ey)-f)*pl.R;cand.push([s,y])}}
    else{const o=pl.at(0),den=d[0]*o.ex+d[1]*o.ey;if(den>1e-6){const s=((o.ox-p[0])*o.ex+(o.oy-p[1])*o.ey)/den,X=p[0]+d[0]*s-o.ox,Y=p[1]+d[1]*s-o.oy;cand.push([s,X*-o.ey+Y*o.ex])}}
    for(const[s,y]of cand){if(!(s>(skip===pl?.02:1e-4))||Math.abs(y)>pl.L/2+1e-9)continue;const o=pl.at(y),cos=d[0]*o.ex+d[1]*o.ey;if(cos<1e-4)continue;if(!best||s<best.s)best={pl,y,s,X:p[0]+d[0]*s,Y:p[1]+d[1]*s,cos}}}
  return best};
// 狙う点 P を通り、下向きに e(ラジアン)で来る弾が最初に当たる所。ang = 板の法線からの角(符号つき。正 = 板の y の正の向きへ進む)
M.aimAt=function(sec,P,e){const d=[Math.cos(e),Math.sin(e)],h=M.ray(sec,[P[0]-40*d[0],P[1]-40*d[1]],d);return h?M.hitOf(h,d):null};
M.hitOf=function(h,d){const o=h.pl.at(h.y);return{pl:h.pl,y:h.y,X:h.X,Y:h.Y,s:h.s,d,n:[-o.ex,-o.ey],ang:Math.atan2(d[0]*-o.ey+d[1]*o.ex,h.cos)}};
// 跳ねた弾(鏡の向き)が次に当たる所
M.bounce=function(sec,h){const[nx,ny]=h.n,q=2*(h.d[0]*nx+h.d[1]*ny),d=[h.d[0]-q*nx,h.d[1]-q*ny],b=M.ray(sec,[h.X+nx*1e-3,h.Y+ny*1e-3],d,h.pl);return{d,hit:b&&(b.Y<.0)?M.hitOf(b,d):null}};
// 狙う線の位置(弾の向きと直角の位置。上が大きい)と、当てられる範囲
M.aimPos=(P,e)=>-(P[1]*Math.cos(e)-P[0]*Math.sin(e));
M.aimRange=function(sec,e){let a=1e9,b=-1e9;for(const p of sec.P)for(const y of[-p.L/2,-p.L/4,0,p.L/4,p.L/2]){const v=M.aimPos(p.map(0,y),e);a=Math.min(a,v);b=Math.max(b,v)}return[a+.012,b-.012]};
M.aimFrom=(v,e)=>[v*Math.sin(e),-v*Math.cos(e)];
// 断面を描く(x:Canvas。世界の座標に合わせてある)。act:分割した板(ここでは描かない)。holes(pl)→穴の輪郭の列
M.drawTank=function(x,car,sec,o){const px=o.px,go=(k,cx,cy,f)=>{if(!o.move)return f();x.save();if(o.move(x,k,cx,cy)!==false)f();x.restore()},steel=o.steel,pg=p=>{x.beginPath();p.forEach((q,i)=>x[i?'lineTo':'moveTo'](q[0],q[1]));x.closePath()},rr=(a,b,w,h,r)=>{x.beginPath();x.roundRect(a,b,w,h,r)};
  // 足まわり
  if(sec.wheels&&!o.only){const W=sec.wheels,[a,b]=sec.track;go('track',(a+b)/2,-.6,()=>{x.fillStyle='#2b2f33';rr(a,-1.24,b-a+.05,1.24,.42);x.fill();x.fillStyle='#4a5046';rr(a+.07,-1.17,b-a-.09,1.1,.36);x.fill()});for(const[cx,cy,r]of W)go('w'+cx,cx,cy,()=>{x.fillStyle='#5b6254';x.strokeStyle='#30352f';x.lineWidth=Math.max(px,.02);x.beginPath();x.arc(cx,cy,r,0,6.283);x.fill();x.stroke();x.fillStyle='#3c4239';x.beginPath();x.arc(cx,cy,r*.3,0,6.283);x.fill()})}
  if(sec.tr2&&!o.only)for(const[a,w]of sec.tr2)go('t'+a,a+w/2,-.5,()=>{x.fillStyle='#4a5046';rr(a+.06,-.95,w-.12,.86,.05);x.fill();x.fillStyle='#2b2f33';rr(a,-1.09,w,.1,.03);x.fill();rr(a,-.1,w,.1,.03);x.fill()})
  if(sec.gun)go('gun',1.2,sec.gun.y,()=>{const g=sec.gun;x.fillStyle='#59605a';x.strokeStyle='#1c212b';x.lineWidth=px;x.beginPath();x.rect(g.x0,g.y-g.r,g.x1-g.x0,2*g.r);x.fill();x.stroke()});
  // 車内
  if(!o.move)for(const p of o.only?sec.room.slice(1):sec.room){pg(p);x.fillStyle='#22252c';x.fill()}
  if(!o.only)for(const[a,b,w,h]of sec.ammo||[])go('am'+a,a+w/2,b+h/2,()=>{x.fillStyle='#6d5a34';for(let i=0,n=Math.max(2,Math.round(h/.13));i<n;i++){rr(a,b+i*h/n+.01,w,h/n-.025,.03);x.fill()}})
  if(sec.eng&&!o.only)go('eng',sec.eng[0]+.5,sec.eng[1]+.4,()=>{const[a,b,w,h]=sec.eng;x.fillStyle='#4b525c';rr(a,b,w,h,.08);x.fill();x.fillStyle='#363c45';for(let i=0;i<6;i++){rr(a+.08+i*(w-.12)/6,b+.12,(w-.12)/6-.06,h*.4,.03);x.fill()}});
  if(sec.gun&&!o.move){const g=sec.gun;x.fillStyle='#707880';rr(1.72,g.y-.13,g.x1-1.72,.26,.04);x.fill()}
  if(sec.breech&&!o.move){const[a,b,r]=sec.breech;x.fillStyle='#707880';rr(a-r,b-r,2*r,2*r,.04);x.fill();x.fillStyle='#22252c';x.beginPath();x.arc(a,b,r*.5,0,6.283);x.fill()}
  // 乗員(腰かけた人の影。負傷の計算はまだしない)
  if(!o.move)for(const[a,b]of(o.only&&sec.wheels?(sec.crew||[]).slice(1):sec.crew)||[]){x.fillStyle='#59687a';x.beginPath();x.arc(a,b-.33,.115,0,6.283);x.fill();rr(a-.15,b-.2,.3,.55,.1);x.fill()}
  for(const p of sec.P){if(p===o.act||o.only&&!o.only.has(p.id))continue;const pc=p.map(p.t/2,0);go(p.k,pc[0],pc[1],()=>{x.save();if(!o.move)M.clipCut(x,p);const n=p.R?24:1,Q=[];for(let i=0;i<=n;i++)Q.push(p.map(0,-p.L/2+p.L*i/n));for(let i=n;i>=0;i--)Q.push(p.map(p.t,-p.L/2+p.L*i/n));pg(Q);x.fillStyle=steel||(o.cold?'#b9cde0':'#9aa4b2');x.fill();
    const H=o.holes?o.holes(p):[];if(H.length){x.save();x.clip();for(const h of H){pg(h.p.map(q=>p.map(cl(q[0],-.02,p.t+.02),q[1])));x.fillStyle=h.kind==='crack'?'#22252c':'#17161c';x.fill()}x.restore();pg(Q)}x.strokeStyle='#1c212b';x.lineWidth=1.2*px;x.stroke();x.restore()})}};
})(globalThis.M2=globalThis.M2||{});
