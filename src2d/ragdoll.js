// 倒れる(ラグドール):人間の断面を、関節でつないだ剛体として動かす。単位 m・s・kg。X = 右、Y = 下(地面が 0)
// 断面の図形は、体の動きに合わせて関節の所でなめらかに曲げる。倒れた後の狙いと層も、曲がった図形から求める
(function(M){'use strict';
const cl=(x,a,b)=>Math.min(b,Math.max(a,x)),G=9.81,MU=.55,H=1/720;
// 関節:[親, 子, 立っているときの位置, 曲げをなじませる高さの半分, 曲がる範囲(子の角度 − 親の角度), 支えられるときの強さ N·m/rad]
// 前から撃つ断面(体の左が前):頭・胸・腰・もも・すね・足。腕は断面に無いので、重さだけ胸に足す。両脚は重なっている
const D65=65,DEF={
  front:{nm:['頭','胸','腰','もも','すね','足'],mf:[.081,.383,.214,.2,.093,.029],J:[[0,1,[.024,-1.452],.045,-.8,.7,40],[1,2,[.062,-1.08],.13,-.35,.9,120],[2,3,[.004,-.845],.095,-.3,1.9,90],[3,4,[0,-.475],.07,-2.3,.03,60],[4,5,[.006,-.08],.03,-.8,.4,30]],lie:[0,1,2,3,4],C:[[0,1,2,3,4]],leg:[2,3,4]},
  side:{nm:['頭','胸','腰','上腕','上腕','前腕と手','前腕と手','もも','もも','すねと足','すねと足'],mf:[.081,.283,.214,.028,.028,.022,.022,.1,.1,.061,.061],
    J:[[0,1,[0,-1.458],.035,-.6,.6,40],[1,2,[0,-1.05],.12,-.45,.45,120],[1,3,[-.186,-1.385],.03,-.15,3.5,4],[3,5,[-.213,-1.108],.03,-.25,1.2,3],[1,4,[.186,-1.385],.03,-3.5,.15,4],[4,6,[.213,-1.108],.03,-1.2,.25,3],[2,7,[-.1,-.845],.03,-.35,.75,90],[7,9,[-.09,-.475],.06,-.12,.12,200],[2,8,[.1,-.845],.03,-.75,.35,90],[8,10,[.09,-.475],.06,-.12,.12,200]],lie:[0,1,2,7,8,9,10],C:[[0,1],[2,3],[4,5],[6,7],[8,9]],leg:[6,7,8,9]}};
// 巨ケモ:同じ骨組みに、しっぽ(前からの断面だけ)を足す
DEF.gfront={...DEF.front,nm:[...DEF.front.nm,'しっぽ'],mf:[...DEF.front.mf,.02],J:[...DEF.front.J,[2,6,[.1,-.872],.03,-1.7,1.5,4]],C:[...DEF.front.C,[5]]};DEF.gside=DEF.side;
// どの部分の図形か(横からの断面は、胴・左右の腕・左右の脚を別々につなぐ)
const isF=v=>/front$/.test(v),chOf=(v,q)=>{if(q.ch!=null)return q.ch;if(isF(v)||q.reg!==1)return 0;let m=0;for(const p of q.p)m+=p[0];m/=q.p.length;return(Math.abs(m)>.17?1:3)+(m>0?1:0)};
const REST={};
function rest(v){if(REST[v])return REST[v];const S=M.BODY[v],K=DEF[v],nb=K.nm.length,ms=K.mf.reduce((a,b)=>a+b,0),o=REST[v]={S,K,nb,ch:S.P.map(q=>chOf(v,q))};
  // 骨組みの中で、高さ y の点がどの骨・どの関節に属するか → [骨a, 骨b, 関節, 混ぜる割合]
  o.at=(c,y)=>{const L=K.C[c];let b=K.J[L[0]][0];for(const j of L){const q=K.J[j],t=(y-q[2][1]+q[3])/(2*q[3]);if(t<=0)break;if(t<1)return[q[0],q[1],j,t*t*(3-2*t)];b=q[1]}return[b,b,-1,0]};
  const A=Array.from({length:nb},()=>[0,0,0,0]),own=(X,Y)=>{const q=M.tissue(S,X,Y);if(!q)return-1;const w=o.at(o.ch[S.P.indexOf(q)],Y);return w[3]<.5?w[0]:w[1]};
  for(let y=-1.82;y<0;y+=.01)for(let x=-.27;x<.38;x+=.01){const b=own(x,y);if(b>=0){const a=A[b];a[0]++;a[1]+=x;a[2]+=y;a[3]+=x*x+y*y}}
  o.B=A.map((a,i)=>{const x=a[1]/a[0],y=a[2]/a[0],m=K.mf[i]/ms*D65;return{x,y,m,I:m*(a[3]/a[0]-x*x-y*y),n:a[0],P:[]}});
  // 地面に触れる点:皮膚の輪郭
  S.P.forEach((q,i)=>{if(q.z)return;let l=null;for(const p of q.p){if(l&&Math.hypot(p[0]-l[0],p[1]-l[1])<.03)continue;l=p;const w=o.at(o.ch[i],p[1]),b=w[3]<.5?w[0]:w[1];o.B[b].P.push([p[0]-o.B[b].x,p[1]-o.B[b].y])}});
  o.I0=o.B.reduce((a,b)=>a+b.I+b.m*(b.x*b.x+b.y*b.y),0);o.hc=-o.B.reduce((a,b)=>a+b.m*b.y,0)/D65;return o}
// 押されて倒れるか:足首まわりに回り始める速さを、重心の速さに直す。踏みとどまれるのは約 1.2 m/s まで(一歩で支えを約 40 cm 動かせるとして)
M.PUSH_V=1.2;M.pushV=(v,p,Y)=>{const R=rest(v);return p*Math.max(0,-Y)/R.I0*R.hc};
M.createRagdoll=function(v){const R=rest(v),K=R.K,B=R.B.map(b=>({c0:[b.x,b.y],x:b.x,y:b.y,a:0,vx:0,vy:0,w:0,px:0,py:0,pa:0,im:1/b.m,ii:1/b.I,m:b.m,P:b.P,n:b.n})),o={v,st:'fall',t:0,still:0,ver:1};let acc=0,mu=MU,slip=0,slipT=0,flat=0,lean=1,sec=null,secV=0,path=null,pathV=0,from=null;
  const L=K.J.map(j=>{const a=B[j[0]],b=B[j[1]];return{a,b,ra:[j[2][0]-a.c0[0],j[2][1]-a.c0[1]],rb:[j[2][0]-b.c0[0],j[2][1]-b.c0[1]],lo:j[4],hi:j[5],k:j[6]}}),rot=(a,p)=>{const c=Math.cos(a),s=Math.sin(a);return[c*p[0]-s*p[1],s*p[0]+c*p[1]]},
    lim=(j,C,al)=>{const w=j.a.ii+j.b.ii,l=-C/(w+al);j.a.a-=l*j.a.ii;j.b.a+=l*j.b.ii};
  // 1こまの中の細かい1歩(位置で拘束を解く。XPBD)
  function sub(tone){for(const b of B){b.px=b.x;b.py=b.y;b.pa=b.a;b.vy+=G*H;b.x+=b.vx*H;b.y+=b.vy*H;b.a+=b.w*H}
    if(flat){const r=B[lean].a,e=flat*Math.PI/2-r,to=r+Math.atan2(Math.sin(e),Math.cos(e));for(const i of K.lie){const b=B[i];b.a+=cl(to-b.a,-.8,.8)*250*H*H-b.w*H*(1-Math.exp(-60*H))}}
    for(let i=0;i<L.length;i++){const j=L[i],r=j.b.a-j.a.a;if(r<j.lo)lim(j,r-j.lo,0);else if(r>j.hi)lim(j,r-j.hi,0);const k=j.k*tone[i];if(k>0)lim(j,j.b.a-j.a.a,1/(k*H*H))}
    for(const j of L){const a=j.a,b=j.b,p=rot(a.a,j.ra),q=rot(b.a,j.rb),dx=b.x+q[0]-a.x-p[0],dy=b.y+q[1]-a.y-p[1],C=Math.hypot(dx,dy);if(C<1e-12)continue;const nx=dx/C,ny=dy/C,ca=p[0]*ny-p[1]*nx,cb=q[0]*ny-q[1]*nx,l=C/(a.im+b.im+ca*ca*a.ii+cb*cb*b.ii);a.x+=l*nx*a.im;a.y+=l*ny*a.im;a.a+=l*ca*a.ii;b.x-=l*nx*b.im;b.y-=l*ny*b.im;b.a-=l*cb*b.ii}
    for(const b of B)for(const P of b.P){if(b.y+Math.hypot(P[0],P[1])<0)continue;let q=rot(b.a,P);const y=b.y+q[1];if(y<=0)continue;const w=b.im+q[0]*q[0]*b.ii,l=y/w;b.y-=l*b.im;b.a-=l*q[0]*b.ii;q=rot(b.a,P);const q0=rot(b.pa,P),s=b.x+q[0]-b.px-q0[0],ws=b.im+q[1]*q[1]*b.ii,f=cl(s/ws,-mu*l,mu*l);b.x-=f*b.im;b.a+=f*q[1]*b.ii}
    for(const b of B){b.vx=(b.x-b.px)/H;b.vy=(b.y-b.py)/H;b.w=(b.a-b.pa)/H}
    // 関節のまさつ
    for(const j of L){const d=(j.b.w-j.a.w)*(1-Math.exp(-5*H)),t=d/(j.a.ii+j.b.ii);j.a.w+=t*j.a.ii;j.b.w-=t*j.b.ii}}
  const T0=(b,p)=>{const q=rot(b.a,[p[0]-b.c0[0],p[1]-b.c0[1]]);return[b.x+q[0],b.y+q[1]]},inv0=(b,q)=>{const p=rot(-b.a,[q[0]-b.x,q[1]-b.y]);return[p[0]+b.c0[0],p[1]+b.c0[1]]};
  // 立っているときの点 → いまの位置(c = 部分の番号)
  const T=o.T=(p,c=0)=>{const w=R.at(c,p[1]);if(w[2]<0)return T0(B[w[0]],p);const a=B[w[0]],b=B[w[1]],j=K.J[w[2]][2],u=T0(a,j),z=T0(b,j),q=rot(a.a+(b.a-a.a)*w[3],[p[0]-j[0],p[1]-j[1]]);return[(u[0]+z[0])/2+q[0],(u[1]+z[1])/2+q[1]]};
  // いまの位置 → 立っているときの点 [x, y, 部分の番号]。体の中に入る答えを選ぶ
  o.inv=q=>{let be=null,bs=1e9;const seen=new Set();K.C.forEach((C,c)=>{const tr=(p,e)=>{const t=M.tissue(R.S,p[0],p[1]),ins=t&&R.ch[R.S.P.indexOf(t)]===c,s=e+(ins?0:.05+.01*c);if(s<bs){bs=s;be=[p[0],p[1],c]}};
      const bs0=new Set();for(const j of C){bs0.add(K.J[j][0]);bs0.add(K.J[j][1])}
      for(const i of bs0){if(c&&seen.has(i)&&i<3)continue;const p=inv0(B[i],q),t=T(p,c);tr(p,Math.hypot(t[0]-q[0],t[1]-q[1]))}
      for(const j of C){const J=K.J[j];for(const s of[.15,.5,.85]){let p=[J[2][0],J[2][1]+J[3]*(2*s-1)],f=s;const a=B[J[0]],b=B[J[1]],u=T0(a,J[2]),z=T0(b,J[2]),x=(u[0]+z[0])/2,y=(u[1]+z[1])/2;for(let k=0;k<10;k++){const d=rot(-(a.a+(b.a-a.a)*f),[q[0]-x,q[1]-y]);p=[J[2][0]+d[0],J[2][1]+d[1]];const t=cl((d[1]+J[3])/(2*J[3]),0,1);f=(f+t*t*(3-2*t))/2}const t=T(p,c);tr(p,Math.hypot(t[0]-q[0],t[1]-q[1]))}}});
    // 関節の内側に折りたたまれた所は、近い答えから少しずつ寄せる
    {const c=be[2],er=p=>{const t=T(p,c);return[q[0]-t[0],q[1]-t[1]]};let p=[be[0],be[1]],d=er(p),e=Math.hypot(...d);for(let k=0;k<30&&e>1e-5;k++){const w=R.at(c,p[1]),a=B[w[0]].a,z=rot(-(a+(B[w[1]].a-a)*w[3]),d);let ok=false;for(const f of[.8,.4,.15,-.15]){const n=[p[0]+z[0]*f,p[1]+z[1]*f],g=er(n),h=Math.hypot(...g);if(h<e){p=n;d=g;e=h;ok=true;break}}if(!ok)break}be=[p[0],p[1],c]}
    return be};
  // いまの姿の断面(絵と、狙い・層の計算の両方に使う)
  o.section=()=>{if(sec&&secV===o.ver)return sec;const S=R.S,P=S.P.map((q,i)=>{const c=R.ch[i],p=q.p.map(e=>T(e,c));let a=1e9,b=1e9,x=-1e9,y=-1e9;for(const e of p){a=Math.min(a,e[0]);b=Math.min(b,e[1]);x=Math.max(x,e[0]);y=Math.max(y,e[1])}return{...q,p,b:[a,b,x,y]}});let a=1e9,b=-1e9;for(const q of P){a=Math.min(a,q.b[0]);b=Math.max(b,q.b[2])}
    const zc=p=>{const h=M.tissue(S,p[0]+.004,p[1])||M.tissue(S,p[0]+.02,p[1]);return h?R.ch[S.P.indexOf(h)]:0};secV=o.ver;return sec={...S,P,T:S.T.map(t=>[t[0],T(t[1],zc(t[1]))]),def:T(S.def,zc(S.def)),box:[a,b],map:p=>T(p,0),posed:1}};
  o.path=()=>{if(path&&pathV===o.ver)return path;pathV=o.ver;return path=M.bodyPath(o.section())};
  Object.defineProperty(o,'cx',{get:()=>B.reduce((a,b)=>a+b.m*b.x,0)/D65});Object.defineProperty(o,'bones',{get:()=>B});Object.defineProperty(o,'joints',{get:()=>L});
  o.gap=()=>Math.max(...L.map(j=>{const p=rot(j.a.a,j.ra),q=rot(j.b.a,j.rb);return Math.hypot(j.b.x+q[0]-j.a.x-p[0],j.b.y+q[1]-j.a.y-p[1])}));o.low=()=>Math.max(...B.map(b=>Math.max(...b.P.map(P=>b.y+rot(b.a,P)[1]))));
  // 押す:p N·s を (X,Y) に d の向きで。area=1 は体の前面全体(爆風)
  o.push=(p,X,Y,d,area)=>{if(area){const v=Math.min(25,p/D65);for(const b of B){b.vx+=d[0]*v;b.vy+=d[1]*v}}else{const q=o.inv([X,Y]),w=R.at(q[2],q[1]),b=B[w[3]<.5?w[0]:w[1]],rx=X-b.x,ry=Y-b.y;b.vx+=p*d[0]*b.im;b.vy+=p*d[1]*b.im;b.w+=p*(rx*d[1]-ry*d[0])*b.ii;
      // 1つの骨だけが速すぎるときは、運動量を体全体へ配る
      const s=Math.hypot(b.vx,b.vy);if(s>12){const f=1-12/s,ex=b.vx*f,ey=b.vy*f;b.vx-=ex;b.vy-=ey;for(const c of B){c.vx+=ex*b.m/D65;c.vy+=ey*b.m/D65}}b.w=cl(b.w,-30,30)}
    for(const b of B){const s=Math.hypot(b.vx,b.vy);if(s>25){b.vx*=25/s;b.vy*=25/s}}o.st='fall';o.still=0;o.t=0;slip=slipT=flat=0;mu=MU};
  // 力が抜けた始まり:ひざが前へ折れる(前からの断面)・わずかに傾く(横からの断面)
  o.buckle=()=>{if(isF(v)){B[3].w+=1.2;B[4].w-=1.2}else for(const b of B)b.vx+=.25*-b.y/R.hc*.95;o.st='fall';o.still=0;o.t=0};
  // tone:関節ごとの支える力(0 = 力が抜けている)
  o.step=(dt,tone)=>{o.t+=dt;if(o.st==='up'){const u=Math.min(1,o.t/2.2),s=u*u*(3-2*u);const m=isF(v)?Math.sin(Math.PI*s):0;for(let i=0;i<B.length;i++)B[i].a=from.a[i]*(1-s)+m*([-.35,-.6,-.35,1.25,-.9][i]||0);
      // 角度を戻しながら、関節をつなぎ直して地面に立たせる
      B[1].x=from.x*(1-s)+B[1].c0[0]*s;B[1].y=B[1].c0[1];const done=new Set([1]);for(let k=0;k<4;k++)for(const j of L){const ia=B.indexOf(j.a),ib=B.indexOf(j.b),p=rot(j.a.a,j.ra),q=rot(j.b.a,j.rb);if(done.has(ia)&&!done.has(ib)){j.b.x=j.a.x+p[0]-q[0];j.b.y=j.a.y+p[1]-q[1];done.add(ib)}else if(done.has(ib)&&!done.has(ia)){j.a.x=j.b.x+q[0]-p[0];j.a.y=j.b.y+q[1]-p[1];done.add(ia)}}const l=o.low();for(const b of B)b.y-=l;o.ver++;if(u>=1)o.st='stand';return true}
    if(o.st!=='fall')return false;acc=Math.min(acc+dt,.1);while(acc>=H){acc-=H;sub(tone)}o.ver++;let e=0;for(const b of B)e=Math.max(e,Math.hypot(b.vx,b.vy),Math.abs(b.w)*.12);o.still=e<.06?o.still+dt:0;// 頭と足だけで支える・脚が上がったままの姿で釣り合いかけたら、横たわる向きへゆっくり崩す(断面の2Dでは、奥行きの向きへ崩れることができないので、その代わり)
      if(o.still>.15&&slip<3&&o.t<12){const n=a=>Math.atan2(Math.sin(a),Math.cos(a)),bad=B.some((b,i)=>-b.y>(i===1||i===2?.27:.36));if(bad){slip++;slipT=o.t;mu=.08;lean=isF(v)&&-B[3].y<.2?3:1;flat=n(B[lean].a)<0?-1:1;o.still=0}}
      if(flat&&(o.t>slipT+3||!B.some(b=>-b.y>.22))){flat=0;mu=MU;o.still=0}
      if(o.still>.35||o.t>14){o.st='rest';for(const b of B)b.vx=b.vy=b.w=0}return true};
  o.up=()=>{const n=a=>a-2*Math.PI*Math.round(a/(2*Math.PI)),k=B[1].a-n(B[1].a);for(const b of B)b.a-=k;from={a:B.map(b=>b.a),x:Math.abs(B[1].x)>3?B[1].c0[0]:B[1].x};o.st='up';o.t=0};
  o.settle=tone=>{for(let i=0;i<900&&o.st==='fall';i++)o.step(1/60,tone)};
  // 支える力:limp = 全身の力が抜けた。legs = 脚が体を支えられない(骨折・背骨の損傷)
  o.tone=(limp,legs)=>K.J.map((j,i)=>limp?0:legs&&K.leg.includes(i)?.03:.5);
  return o};
const R0={};M.ragRest=v=>R0[v]||(R0[v]=M.createRagdoll(v));
})(globalThis.M2=globalThis.M2||{});
