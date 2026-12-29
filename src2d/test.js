// node src2d/test.js:形とメッシュが1Dの深さ・抜けたかと合うことを確かめる
globalThis.Delaunator=require('./vendor/delaunator.min.js');require('./geom.js');require('./mesh.js');const M=globalThis.M2;let bad=0,n=0,mx=0,mn=9e9,wa=90,tm=0;
const T=.1,Hp=1;
for(const D of[.0055,.009,.0127,.03,.088,.155,.46])for(const ang of[0,30,60])for(const dep of[.001,.004,.0124,.03,.08,.097,.1])for(const kd of['kin','crater','surf'])for(const y of[0,.3]){
  const th=dep>=T,V=kd==='kin'?1e-7:2/3*Math.PI*(Math.max(dep,.004)*1.2)**2*Math.min(dep,.09),m={T,y,ang:kd==='surf'?0:ang*Math.PI/180,dep,through:th,crater:kd!=='kin',kin:kd!=='surf',D,V,sp:!th&&dep===.03?.02:0};
  const hs=M.shapes(m),t0=performance.now(),s=M.mesh({T,Hp,holes:hs,aim:{y,tan:Math.tan(m.ang),h:Math.min(.012,Math.max(.0025,D/3))}});tm=Math.max(tm,performance.now()-t0);n++;mx=Math.max(mx,s.nt);mn=Math.min(mn,s.nt);
  let A=0,x1=0,ah=0,small=0;for(let e=0;e<s.nt;e++){A+=s.area[e];const p=[0,1,2].map(i=>[s.co[2*s.tri[3*e+i]],s.co[2*s.tri[3*e+i]+1]]);let ma=180;for(let i=0;i<3;i++){const a=p[i],b=p[(i+1)%3],c=p[(i+2)%3],u=Math.atan2(b[1]-a[1],b[0]-a[0])-Math.atan2(c[1]-a[1],c[0]-a[0]);ma=Math.min(ma,Math.abs(Math.atan2(Math.sin(u),Math.cos(u)))*180/Math.PI)}if(ma<8)small++;wa=Math.min(wa,ma);
    if(s.hole[e]===0){ah+=s.area[e];for(const q of p)x1=Math.max(x1,q[0])}}
  // 残った要素だけで表から裏へ抜ける道があるか:貫通なら、狙った高さで板が切れているはず
  const lim=Math.max(.0004,.03*Math.min(dep,T)),e1=Math.abs(A-T*Hp)>1e-9,e2=th?x1<T-1e-9:Math.abs(x1-dep)>lim,e3=ah<=0;
  if(e1||e2||e3||small>s.nt*.03){bad++;if(bad<9)console.log('NG',{D,ang,dep,kd,y},'深さ',x1,'面積',A,'細い',small,s.nt)}}
// 60発
{const hs=[];for(let i=0;i<60;i++)hs.push(...M.shapes({T,y:(i*37%60)/60*.6-.3,ang:0,dep:.0124,kin:1,D:.0076,V:4e-8}));const t0=performance.now(),s=M.mesh({T,Hp,holes:hs,aim:{y:0,tan:0,h:.0025}});console.log('60発',s.nt,Math.round(performance.now()-t0)+'ms')}
console.log(n+'通り NG',bad,'要素',mn,'〜',mx,'最小角',wa.toFixed(1),'最長',Math.round(tm)+'ms');process.exit(bad?1:0);
