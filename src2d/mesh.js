// 三角形メッシュ:細かさの場 h(x,y) に合わせて節点を四分木で置き、穴の輪郭には節点を並べてからドロネー分割する
(function(M){'use strict';
const HMAX=.01,GROW=.28,MAXTRI=7000;
M.mesh=function(o){// o:{T,Hp,holes:[shape],aim:{y,tan,h}}
  let k=o.k0||1,m;for(let i=0;i<8;i++){m=build(o,k);m.k=k;if(m.nt<=MAXTRI)break;k*=Math.max(1.15,Math.sqrt(m.nt/MAXTRI))}return m};
function build(o,k){const T=o.T,H2=o.Hp/2,thin=T/3.5,hs=o.holes,hh=hs.map(h=>Math.min(HMAX,Math.max(3e-4,h.kind==='crack'?.0035:h.a/3.2)*k)),am=o.aim,
  // 穴の底と裏面のあいだが薄いところは、その厚さに合わせて細かくする
  tips=hs.filter(h=>!h.through&&h.kind!=='spall'&&T-h.dep<.045).map(h=>[h.box[2],h.p.reduce((a,q)=>q[0]>a[0]?q:a)[1],Math.max(8e-4,(T-h.dep)*.55)*k]);
  const size=(x,y)=>{let h=thin<HMAX?Math.min(HMAX,Math.max(thin,.003)*k+.04*Math.abs(y-(am?am.y:0))):HMAX;if(am){const d=Math.abs(y-am.y-am.tan*x);h=Math.min(h,am.h*k+GROW*d)}
    for(let i=0;i<hs.length;i++){let v=hh[i]+GROW*M.boxDist(hs[i],x,y);if(v<h){v=hh[i]+GROW*M.dist(hs[i],x,y);if(v<h)h=v}}for(const t of tips)h=Math.min(h,t[2]+GROW*Math.hypot(x-t[0],y-t[1]));return h};
  const X=[],Y=[],fix=[],cs=HMAX/2,G=new Map(),key=(i,j)=>i*100003+j;
  // 近すぎる節点は置かない(f:許す間隔。細かさ h の何倍か)
  const add=(x,y,f,fx)=>{const h=size(x,y),r=f*h,r2=r*r,i0=Math.floor((x-r)/cs),i1=Math.floor((x+r)/cs),j0=Math.floor((y-r)/cs),j1=Math.floor((y+r)/cs);
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const c=G.get(key(i,j));if(c)for(const n of c){const a=X[n]-x,b=Y[n]-y;if(a*a+b*b<r2)return false}}
    const q=key(Math.floor(x/cs),Math.floor(y/cs));let c=G.get(q);if(!c)G.set(q,c=[]);c.push(X.length);X.push(x);Y.push(y);fix.push(fx);return true};
  const inP=(x,y)=>x>=-1e-12&&x<=T+1e-12&&y>=-H2-1e-12&&y<=H2+1e-12,snap=(x,y)=>[Math.abs(x)<1e-9?0:Math.abs(x-T)<1e-9?T:x,Math.abs(y-H2)<1e-9?H2:Math.abs(y+H2)<1e-9?-H2:y];
  for(const[x,y]of[[0,-H2],[T,-H2],[T,H2],[0,H2]])add(x,y,0,1);
  // 輪郭が板の面を横切る点と、いちばん深い点
  hs.forEach(h=>{const p=h.p;let deep=null;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[j],b=p[i];for(const[ax,v]of[[0,0],[0,T],[1,-H2],[1,H2]])if((a[ax]-v)*(b[ax]-v)<0){const t=(v-a[ax])/(b[ax]-a[ax]),q=snap(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);if(inP(q[0],q[1]))add(q[0],q[1],.25,1)}
      if(!h.through&&h.kind!=='spall'&&(!deep||b[0]>deep[0]))deep=b}if(deep&&inP(deep[0],deep[1]))add(deep[0],deep[1],.25,1)});
  // 輪郭に沿った点
  hs.forEach((h,n)=>{const p=h.p;let acc=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);let s=acc;for(;s<L;){const x=a[0]+(b[0]-a[0])*s/L,y=a[1]+(b[1]-a[1])*s/L;if(x>0&&x<T&&Math.abs(y)<H2){let cut=false;for(let q=0;q<n&&!cut;q++)cut=M.inside(hs[q],x,y)&&M.dist(hs[q],x,y)>.3*hh[q];if(!cut)add(x,y,.36,1)}s+=Math.min(hh[n],size(x,y))*.6}acc=s-L}});
  // 板のふち
  for(const x of[0,T])for(let y=-H2;y<H2;){add(x,y,.62,2);y+=size(x,y)*.5}
  for(const y of[-H2,H2])for(let x=0;x<T;){add(x,y,.62,3);x+=size(x,y)*.5}
  // 中:四分木
  const quad=(x,y,s)=>{const h=size(x,y);if(s>h*1.05){const q=s/4;quad(x-q,y-q,s/2);quad(x+q,y-q,s/2);quad(x-q,y+q,s/2);quad(x+q,y+q,s/2)}else if(x>.35*h&&x<T-.35*h&&Math.abs(y)<H2-.35*h)add(x,y,.62,0)};
  const S=T/Math.ceil(T/.05),ny=Math.ceil(o.Hp/S);for(let i=0;i<Math.round(T/S);i++)for(let j=0;j<ny;j++)quad((i+.5)*S,-H2+(j+.5)*o.Hp/ny,S);
  const n=X.length,co=new Float64Array(2*n);for(let i=0;i<n;i++){co[2*i]=X[i];co[2*i+1]=Y[i]}
  let D=new Delaunator(co);const sx=new Float64Array(n),sy=new Float64Array(n),sc=new Float64Array(n);
  // 節点を隣の平均へ寄せて、つぶれた三角形を減らす(ふちと輪郭の点は動かさない)
  for(let it=0;it<4;it++){sx.fill(0);sy.fill(0);sc.fill(0);const t=D.triangles;for(let e=0;e<t.length;e++){const a=t[e],b=t[e%3===2?e-2:e+1];sx[a]+=co[2*b];sy[a]+=co[2*b+1];sc[a]++;sx[b]+=co[2*a];sy[b]+=co[2*a+1];sc[b]++}
    for(let i=0;i<n;i++)if(!fix[i]&&sc[i]){co[2*i]=sx[i]/sc[i];co[2*i+1]=sy[i]/sc[i]}D=new Delaunator(co)}
  // 面積のない三角形(ふちの一直線)を除き、穴の番号を付ける
  const t=D.triangles,tri=[],hole=[],cx=[],cy=[],ar=[];for(let e=0;e<t.length;e+=3){const a=t[e],b=t[e+1],c=t[e+2],A=Math.abs((co[2*b]-co[2*a])*(co[2*c+1]-co[2*a+1])-(co[2*c]-co[2*a])*(co[2*b+1]-co[2*a+1]))/2;if(A<1e-12)continue;
    const x=(co[2*a]+co[2*b]+co[2*c])/3,y=(co[2*a+1]+co[2*b+1]+co[2*c+1])/3;let q=-1;for(let i=0;i<hs.length;i++)if(M.inside(hs[i],x,y)){q=i;break}tri.push(a,b,c);hole.push(q);cx.push(x);cy.push(y);ar.push(A)}
  return{co,tri:Uint32Array.from(tri),nt:hole.length,nn:n,hole:Int16Array.from(hole),cx:Float64Array.from(cx),cy:Float64Array.from(cy),area:Float64Array.from(ar),T,Hp:o.Hp,holes:hs}}
})(globalThis.M2=globalThis.M2||{});
