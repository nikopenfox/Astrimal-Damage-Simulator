// 標的の応力波:弾塑性の陽解法FEM(中心差分・3節点三角形・集中質量・平面ひずみ)。変形・割れ・裏面の剥離・ちぎれた塊まで
// 荷重は1Dの結果から作る。穴は最初から開いた形で解き、弾の先端が通る所の壁を順に押していく
(function(M){'use strict';
// 鋼(RHA):ジョンソン・クックの強度と破壊、衝撃の状態方程式(p = K·η/(1−sη)²)。冷えて脆くなった鋼は、小さなひずみ・低い引っ張りで割れる
M.STEEL={E:210e9,nu:.3,rho:7850,A:780e6,B:780e6,n:.106,C:.004,Tm:1793,cv:477,s:1.49,D1:.05,D2:3.44,D3:-2.12,spall:3e9,kf:1,Rt:5e9,tau:.6e9};
M.COLD=Object.assign({},M.STEEL,{spall:1.2e9,kf:.12});
// ev:{y,ang,loads:[{t:'pen',p,tp,a,dep,pass}|{t:'surf',p,tp,a}|{t:'blast',p,tp,a}],own(メッシュの穴がこの攻撃のものか i=>bool),free(検査用:端の吸収と3Dの広がりを切る)}
// pre:前の攻撃までの形 {U:節点の変位, ep:要素の塑性ひずみ, fail:割れた要素, gone:飛んでいった要素}
M.fem=function(ms,ev,mat,pre){mat=mat||M.STEEL;const{E,nu,rho}=mat,mu=E/(2*(1+nu)),K=E/(3*(1-2*nu)),cp=Math.sqrt((K+4/3*mu)/rho),cs=Math.sqrt(mu/rho),co=ms.co,T=ms.T,H2=ms.Hp/2,nn=ms.nn;
  const el=[];for(let e=0;e<ms.nt;e++)if(ms.hole[e]<0&&!(pre&&pre.gone[e]))el.push(e);
  const X=new Float64Array(2*nn);for(let i=0;i<2*nn;i++)X[i]=co[i]+(pre?pre.U[i]:0);const X0=X.slice();
  const n=el.length,I=new Int32Array(3*n),A0=new Float64Array(n),h=new Float64Array(n);
  const geo=q=>{const a=2*I[3*q],b=2*I[3*q+1],c=2*I[3*q+2],S=(X[b]-X[a])*(X[c+1]-X[a+1])-(X[c]-X[a])*(X[b+1]-X[a+1]),L=Math.max(Math.hypot(X[a]-X[b],X[a+1]-X[b+1]),Math.hypot(X[b]-X[c],X[b+1]-X[c+1]),Math.hypot(X[c]-X[a],X[c+1]-X[a+1]));return[S/2,S/L]};
  for(let q=0;q<n;q++){for(let i=0;i<3;i++)I[3*q+i]=ms.tri[3*el[q]+i];let g=geo(q);if(g[0]<0){const b=I[3*q+1];I[3*q+1]=I[3*q+2];I[3*q+2]=b;g=geo(q)}A0[q]=g[0];h[q]=g[1]}
  // 時間の刻み:クーラン条件。つぶれた小さな要素だけは重くして(全体の1%まで)刻みを保つ
  let At=0;for(let q=0;q<n;q++)At+=A0[q];const hs=Float64Array.from(h).sort(),add=H=>{let m=0;for(let q=0;q<n;q++)if(h[q]<H)m+=A0[q]*((H/h[q])**2-1);return m/At};let H=hs[0];for(let i=1;i<=40;i++){const c=hs[Math.min(n-1,Math.floor(n*i/50))];if(add(c)>.01)break;H=Math.max(H,c)}
  const dt0=.42*H/cp,ks=new Float64Array(n),m=new Float64Array(nn);let dt=dt0;for(let q=0;q<n;q++){ks[q]=Math.max(1,H/h[q]);const w=rho*A0[q]/3*ks[q]**2;m[I[3*q]]+=w;m[I[3*q+1]]+=w;m[I[3*q+2]]+=w}
  const v=new Float64Array(2*nn),f=new Float64Array(2*nn),S=new Float64Array(4*n),pr=new Float64Array(n),ep=new Float64Array(n),Te=new Float64Array(n).fill(293),Dm=new Float64Array(n),fail=new Uint8Array(n),J0=new Float64Array(nn),Jn=new Float64Array(nn),ar=new Float64Array(n),cnt=new Int32Array(nn);
  for(let q=0;q<n;q++){if(pre){ep[q]=pre.ep[el[q]];fail[q]=pre.fail[el[q]]?1:0}for(let i=0;i<3;i++){J0[I[3*q+i]]+=A0[q];cnt[I[3*q+i]]++}}
  // 表面の辺。n = 固体の中へ向く向き
  const ed=new Map();for(let q=0;q<n;q++)for(let i=0;i<3;i++){const a=I[3*q+i],b=I[3*q+(i+1)%3],k=a<b?a*nn+b:b*nn+a;if(ed.has(k))ed.delete(k);else ed.set(k,[a,b])}
  const hol=new Map();for(let e=0;e<ms.nt;e++)if(ms.hole[e]>=0)for(let i=0;i<3;i++){const a=ms.tri[3*e+i],b=ms.tri[3*e+(i+1)%3];hol.set(a<b?a*nn+b:b*nn+a,ms.hole[e])}
  const wall=[],face=[],ends=[],open=new Uint8Array(nn);for(const[k,[a,b]]of ed){const x=(co[2*a]+co[2*b])/2,y=(co[2*a+1]+co[2*b+1])/2,dx=co[2*b]-co[2*a],dy=co[2*b+1]-co[2*a+1],L=Math.hypot(dx,dy),o={a,b,x,y,L,nx:-dy/L,ny:dx/L};
    const hi=hol.get(k);if(hi!=null){if(ms.holes[hi].kind!=='spall')open[a]=open[b]=1;if(ev.own(hi))wall.push(o)}else if(x<1e-9){face.push(o);open[a]=open[b]=1}else if(Math.abs(Math.abs(y)-H2)<1e-9)ends.push(o)}
  // 上下の端:車体の板はその先も続いているとして、波を吸い込む(はね返さない)
  const cx=new Float64Array(nn),cy=new Float64Array(nn),end=new Uint8Array(nn);for(const o of ends)for(const i of[o.a,o.b]){end[i]=1;if(!ev.free){cy[i]+=rho*cp*o.L/2;cx[i]+=rho*cs*o.L/2}}
  // 奥行き方向への広がり:2Dの波は r^-½ でしか弱まらない。c/(2r) の減衰を足すと、3Dと同じ r^-1 になる
  const amx=Math.max(.002,...ev.loads.map(l=>l.a)),spr=new Float64Array(nn);if(!ev.free)for(let i=0;i<nn;i++){const y=co[2*i+1]-ev.y-Math.tan(ev.ang||0)*co[2*i],r=Math.hypot(wall.length?0:co[2*i],y);spr[i]=cp/(2*Math.max(r,amx))*m[i]}
  const dx=Math.cos(ev.ang||0),dy=Math.sin(ev.ang||0),rise=1e-6;
  const act=ev.loads.map(l=>{if(l.t==='pen'){const w=wall.length?wall:face.filter(o=>Math.abs(o.y-ev.y)<Math.max(l.a,.002));return{l,s:w}}
    let s=face.filter(o=>Math.abs(o.y-ev.y)<l.a).concat(wall);if(!s.length)s=face.slice().sort((p,q)=>Math.abs(p.y-ev.y)-Math.abs(q.y-ev.y)).slice(0,1);return{l,s}});
  let t=0,ns=0,Jx=0,Jy=0,peak=0,nf=0;
  function load(){for(const{l,s}of act){if(!s.length)continue;let P=l.t==='pen'&&wall.length&&!ev.free?Math.min(l.p,mat.Rt):l.p,fx=0,fy=0,gw=0;
      if(l.t==='blast'){P*=Math.min(1,t/rise)*Math.exp(-2*t/l.tp);if(P<l.p*1e-3)continue}else{if(t>l.tp+rise)continue;P*=Math.min(1,t/rise,Math.max(0,(l.tp+rise-t)/rise))}
      const pen=l.t==='pen',U=pen?Math.max(60,.6*(l.pass?T:l.dep)/l.tp):1,k=Math.min(1,t/l.tp),xf=pen?l.pass?T*k:l.dep*(1-(1-k)*(1-k)):0,w=pen?Math.max(l.a,.002):1;
      for(const o of s){let g=1;if(pen&&wall.length){const z=xf+.3*w-o.x;g=z<=0?0:z<.6*w?z/(.6*w):Math.exp(-(z-.6*w)/(.35*w))}if(!cnt[o.a]||!cnt[o.b])g=0;else if(pen&&g&&!ev.free)g*=Math.min(1,Math.max(0,1-((v[2*o.a]+v[2*o.b])*o.nx+(v[2*o.a+1]+v[2*o.b+1])*o.ny)/2/U));o.g=g;if(!g)continue;const F=P*g*o.L;f[2*o.a]+=F*o.nx/2;f[2*o.a+1]+=F*o.ny/2;f[2*o.b]+=F*o.nx/2;f[2*o.b+1]+=F*o.ny/2;fx+=F*o.nx;fy+=F*o.ny;gw+=g*o.L}
      // 壁は弾の進む速さより速くは押せない(U)。鋭い縁だけが際限なく加速するのを防ぐ
      // 弾が失った運動量のぶん(圧力×弾の太さ)に足りない力は、壁をこする向きの力として入れる(鋼のせん断強度まで)。壁を押す圧力は標的抵抗 Rt(テイト式)まで
      if(pen&&gw>0){const R=P*2*l.a;let ax=R*dx-fx,ay=R*dy-fy;const c0=Math.min(1,mat.tau*gw/Math.max(Math.hypot(ax,ay),1));ax*=c0;ay*=c0;for(const o of s)if(o.g){const c=o.g*o.L/gw/2*(ev.free?1:Math.min(1,Math.max(0,1-((v[2*o.a]+v[2*o.b])*dx+(v[2*o.a+1]+v[2*o.b+1])*dy)/2/U)));f[2*o.a]+=ax*c;f[2*o.a+1]+=ay*c;f[2*o.b]+=ax*c;f[2*o.b+1]+=ay*c}fx+=ax;fy+=ay}
      Jx+=fx*dt;Jy+=fy*dt}}
  // 1Dが「抜けていない」なら、表から裏まで割れ目をつなげない:節点の印(1 表・穴の側、2 裏)が両方つく要素は割らない
  const side=new Uint8Array(nn),par=new Int32Array(nn),hide=new Uint8Array(n);for(let i=0;i<nn;i++){par[i]=i;side[i]=(open[i]?1:0)|(co[2*i]>T-1e-9?2:0)}
  const root=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i},join=q=>{const a=root(I[3*q]),b=root(I[3*q+1]),c=root(I[3*q+2]),w=side[a]|side[b]|side[c];if(w===3&&!ev.pass)return false;par[b]=a;par[c]=a;side[a]=w;return true};
  const crack=q=>{if(!join(q)){Dm[q]=0;return false}fail[q]=1;nf++;return true};
  const ln=Math.log,VM2=1500**2;for(let q=0;q<n;q++)if(fail[q])join(q);
  function step(){f.fill(0);load();Jn.fill(0);let hm=1e9;
    for(let q=0;q<n;q++){const j=3*q,a=2*I[j],b=2*I[j+1],c=2*I[j+2],w=.5*((X[b]-X[a])*(X[c+1]-X[a+1])-(X[c]-X[a])*(X[b+1]-X[a+1]));ar[q]=w;Jn[I[j]]+=w;Jn[I[j+1]]+=w;Jn[I[j+2]]+=w}
    for(let q=0;q<n;q++){if(fail[q]===2)continue;const j=3*q,ia=I[j],ib=I[j+1],ic=I[j+2],a=2*ia,b=2*ib,c=2*ic,w=ar[q];if(w<.2*A0[q]||ep[q]>4){if(!fail[q]&&!join(q))hide[q]=1;fail[q]=2;nf++;cnt[ia]--;cnt[ib]--;cnt[ic]--;continue}
      const i2=.5/w,b0=(X[b+1]-X[c+1])*i2,c0=(X[c]-X[b])*i2,b1=(X[c+1]-X[a+1])*i2,c1=(X[a]-X[c])*i2,b2=(X[a+1]-X[b+1])*i2,c2=(X[b]-X[a])*i2;
      const ex=b0*v[a]+b1*v[b]+b2*v[c],ey=c0*v[a+1]+c1*v[b+1]+c2*v[c+1],gu=c0*v[a]+c1*v[b]+c2*v[c],gv=b0*v[a+1]+b1*v[b+1]+b2*v[c+1],dv=ex+ey,om=.5*(gu-gv)*dt,G2=2*mu*dt,k=4*q,hq=h[q]*Math.sqrt(w/A0[q]);
      // 体積は節点でならした値を使う(3節点要素が塑性で固くなりすぎるのを防ぐ)
      const Jv=(Jn[ia]/J0[ia]+Jn[ib]/J0[ib]+Jn[ic]/J0[ic])/3,et=1-1/Math.max(1/Jv,.2);let p=et>0?K*Math.min(et,.6)/(1-mat.s*Math.min(et,.6)*.999)**2:K*et;
      let sx=S[k],sy=S[k+1],sz=S[k+2],sh=S[k+3];const rx=2*sh*om,rs=(sy-sx)*om;sx+=G2*(ex-dv/3)+rx;sy+=G2*(ey-dv/3)-rx;sz-=G2*dv/3;sh+=mu*dt*(gu+gv)+rs;
      if(fail[q]){sx=sy=sz=sh=0;if(p<0)p=0}else{
        const se=Math.sqrt(1.5*(sx*sx+sy*sy+sz*sz+2*sh*sh)),Ts=Math.min(1,Math.max(0,(Te[q]-293)/(mat.Tm-293)));if(se>5e8){const e0=ep[q],rate=Math.sqrt(2/3*(ex*ex+ey*ey+.5*(gu+gv)**2))+1,sr=1+mat.C*ln(Math.max(1,rate)),Y=(mat.A+(e0>1e-9?mat.B*Math.pow(e0,mat.n):0))*sr*(1-Ts);
          if(se>Y){const de=(se-Y)/(3*mu),r=Y/se;sx*=r;sy*=r;sz*=r;sh*=r;ep[q]=e0+de;Te[q]+=.9*Y*de/(rho*mat.cv);const tr=-p/Math.max(Y,1e6);if(tr>-1.5)Dm[q]+=de/(Math.max(.02,mat.D1+mat.D2*Math.exp(mat.D3*Math.min(tr,3)))*(1+.61*Ts)*mat.kf)}}
        // 引っ張りの最大主応力が剥離の強さを超えたら割れる(スポール・脆い割れ)
        const s1=(sx+sy)/2+Math.sqrt(((sx-sy)/2)**2+sh*sh)-p;if((s1>mat.spall||Dm[q]>=1)&&crack(q)){sx=sy=sz=sh=0;if(p<0)p=0}}
      S[k]=sx;S[k+1]=sy;S[k+2]=sz;S[k+3]=sh;pr[q]=p;const vq=dv<0?rho*hq*(.15*cp*dv-2*hq*dv*dv):.06*rho*cp*hq*dv,XX=(sx-p+vq)*w,YY=(sy-p+vq)*w,Z=sh*w;
      const hc=hq*ks[q];if(hc<hm)hm=hc;
      f[a]-=b0*XX+c0*Z;f[a+1]-=c0*YY+b0*Z;f[b]-=b1*XX+c1*Z;f[b+1]-=c1*YY+b1*Z;f[c]-=b2*XX+c2*Z;f[c+1]-=c2*YY+b2*Z}
    for(let i=0;i<nn;i++)if(cnt[i]>0){const j=2*i,p=dt/m[i];v[j]=(v[j]+p*f[j])/(1+p*(cx[i]+spr[i]));v[j+1]=(v[j+1]+p*f[j+1])/(1+p*(cy[i]+spr[i]));if(!ev.free){const q=v[j]*v[j]+v[j+1]*v[j+1];if(q>VM2){const c=Math.sqrt(VM2/q);v[j]*=c;v[j+1]*=c}}X[j]+=dt*v[j];X[j+1]+=dt*v[j+1]}
    t+=dt;dt=Math.max(.35*dt0,Math.min(dt0,.42*hm/cp));if(++ns%25===0&&nf!==nfSeen)split()}
  // 割れ目で囲まれて、板から離れた塊を見つける(つながっている部分 = 割れていない要素が辺を共有)
  let nfSeen=pre?-1:0;const chunks=[],loose=new Int16Array(n).fill(-1);nf=pre?fail.reduce((a,x)=>a+(x?1:0),0):0;const nb=new Int32Array(3*n).fill(-1);{const M2=new Map();for(let q=0;q<n;q++)for(let i=0;i<3;i++){const a=I[3*q+i],b=I[3*q+(i+1)%3],k=a<b?a*nn+b:b*nn+a,o=M2.get(k);if(o==null)M2.set(k,3*q+i);else{nb[3*q+i]=Math.floor(o/3);nb[o]=q}}}
  function split(){nfSeen=nf;const lab=new Int32Array(n).fill(-1);for(let s=0;s<n;s++){if(lab[s]>=0||fail[s]||loose[s]>=0)continue;const st=[s],L=[];lab[s]=s;let fix=false,op=false,A=0;while(st.length){const q=st.pop();L.push(q);A+=A0[q];for(let i=0;i<3;i++){const k=I[3*q+i];if(end[k])fix=true;if(open[k]&&co[2*k]>1e-9)op=true;const r=nb[3*q+i];if(r>=0&&lab[r]<0&&!fail[r]&&loose[r]<0){lab[r]=s;st.push(r)}}}
      // 1Dが「抜けていない」なら、穴の底までつながる塊は外さない(2Dだけで貫通させない)
      if(fix||L.length<3||A<2e-6||!ev.pass&&op)continue;let mx=0,my=0,mm=0,front=0;for(const q of L)for(let i=0;i<3;i++){const k=I[3*q+i];mx+=v[2*k]*A0[q];my+=v[2*k+1]*A0[q];mm+=A0[q];if(co[2*k]<1e-9)front=1}const c={els:L.map(q=>el[q]),q:L,v:[mx/mm,my/mm],A,t,front};chunks.push(c);for(const q of L){loose[q]=chunks.length-1;for(let i=0;i<3;i++)spr[I[3*q+i]]=0}}}
  // この攻撃の穴の壁:1Dの深さ・太さより広がらないように、壁が外へ動いたぶんは形から引く(縁のめくれ・板のふくらみは残す)
  const wn=new Map();for(const o of wall)for(const i of[o.a,o.b]){const c=wn.get(i)||[0,0];c[0]+=o.nx*o.L;c[1]+=o.ny*o.L;wn.set(i,c)}const fixL=[];if(wn.size){const W=[...wn].map(([i,c])=>{const L=Math.hypot(c[0],c[1])||1;return[i,c[0]/L,c[1]/L]}),aw=Math.max(.002,Math.min(.03,ev.loads[0].a));for(let i=0;i<nn;i++)if(m[i]>0){let bd=1e9,bj=null;for(const w of W){const d=(co[2*w[0]]-co[2*i])**2+(co[2*w[0]+1]-co[2*i+1])**2;if(d<bd){bd=d;bj=w}}const g=Math.exp(-bd/(aw*aw));if(g>.01)fixL.push([i,bj,g])}}
  // 前の攻撃からの合計の変位(表示・保存用)
  function disp(){const U=new Float64Array(2*nn),du=(i,c)=>X[2*i+c]-X0[2*i+c];for(let i=0;i<nn;i++)if(m[i]>0){U[2*i]=X[2*i]-co[2*i];U[2*i+1]=X[2*i+1]-co[2*i+1]}
    for(const[i,w,g]of fixL){const d=du(w[0],0)*w[1]+du(w[0],1)*w[2];if(d>0){U[2*i]-=d*w[1]*g;U[2*i+1]-=d*w[2]*g}}return U}
  // 要素ごとの値(節点でならす)。sm 平均応力(引っ張りが+)、vm ミーゼス応力
  const N1=new Float64Array(nn),N2=new Float64Array(nn),sm=new Float32Array(ms.nt),vm=new Float32Array(ms.nt),epE=new Float32Array(ms.nt),fE=new Uint8Array(ms.nt),gone=new Uint8Array(ms.nt);if(pre)gone.set(pre.gone);
  function snap(){N1.fill(0);N2.fill(0);for(let q=0;q<n;q++){if(fail[q]===2)continue;const k=4*q,b=Math.sqrt(1.5*(S[k]**2+S[k+1]**2+S[k+2]**2+2*S[k+3]**2));for(let i=0;i<3;i++){const j=I[3*q+i];N1[j]-=pr[q]*A0[q];N2[j]+=b*A0[q]}}
    peak=0;for(let q=0;q<n;q++){let a=0,b=0;for(let i=0;i<3;i++){const k=I[3*q+i];a+=N1[k]/J0[k];b+=N2[k]/J0[k]}const e=el[q];sm[e]=a/3;vm[e]=b/3;epE[e]=ep[q];fE[e]=hide[q]?0:fail[q];if(b/3>peak)peak=b/3}for(const c of chunks)for(const e of c.els)gone[e]=1;return{sm,vm,peak,U:disp(),ep:epE,fail:fE,gone,chunks}}
  const mom=()=>{let a=0,b=0;for(let i=0;i<nn;i++){a+=m[i]*v[2*i];b+=m[i]*v[2*i+1]}return[a,b]};
  return{step,snap,mom,dt:dt0,cp,n,v,X,added:add(H),get t(){return t},get nf(){return nf},get J(){return[Jx,Jy]}}};
// 分割し直したとき、前の形(変位・塑性ひずみ・割れ)を新しいメッシュへ写す
M.carry=function(b,ms){const o=b.ms,U=new Float64Array(2*ms.nn),ep=new Float32Array(ms.nt),fail=new Uint8Array(ms.nt),gone=new Uint8Array(ms.nt),c=.01,G=new Map(),co=o.co,t=o.tri;
  // 穴の中の節点の変位は、まわりからならして埋める
  const V=b.U.slice(),sol=new Uint8Array(o.nn);for(let e=0;e<o.nt;e++)if(o.hole[e]<0)for(let i=0;i<3;i++)sol[t[3*e+i]]=1;for(let k=0;k<25;k++){const s=new Float64Array(2*o.nn),w=new Float64Array(o.nn);for(let e=0;e<o.nt;e++)if(o.hole[e]>=0)for(let i=0;i<3;i++){const p=t[3*e+i],q=t[3*e+(i+1)%3];s[2*p]+=V[2*q];s[2*p+1]+=V[2*q+1];w[p]++;s[2*q]+=V[2*p];s[2*q+1]+=V[2*p+1];w[q]++}for(let i=0;i<o.nn;i++)if(!sol[i]&&w[i]){V[2*i]=s[2*i]/w[i];V[2*i+1]=s[2*i+1]/w[i]}}
  const key=(i,j)=>i*10007+j;for(let e=0;e<o.nt;e++){const p=[0,1,2].map(i=>2*t[3*e+i]),xs=p.map(i=>co[i]),ys=p.map(i=>co[i+1]);for(let i=Math.floor(Math.min(...xs)/c);i<=Math.floor(Math.max(...xs)/c);i++)for(let j=Math.floor(Math.min(...ys)/c);j<=Math.floor(Math.max(...ys)/c);j++){const k=key(i,j);let L=G.get(k);if(!L)G.set(k,L=[]);L.push(e)}}
  const at=(x,y)=>{const L=G.get(key(Math.floor(x/c),Math.floor(y/c)));let be=-1,bw=null,bm=-1e9;if(L)for(const e of L){const a=2*t[3*e],b=2*t[3*e+1],d=2*t[3*e+2],D=(co[b]-co[a])*(co[d+1]-co[a+1])-(co[d]-co[a])*(co[b+1]-co[a+1]),u=((x-co[a])*(co[d+1]-co[a+1])-(co[d]-co[a])*(y-co[a+1]))/D,v=((co[b]-co[a])*(y-co[a+1])-(x-co[a])*(co[b+1]-co[a+1]))/D,m=Math.min(u,v,1-u-v);if(m>bm){bm=m;be=e;bw=[1-u-v,u,v];if(m>=-1e-9)break}}return[be,bw]};
  for(let i=0;i<ms.nn;i++){const[e,w]=at(ms.co[2*i],ms.co[2*i+1]);if(e>=0)for(let k=0;k<3;k++){const q=t[3*e+k];U[2*i]+=w[k]*V[2*q];U[2*i+1]+=w[k]*V[2*q+1]}}
  for(let e=0;e<ms.nt;e++)if(ms.hole[e]<0){const[q]=at(ms.cx[e],ms.cy[e]);if(q>=0){ep[e]=b.ep[q];fail[e]=b.fail[q];gone[e]=b.gone[q]}}return{ms,U,ep,fail,gone}};
// 1Dの値から荷重。弾:圧力 = 失った運動量 ÷ (時間 × 断面積)、時間 = 通り道 ÷ 平均の速さ
M.penLoad=function(o){// {m,v,vout,a,dep(板に垂直な深さ),ang,pass}
  const L=o.dep/Math.max(Math.cos(o.ang),.05),tp=2*L/(o.v+o.vout),p=o.m*(o.v-o.vout)/(tp*Math.PI*o.a*o.a);return{t:'pen',p:Math.min(p,1e11),tp,a:o.a,dep:o.dep,pass:!!o.pass}};
// 掘れなかった弾:接触面を衝撃の応力で押し、運動量を使い切るまで
M.touchLoad=o=>{const p=Math.min(o.P,1e11);return{t:'surf',p,tp:Math.min(1e-3,Math.max(1e-6,o.m*o.v/(p*Math.PI*o.a*o.a))),a:o.a}};
// 爆発(仮):火薬の表面で 20 GPa、距離の3乗で下がる
M.blastLoad=(W,r)=>{const rc=Math.cbrt(3*W/(4*Math.PI*1630)),R=Math.max(r,rc);return{t:'blast',p:2e10*(rc/R)**3,tp:2*rc/6900*(R/rc),a:1.2*R}};
M.waveWin=ev=>Math.min(5e-4,Math.max(1.2e-4,1.5*Math.max(...ev.loads.map(l=>Math.min(l.tp,4e-4)))+4e-5));
})(globalThis.M2=globalThis.M2||{});
