// 2D断面の形(単位 m)。x = 表面から奥へ、y = 上から下へ。板は 0≤x≤T, -Hp/2≤y≤Hp/2
// 1Dの結果(深さ・抜けたか・失った質量・直径)から、穴・クレーターの輪郭(閉じた折れ線)を作る
(function(M){'use strict';
const lerp=(a,b,k)=>a+(b-a)*k,cl=(x,a,b)=>Math.min(b,Math.max(a,x));
// m:{T,y,ang(rad),dep,through,crater,kin,comp,D(m),V(m³・1発ぶんの失った体積),sp,split}
M.shapes=function(m){const T=m.T,out=[],V=m.V||0,sin=Math.sin(m.ang||0),cos=Math.max(Math.cos(m.ang||0),.05),tan=sin/cos,rD=m.kin&&!m.comp?(m.D||0)/2:0,dep=m.through?T:Math.min(m.dep>0?m.dep:Math.cbrt(3*V/(2*Math.PI)),T*.97);
  if(dep>0){
    if(m.through||m.kin&&!m.crater&&dep>=rD&&rD>0&&V<=Math.PI*rD*rD*dep*1.5){
      // 通り道:半径 a の筒。体積が弾の直径の筒より大きければ、そのぶん太くする
      const a=Math.max(rD,m.through?Math.sqrt(V/(Math.PI*T/cos)):0,2e-4),e=Math.min(.6*a,.15*T),q=Math.min(1.2*a,.25*T),w=u=>a*(1+(u<e&&(m.through||a<dep/2)?.4*cos*cos*(1-Math.max(u,0)/e)**2:0)+(m.through&&u>T-q?.45*cos*cos*((Math.min(u,T)-(T-q))/q)**2:0));
      const ext=1.5*a*Math.abs(sin)+.05*a+1e-4,u0=-ext,u1=m.through?T+ext:Math.max(dep-a,u0+1e-5),L=[],R=[],K=48;
      for(let i=0;i<=K;i++){const u=lerp(u0,u1,i/K),W=w(u);L.push([u+sin*W,m.y+tan*u-cos*W]);R.push([u-sin*W,m.y+tan*u+cos*W])}
      const tip=[];if(!m.through){const Wt=w(u1);for(let i=1;i<16;i++){const f=-Math.PI/2+Math.PI*i/16+(m.ang||0);tip.push([u1+Math.cos(f)*Wt*(dep-u1)/Wt,m.y+tan*u1+Math.sin(f)*Wt])}}
      out.push({p:L.concat(tip,R.reverse()),a,dep,kind:'channel',tip:[u1,m.y+tan*u1],through:!!m.through,V3:Math.PI*a*a*dep/cos})
    }else{
      // くぼみ・クレーター:半楕円。深さは1Dの深さ、広さは失った体積から((2/3)πb²·深さ)。小さなへこみは弾の先端(球)が当たった広さ
      const c=rD>0?rD*Math.sqrt(1-(1-Math.min(1,dep/rD))**2):0,b=Math.max(c,Math.sqrt(3*V/(2*Math.PI*dep)),2e-4)/(m.kin?Math.min(3,1/Math.sqrt(cos)):1)*(m.kin?Math.min(3,1/cos):1),p=[[-.02*b-1e-4,m.y-b]];
      for(let i=0;i<=40;i++){const f=-Math.PI/2+Math.PI*i/40;p.push([dep*Math.cos(f),m.y+b*Math.sin(f)+.5*Math.min(tan,2)*dep*Math.cos(f)])}
      p.push([-.02*b-1e-4,m.y+b]);out.push({p,a:Math.min(b,Math.max(dep*3,1e-3)),dep,kind:'crater',tip:[dep*.6,m.y+.3*Math.min(tan,2)*dep],through:false,V3:2/3*Math.PI*b*b*dep})}}
  // 裏面の剥離(1Dの Esp から。表の穴とはつながらない深さまで)
  if(m.sp>0&&!m.through&&T-dep>1e-3){const h=Math.min(.55*m.sp,.8*(T-dep)),yb=m.y+tan*T,p=[[T+.02*m.sp+1e-4,yb-m.sp]];for(let i=0;i<=30;i++){const f=-Math.PI/2+Math.PI*i/30;p.push([T-h*Math.cos(f),yb+m.sp*Math.sin(f)])}p.push([T+.02*m.sp+1e-4,yb+m.sp]);out.push({p,a:h,dep:h,kind:'spall',tip:[T-h*.6,yb],through:false,V3:2/3*Math.PI*m.sp*m.sp*h})}
  // 破断:割れ目が断面に届いた(板が上下に分かれる)
  if(m.split){const g=.0016,n=9,A=[],B=[];let s=(Math.round(Math.abs(m.y)*1e4)+7)*9301%233280;for(let i=0;i<=n;i++){s=(s*9301+49297)%233280;const x=lerp(-.002,T+.002,i/n),yy=m.y+tan*x*.3+(s/233280-.5)*.16*T*(i%2?1:-1);A.push([x,yy-g]);B.push([x,yy+g])}out.push({p:A.concat(B.reverse()),a:g*2,dep:T,kind:'crack',tip:[T/2,m.y],through:true,V3:0})}
  for(const h of out){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const[x,y]of h.p){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}h.box=[x0,y0,x1,y1]}
  return out};
M.inside=function(h,x,y){const b=h.box;if(x<b[0]||x>b[2]||y<b[1]||y>b[3])return false;const p=h.p;let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],q=p[j];if((a[1]>y)!==(q[1]>y)&&x<(q[0]-a[0])*(y-a[1])/(q[1]-a[1])+a[0])c=!c}return c};
M.boxDist=(h,x,y)=>{const b=h.box;return Math.hypot(Math.max(b[0]-x,0,x-b[2]),Math.max(b[1]-y,0,y-b[3]))};
M.dist=function(h,x,y){const p=h.p;let d=1e18;for(let i=0,j=p.length-1;i<p.length;j=i++){const ax=p[j][0],ay=p[j][1],ux=p[i][0]-ax,uy=p[i][1]-ay,L=ux*ux+uy*uy,k=L>0?cl(((x-ax)*ux+(y-ay)*uy)/L,0,1):0,ex=x-ax-k*ux,ey=y-ay-k*uy,q=ex*ex+ey*ey;if(q<d)d=q}return Math.sqrt(d)};
})(globalThis.M2=globalThis.M2||{});
