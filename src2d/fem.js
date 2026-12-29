// 標的の応力波:弾性の陽解法FEM(中心差分・3節点三角形・集中質量・平面ひずみ)。塑性と破壊はまだない
// 荷重は1Dの結果から作る。穴は最初から開いた形で解き、弾の先端が通る所の壁を順に押していく
(function(M){'use strict';
M.STEEL={E:210e9,nu:.3,rho:7850,Y:1e9};
// ev:{y,ang,loads:[{t:'pen',p,tp,a,dep,pass}|{t:'surf',p,tp,a}|{t:'blast',p,tp,a}],own(メッシュの穴がこの攻撃のものか i=>bool)}
M.fem=function(ms,ev,mat){mat=mat||M.STEEL;const{E,nu,rho}=mat,la=E*nu/((1+nu)*(1-2*nu)),mu=E/(2*(1+nu)),cp=Math.sqrt((la+2*mu)/rho),cs=Math.sqrt(mu/rho),co=ms.co,T=ms.T,H2=ms.Hp/2,nn=ms.nn;
  const el=[];for(let e=0;e<ms.nt;e++)if(ms.hole[e]<0)el.push(e);const n=el.length,I=new Int32Array(3*n),B=new Float64Array(6*n),A=new Float64Array(n),h=new Float64Array(n);
  for(let q=0;q<n;q++){let[a,b,c]=[0,1,2].map(i=>ms.tri[3*el[q]+i]);const D=(co[2*b]-co[2*a])*(co[2*c+1]-co[2*a+1])-(co[2*c]-co[2*a])*(co[2*b+1]-co[2*a+1]);if(D<0)[b,c]=[c,b];const S=Math.abs(D);I[3*q]=a;I[3*q+1]=b;I[3*q+2]=c;A[q]=S/2;
    const x=[co[2*a],co[2*b],co[2*c]],y=[co[2*a+1],co[2*b+1],co[2*c+1]];let L=0;for(let i=0;i<3;i++){const j=(i+1)%3,k=(i+2)%3;B[6*q+2*i]=(y[j]-y[k])/S;B[6*q+2*i+1]=(x[k]-x[j])/S;L=Math.max(L,Math.hypot(x[j]-x[k],y[j]-y[k]))}h[q]=S/L}
  // 時間の刻み:クーラン条件。つぶれた小さな要素だけは重くして(全体の1%まで)刻みを保つ
  let At=0;for(let q=0;q<n;q++)At+=A[q];const hs=Float64Array.from(h).sort(),add=H=>{let m=0;for(let q=0;q<n;q++)if(h[q]<H)m+=A[q]*((H/h[q])**2-1);return m/At};let H=hs[0];for(let i=1;i<=40;i++){const c=hs[Math.min(n-1,Math.floor(n*i/50))];if(add(c)>.01)break;H=Math.max(H,c)}
  const dt=.5*H/cp,m=new Float64Array(nn);for(let q=0;q<n;q++){const w=rho*A[q]/3*Math.max(1,(H/h[q])**2);m[I[3*q]]+=w;m[I[3*q+1]]+=w;m[I[3*q+2]]+=w}
  const u=new Float64Array(2*nn),v=new Float64Array(2*nn),f=new Float64Array(2*nn),S=new Float64Array(3*n),lm=la+2*mu;
  // 表面の辺。n = 固体の中へ向く向き
  const ed=new Map();for(let q=0;q<n;q++)for(let i=0;i<3;i++){const a=I[3*q+i],b=I[3*q+(i+1)%3],k=a<b?a*nn+b:b*nn+a;if(ed.has(k))ed.delete(k);else ed.set(k,[a,b])}
  const hol=new Map();for(let e=0;e<ms.nt;e++)if(ms.hole[e]>=0)for(let i=0;i<3;i++){const a=ms.tri[3*e+i],b=ms.tri[3*e+(i+1)%3];hol.set(a<b?a*nn+b:b*nn+a,ms.hole[e])}
  const wall=[],face=[],ends=[];for(const[k,[a,b]]of ed){const x=(co[2*a]+co[2*b])/2,y=(co[2*a+1]+co[2*b+1])/2,dx=co[2*b]-co[2*a],dy=co[2*b+1]-co[2*a+1],L=Math.hypot(dx,dy),o={a,b,x,y,L,nx:-dy/L,ny:dx/L};
    const hi=hol.get(k);if(hi!=null){if(ev.own(hi))wall.push(o)}else if(x<1e-9)face.push(o);else if(Math.abs(Math.abs(y)-H2)<1e-9)ends.push(o)}
  // 上下の端:車体の板はその先も続いているとして、波を吸い込む(はね返さない)
  const cx=new Float64Array(nn),cy=new Float64Array(nn);if(!ev.free)for(const o of ends)for(const i of[o.a,o.b]){cy[i]+=rho*cp*o.L/2;cx[i]+=rho*cs*o.L/2}
  const dx=Math.cos(ev.ang||0),dy=Math.sin(ev.ang||0),rise=1e-6;
  const act=ev.loads.map(l=>{if(l.t==='pen'){const w=wall.length?wall:face.filter(o=>Math.abs(o.y-ev.y)<Math.max(l.a,.002));return{l,s:w}}
    let s=face.filter(o=>Math.abs(o.y-ev.y)<l.a).concat(wall);if(!s.length)s=face.slice().sort((p,q)=>Math.abs(p.y-ev.y)-Math.abs(q.y-ev.y)).slice(0,1);return{l,s}});
  let t=0,Jx=0,Jy=0,peak=0;
  function load(){for(const{l,s}of act){if(!s.length)continue;let P=l.p,fx=0,fy=0,gw=0;
      if(l.t==='blast'){P*=Math.min(1,t/rise)*Math.exp(-2*t/l.tp);if(P<l.p*1e-3)continue}else{if(t>l.tp+rise)continue;P*=Math.min(1,t/rise,Math.max(0,(l.tp+rise-t)/rise))}
      const pen=l.t==='pen',k=Math.min(1,t/l.tp),xf=pen?l.pass?T*k:l.dep*(1-(1-k)*(1-k)):0,w=pen?Math.max(l.a,.002):1;
      for(const o of s){let g=1;if(pen&&wall.length){const z=xf+.3*w-o.x;g=z<=0?0:z<.6*w?z/(.6*w):Math.exp(-(z-.6*w)/w)}o.g=g;if(!g)continue;const F=P*g*o.L;f[2*o.a]+=F*o.nx/2;f[2*o.a+1]+=F*o.ny/2;f[2*o.b]+=F*o.nx/2;f[2*o.b+1]+=F*o.ny/2;fx+=F*o.nx;fy+=F*o.ny;gw+=g*o.L}
      // 弾が失った運動量のぶん(圧力×弾の太さ)に足りない力は、壁をこする向きの力として入れる
      if(pen&&gw>0){const R=P*2*l.a,ax=R*dx-fx,ay=R*dy-fy;for(const o of s)if(o.g){const c=o.g*o.L/gw/2;f[2*o.a]+=ax*c;f[2*o.a+1]+=ay*c;f[2*o.b]+=ax*c;f[2*o.b+1]+=ay*c}fx=R*dx;fy=R*dy}
      Jx+=fx*dt;Jy+=fy*dt}}
  function step(){f.fill(0);load();
    for(let q=0;q<n;q++){const a=2*I[3*q],b=2*I[3*q+1],c=2*I[3*q+2],j=6*q,b0=B[j],c0=B[j+1],b1=B[j+2],c1=B[j+3],b2=B[j+4],c2=B[j+5];
      const ex=b0*u[a]+b1*u[b]+b2*u[c],ey=c0*u[a+1]+c1*u[b+1]+c2*u[c+1],gx=c0*u[a]+c1*u[b]+c2*u[c]+b0*u[a+1]+b1*u[b+1]+b2*u[c+1],dv=b0*v[a]+b1*v[b]+b2*v[c]+c0*v[a+1]+c1*v[b+1]+c2*v[c+1];
      const vq=.12*rho*cp*h[q]*dv,sx=lm*ex+la*ey,sy=lm*ey+la*ex,sxy=mu*gx,w=A[q],X=(sx+vq)*w,Y=(sy+vq)*w,Z=sxy*w;S[3*q]=sx;S[3*q+1]=sy;S[3*q+2]=sxy;
      f[a]-=b0*X+c0*Z;f[a+1]-=c0*Y+b0*Z;f[b]-=b1*X+c1*Z;f[b+1]-=c1*Y+b1*Z;f[c]-=b2*X+c2*Z;f[c+1]-=c2*Y+b2*Z}
    for(let i=0;i<nn;i++)if(m[i]>0){const j=2*i,p=dt/m[i];v[j]=(v[j]+p*f[j])/(1+p*cx[i]);v[j+1]=(v[j+1]+p*f[j+1])/(1+p*cy[i]);u[j]+=dt*v[j];u[j+1]+=dt*v[j+1]}t+=dt}
  // 要素ごとの値(節点でならす)。sm 平均応力(引っ張りが+)、vm ミーゼス応力
  const N1=new Float64Array(nn),N2=new Float64Array(nn),Nw=new Float64Array(nn),sm=new Float32Array(ms.nt),vm=new Float32Array(ms.nt);for(let q=0;q<n;q++)for(let i=0;i<3;i++)Nw[I[3*q+i]]+=A[q];
  function snap(){N1.fill(0);N2.fill(0);for(let q=0;q<n;q++){const x=S[3*q],y=S[3*q+1],s=S[3*q+2],z=nu*(x+y),a=(x+y+z)/3,b=Math.sqrt(.5*((x-y)**2+(y-z)**2+(z-x)**2)+3*s*s);for(let i=0;i<3;i++){const k=I[3*q+i];N1[k]+=a*A[q];N2[k]+=b*A[q]}}
    peak=0;for(let q=0;q<n;q++){let a=0,b=0;for(let i=0;i<3;i++){const k=I[3*q+i];a+=N1[k]/Nw[k];b+=N2[k]/Nw[k]}sm[el[q]]=a/3;vm[el[q]]=b/3;if(b/3>peak)peak=b/3}return{sm,vm,peak}}
  const mom=()=>{let a=0,b=0;for(let i=0;i<nn;i++){a+=m[i]*v[2*i];b+=m[i]*v[2*i+1]}return[a,b]};
  return{step,snap,mom,dt,cp,n,u,v,added:add(H),get t(){return t},get J(){return[Jx,Jy]}}};
// 1Dの値から荷重。弾:圧力 = 失った運動量 ÷ (時間 × 断面積)、時間 = 通り道 ÷ 平均の速さ
M.penLoad=function(o){// {m,v,vout,a,dep(板に垂直な深さ),ang,pass}
  const L=o.dep/Math.max(Math.cos(o.ang),.05),tp=2*L/(o.v+o.vout),p=o.m*(o.v-o.vout)/(tp*Math.PI*o.a*o.a);return{t:'pen',p:Math.min(p,1e11),tp,a:o.a,dep:o.dep,pass:!!o.pass}};
// 掘れなかった弾:接触面を衝撃の応力で押し、運動量を使い切るまで
M.touchLoad=o=>{const p=Math.min(o.P,1e11);return{t:'surf',p,tp:Math.min(1e-3,Math.max(1e-6,o.m*o.v/(p*Math.PI*o.a*o.a))),a:o.a}};
// 爆発(仮):火薬の表面で 20 GPa、距離の3乗で下がる
M.blastLoad=(W,r)=>{const rc=Math.cbrt(3*W/(4*Math.PI*1630)),R=Math.max(r,rc);return{t:'blast',p:2e10*(rc/R)**3,tp:2*rc/6900*(R/rc),a:1.2*R}};
M.waveWin=ev=>Math.min(5e-4,Math.max(1.2e-4,1.5*Math.max(...ev.loads.map(l=>Math.min(l.tp,4e-4)))+4e-5));
})(globalThis.M2=globalThis.M2||{});
