// node src2d/test.js [mesh|fem]:形とメッシュが1Dの深さ・抜けたかと合うことを確かめる
globalThis.Delaunator=require('./vendor/delaunator.min.js');require('./geom.js');require('./mesh.js');const M=globalThis.M2;let bad=0,n=0,mx=0,mn=9e9,wa=90,tm=0;
const T=.1,Hp=1,ARG=process.argv[2];
if(ARG!=='fem'){for(const D of[.0055,.009,.0127,.03,.088,.155,.46])for(const ang of[0,30,60])for(const dep of[.001,.004,.0124,.03,.08,.097,.1])for(const kd of['kin','crater','surf'])for(const y of[0,.3]){
  const th=dep>=T,V=kd==='kin'?1e-7:2/3*Math.PI*(Math.max(dep,.004)*1.2)**2*Math.min(dep,.09),m={T,y,ang:kd==='surf'?0:ang*Math.PI/180,dep,through:th,crater:kd!=='kin',kin:kd!=='surf',D,V,sp:!th&&dep===.03?.02:0};
  const hs=M.shapes(m),t0=performance.now(),s=M.mesh({T,Hp,holes:hs,aim:{y,tan:Math.tan(m.ang),h:Math.min(.012,Math.max(.0025,D/3))}});tm=Math.max(tm,performance.now()-t0);n++;mx=Math.max(mx,s.nt);mn=Math.min(mn,s.nt);
  let A=0,x1=0,ah=0,small=0;for(let e=0;e<s.nt;e++){A+=s.area[e];const p=[0,1,2].map(i=>[s.co[2*s.tri[3*e+i]],s.co[2*s.tri[3*e+i]+1]]);let ma=180;for(let i=0;i<3;i++){const a=p[i],b=p[(i+1)%3],c=p[(i+2)%3],u=Math.atan2(b[1]-a[1],b[0]-a[0])-Math.atan2(c[1]-a[1],c[0]-a[0]);ma=Math.min(ma,Math.abs(Math.atan2(Math.sin(u),Math.cos(u)))*180/Math.PI)}if(ma<8)small++;wa=Math.min(wa,ma);
    if(s.hole[e]===0){ah+=s.area[e];for(const q of p)x1=Math.max(x1,q[0])}}
  // 残った要素だけで表から裏へ抜ける道があるか:貫通なら、狙った高さで板が切れているはず
  const lim=Math.max(.0004,.03*Math.min(dep,T)),e1=Math.abs(A-T*Hp)>1e-9,e2=th?x1<T-1e-9:Math.abs(x1-dep)>lim,e3=ah<=0;
  if(e1||e2||e3||small>s.nt*.03){bad++;if(bad<9)console.log('NG',{D,ang,dep,kd,y},'深さ',x1,'面積',A,'細い',small,s.nt)}}
}
if(ARG!=='fem'){
// 60発
{const hs=[];for(let i=0;i<60;i++)hs.push(...M.shapes({T,y:(i*37%60)/60*.6-.3,ang:0,dep:.0124,kin:1,D:.0076,V:4e-8}));const t0=performance.now(),s=M.mesh({T,Hp,holes:hs,aim:{y:0,tan:0,h:.0025}});console.log('60発',s.nt,Math.round(performance.now()-t0)+'ms')}
// 応力波:板の表面を一様に押すと、縦波が T/cp で裏へ届き、裏面は2倍の速さで動き、引っ張りになって返る
}
if(ARG!=='mesh'){require('./fem.js');{const ok=(c,l,x)=>{if(!c)bad++;console.log(c?'OK':'NG',l,x)},P=1e9,s=M.mesh({T,Hp,holes:[],aim:null}),F=M.fem(s,{y:0,ang:0,free:1,own:()=>false,loads:[{t:'surf',p:P,tp:8e-6,a:9}]});
  let bn=-1,bd=9;for(let i=0;i<s.nn;i++){const d=Math.hypot(s.co[2*i]-T,s.co[2*i+1]);if(d<bd){bd=d;bn=i}}let ta=0,vb=0,ten=0,cmp=0;const c0=[];for(let e=0;e<s.nt;e++)if(Math.abs(s.cx[e]-.07)<.008&&Math.abs(s.cy[e])<.03)c0.push(e);
  let mo=0;while(F.t<3.2e-5){F.step();const v=F.v[2*bn];if(!mo&&F.t>1.2e-5)mo=F.mom()[0]/F.J[0];if(!ta&&v>P/7850/F.cp)ta=F.t;vb=Math.max(vb,v);if(Math.round(F.t/F.dt)%10===0){const q=F.snap();for(const e of c0){ten=Math.max(ten,q.sm[e]);cmp=Math.min(cmp,q.sm[e])}}}
  const v1=P/7850/F.cp,pm=P*(1+.3/.7*2)/3;ok(Math.abs(ta-T/F.cp-.5e-6)<1.2e-6,'裏へ届く時刻 µs',[ta*1e6,T/F.cp*1e6]);ok(Math.abs(vb/v1/2-1)<.12,'裏面の速さ/入射波',vb/v1);ok(Math.abs(mo-1)<.02,'運動量/力積',mo);ok(Math.abs(cmp/-pm-1)<.12&&ten/pm>.75,'押し・引き(入射比)',[cmp/pm,ten/pm]);
  let w=0,w2=0,cases=0,slow=0,st=0;const t00=performance.now();for(const D of[.0055,.0127,.088,.46])for(const ang of[0,60])for(const dep of[.002,.0124,.05,.1])for(const kin of[true,false]){const a=ang*Math.PI/180,m={T,y:0,ang:kin?a:0,dep,through:dep>=T,crater:!kin,kin,D,V:1e-7},hs=M.shapes(m),s=M.mesh({T,Hp,holes:hs,aim:{y:0,tan:0,h:.004}}),l=kin?M.penLoad({m:7850*Math.PI*D**3,v:800,vout:dep>=T?400:0,a:hs[0].a,dep,ang:a,pass:dep>=T}):M.blastLoad(1,.05),F=M.fem(s,{y:0,ang:m.ang,own:()=>true,loads:[l]}),N=Math.min(1500,Math.ceil(1.2e-4/F.dt));const t0=performance.now();for(let i=0;i<N;i++)F.step();slow=Math.max(slow,(performance.now()-t0)/N*1.2e-4/F.dt);st=Math.max(st,1.2e-4/F.dt);const q=F.snap();cases++;w=Math.max(w,q.peak/l.p);w2=Math.max(w2,F.added);if(!(q.peak/l.p<15)){bad++;console.log('NG 発散',D,ang,dep,kin,q.peak/l.p)}}
  console.log('FEM',cases+'通り 最大の応力/圧力',w.toFixed(2),'重くした質量',(w2*100).toFixed(2)+'%','120µsの計算 最長',Math.round(slow)+'ms','刻み 最多',Math.round(st),Math.round(performance.now()-t00)+'ms')}}
console.log(n+'通り NG',bad,'要素',mn,'〜',mx,'最小角',wa.toFixed(1),'最長',Math.round(tm)+'ms');process.exit(bad?1:0);
