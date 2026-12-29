// node src2d/test.js [mesh|fem|crack|tank|body|star|rag]:形とメッシュが1Dの深さ・抜けたかと合うことを確かめる
globalThis.Delaunator=require('./vendor/delaunator.min.js');require('./geom.js');require('./mesh.js');const M=globalThis.M2;let bad=0,n=0,mx=0,mn=9e9,wa=90,tm=0;
const T=.1,Hp=1,ARG=process.argv[2];
if(!ARG||ARG==='mesh'){for(const D of[.0055,.009,.0127,.03,.088,.155,.46])for(const ang of[0,30,60])for(const dep of[.001,.004,.0124,.03,.08,.097,.1])for(const kd of['kin','crater','surf'])for(const y of[0,.3]){
  const th=dep>=T,V=kd==='kin'?1e-7:2/3*Math.PI*(Math.max(dep,.004)*1.2)**2*Math.min(dep,.09),m={T,y,ang:kd==='surf'?0:ang*Math.PI/180,dep,through:th,crater:kd!=='kin',kin:kd!=='surf',D,V,sp:!th&&dep===.03?.02:0};
  const hs=M.shapes(m),t0=performance.now(),s=M.mesh({T,Hp,holes:hs,aim:{y,tan:Math.tan(m.ang),h:Math.min(.012,Math.max(.0025,D/3))}});tm=Math.max(tm,performance.now()-t0);n++;mx=Math.max(mx,s.nt);mn=Math.min(mn,s.nt);
  let A=0,x1=0,ah=0,small=0;for(let e=0;e<s.nt;e++){A+=s.area[e];const p=[0,1,2].map(i=>[s.co[2*s.tri[3*e+i]],s.co[2*s.tri[3*e+i]+1]]);let ma=180;for(let i=0;i<3;i++){const a=p[i],b=p[(i+1)%3],c=p[(i+2)%3],u=Math.atan2(b[1]-a[1],b[0]-a[0])-Math.atan2(c[1]-a[1],c[0]-a[0]);ma=Math.min(ma,Math.abs(Math.atan2(Math.sin(u),Math.cos(u)))*180/Math.PI)}if(ma<8)small++;wa=Math.min(wa,ma);
    if(s.hole[e]===0){ah+=s.area[e];for(const q of p)x1=Math.max(x1,q[0])}}
  // 残った要素だけで表から裏へ抜ける道があるか:貫通なら、狙った高さで板が切れているはず
  const lim=Math.max(.0004,.03*Math.min(dep,T)),e1=Math.abs(A-T*Hp)>1e-9,e2=th?x1<T-1e-9:Math.abs(x1-dep)>lim,e3=ah<=0;
  if(e1||e2||e3||small>s.nt*.03){bad++;if(bad<9)console.log('NG',{D,ang,dep,kd,y},'深さ',x1,'面積',A,'細い',small,s.nt)}}
}
if(!ARG||ARG==='mesh'){
// 60発
{const hs=[];for(let i=0;i<60;i++)hs.push(...M.shapes({T,y:(i*37%60)/60*.6-.3,ang:0,dep:.0124,kin:1,D:.0076,V:4e-8}));const t0=performance.now(),s=M.mesh({T,Hp,holes:hs,aim:{y:0,tan:0,h:.0025}});console.log('60発',s.nt,Math.round(performance.now()-t0)+'ms')}
// 応力波:板の表面を一様に押すと、縦波が T/cp で裏へ届き、裏面は2倍の速さで動き、引っ張りになって返る
}
if(!ARG||ARG==='fem'){require('./fem.js');{const ok=(c,l,x)=>{if(!c)bad++;console.log(c?'OK':'NG',l,x)},P=1e9,s=M.mesh({T,Hp,holes:[],aim:null}),EL=Object.assign({},M.STEEL,{A:1e12,spall:1e12}),F=M.fem(s,{y:0,ang:0,free:1,own:()=>false,loads:[{t:'surf',p:P,tp:8e-6,a:9}]},EL);
  let bn=-1,bd=9;for(let i=0;i<s.nn;i++){const d=Math.hypot(s.co[2*i]-T,s.co[2*i+1]);if(d<bd){bd=d;bn=i}}let ta=0,vb=0,ten=0,cmp=0;const c0=[];for(let e=0;e<s.nt;e++)if(Math.abs(s.cx[e]-.07)<.008&&Math.abs(s.cy[e])<.03)c0.push(e);
  let mo=0;while(F.t<3.2e-5){F.step();const v=F.v[2*bn];if(!mo&&F.t>1.2e-5)mo=F.mom()[0]/F.J[0];if(!ta&&v>P/7850/F.cp)ta=F.t;vb=Math.max(vb,v);if(Math.round(F.t/F.dt)%10===0){const q=F.snap();for(const e of c0){ten=Math.max(ten,q.sm[e]);cmp=Math.min(cmp,q.sm[e])}}}
  const v1=P/7850/F.cp,pm=P*(1+.3/.7*2)/3;ok(Math.abs(ta-T/F.cp-.5e-6)<1.2e-6,'裏へ届く時刻 µs',[ta*1e6,T/F.cp*1e6]);ok(Math.abs(vb/v1/2-1)<.12,'裏面の速さ/入射波',vb/v1);ok(Math.abs(mo-1)<.02,'運動量/力積',mo);ok(Math.abs(cmp/-pm-1)<.12&&ten/pm>.75,'押し・引き(入射比)',[cmp/pm,ten/pm]);
  let w=0,w2=0,cases=0,slow=0,st=0;const t00=performance.now();for(const D of[.0055,.0127,.088,.46])for(const ang of[0,60])for(const dep of[.002,.0124,.05,.1])for(const kin of[true,false]){const a=ang*Math.PI/180,m={T,y:0,ang:kin?a:0,dep,through:dep>=T,crater:!kin,kin,D,V:1e-7},hs=M.shapes(m),s=M.mesh({T,Hp,holes:hs,aim:{y:0,tan:0,h:.004}}),l=kin?M.penLoad({m:7850*Math.PI*D**3,v:800,vout:dep>=T?400:0,a:hs[0].a,dep,ang:a,pass:dep>=T}):M.blastLoad(1,.05),F=M.fem(s,{y:0,ang:m.ang,own:()=>true,loads:[l]}),N=Math.min(1500,Math.ceil(1.2e-4/F.dt));const t0=performance.now();for(let i=0;i<N;i++)F.step();slow=Math.max(slow,(performance.now()-t0)/N*1.2e-4/F.dt);st=Math.max(st,1.2e-4/F.dt);const q=F.snap();cases++;w=Math.max(w,q.peak/l.p);w2=Math.max(w2,F.added);if(!(q.peak/l.p<15)){bad++;console.log('NG 発散',D,ang,dep,kin,q.peak/l.p)}}
  console.log('FEM',cases+'通り 最大の応力/圧力',w.toFixed(2),'重くした質量',(w2*100).toFixed(2)+'%','120µsの計算 最長',Math.round(slow)+'ms','刻み 最多',Math.round(st),Math.round(performance.now()-t00)+'ms')}}
if(!ARG||ARG==='crack'){require('./fem.js');
  // 割れ:普通の鋼は小口径で割れない/冷えた鋼は割れるが裏までは届かない/接触した爆薬は裏から片が剥がれて飛ぶ/穴は1Dの深さより広がらない
  const run=(m,l,cold,pass)=>{const hs=m?M.shapes(m):[],s=M.mesh({T,Hp,holes:hs,aim:{y:0,tan:0,h:.004}}),ev={y:0,ang:0,pass,loads:[l(hs[0])],own:()=>true},F=M.fem(s,ev,cold?M.COLD:M.STEEL);while(F.t<M.waveWin(ev))F.step();return{s,q:F.snap()}},nf=r=>r.q.fail.reduce((a,x)=>a+(x?1:0),0),ok=(c,l,x)=>{if(!c)bad++;console.log(c?'OK':'NG',l,x)},
    thru=r=>{const{s,q}=r,adj=new Map(),st=[],seen=new Set(),f=e=>s.hole[e]>=0||q.fail[e];for(let e=0;e<s.nt;e++)if(f(e))for(let i=0;i<3;i++){const k=s.tri[3*e+i];(adj.get(k)||adj.set(k,[]).get(k)).push(e);if(s.co[2*k]<1e-9&&!seen.has(e)){seen.add(e);st.push(e)}}while(st.length){const e=st.pop();for(let i=0;i<3;i++){const k=s.tri[3*e+i];if(s.co[2*k]>T-1e-9)return true;for(const o of adj.get(k))if(!seen.has(o)){seen.add(o);st.push(o)}}}return false};
  const AP=[{T,y:0,ang:0,kin:1,D:.0127,dep:.0295,V:2.7e-7},()=>M.penLoad({m:.046,v:856,vout:0,a:.00635,dep:.0295,ang:0})],G=[{T,y:0,ang:0,kin:1,D:.088,dep:.08,V:4e-4},h=>M.penLoad({m:10.2,v:600,vout:0,a:h.a,dep:.08,ang:0})];
  const a=run(...AP),b=run(...AP,1),c=run(...G,1),d=run(null,()=>M.blastLoad(5,0)),e=run(null,()=>M.blastLoad(1,0),1);
  ok(nf(a)===0,'12.7mm AP・普通の鋼の割れ',nf(a));ok(nf(b)>5&&!thru(b),'12.7mm AP・冷えた鋼の割れ',nf(b));ok(!thru(c),'8.8cm 非貫通・冷えた鋼:裏まで届かない',nf(c));ok(d.q.chunks.some(k=>k.v[0]>30&&!k.front),'接触した爆薬5 kg:裏の剥離 m/s',d.q.chunks.map(k=>Math.round(k.v[0])));ok(!thru(d)&&!thru(e),'爆薬:割れ目は貫かない',[nf(d),nf(e)]);
  let mx=0;for(let i=0;i<a.s.nt;i++)if(a.s.hole[i]===0)for(let k=0;k<3;k++){const v=a.s.tri[3*i+k];mx=Math.max(mx,a.s.co[2*v]+a.q.U[2*v])}ok(Math.abs(mx-.0295)<.0012,'変形したあとの穴の深さ mm',mx*1e3)}
if(!ARG||ARG==='tank'){require('./fem.js');require('./tank.js');const d=180/Math.PI;let nr=0,nf=0,um=0;
  for(const t in M.TANK)for(const v of['front','side']){const s=M.TANK[t][v];for(const p of s.P){
    // 面の外から法線に沿って撃てば、同じ場所に当たる
    for(const f of[-.4,0,.3]){const y=f*p.L,q=p.map(0,y),o=p.at(y),h=M.ray({P:[p]},[q[0]-o.ex*.2,q[1]-o.ey*.2],[o.ex,o.ey]);nr++;if(!h||Math.abs(h.y-y)>1e-6){bad++;console.log('NG 光線',t,p.k,f)}}
    // 斜めの貫通で、変形の計算が発散しない
    for(const a of[.83,-.83]){const y=.33*p.L,D=.088,hs=M.shapes({T:p.t,y,ang:a,kin:1,D,dep:p.t,V:.0073*p.t,through:true}),ms=M.mesh({T:p.t,Hp:p.L,holes:hs,aim:{y,tan:Math.tan(a),h:.012}}),ev={y,ang:a,pass:true,loads:[M.penLoad({m:10,v:770,vout:385,a:hs[0].a,dep:p.t,ang:a,pass:true})],own:()=>true},F=M.fem(ms,ev);while(F.t<M.waveWin(ev))F.step();const U=F.snap().U;let u=0;for(let i=0;i<U.length;i++)if(!(Math.abs(U[i])<=u))u=Math.abs(U[i]);nf++;um=Math.max(um,u);if(!(u<.12)){bad++;console.log('NG 発散',t,p.k,a,u)}}}}
  // ショットトラップ:水平の弾が、パンターの防盾の下半分で跳ねると車体上面へ、ティーガーIの傾いた板で跳ねると車体前面へ
  const tr=(t,P)=>{const s=M.TANK[t].front,h=M.aimAt(s,P,0),b=M.bounce(s,h).hit;return[h.pl.id,Math.round(h.ang*d),b&&b.pl.id,b&&Math.round(b.ang*d)]},A=tr('panther',[1.6,-1.93]),B=tr('plate',[.4,-1.19]);for(const[x,y]of[[A,'tm,rf'],[B,'gl,hf']]){const o=[x[0],x[2]].join()===y;if(!o)bad++;console.log(o?'OK':'NG','ショットトラップ',x.join(' '))}
  console.log('戦車の断面:光線',nr,'通り、斜めの貫通',nf,'通り、最大の変位 mm',(um*1e3).toFixed(1))}
if(!ARG||ARG==='body'){require('./tank.js');require('./body.js');const sum=g=>g.reduce((a,q)=>a+(q.m?q.b-q.a:0),0),L=(v,P)=>M.bodyRay(M.BODY[v],P,0).seg.map(g=>g.nm+' '+Math.round((g.b-g.a)*1e5)/100).join();
  // 胸・太もも・頭は、1Dの層と同じ順・同じ厚さ
  for(const[P,w]of[[[-.125,-1.27],'皮膚 3,皮下脂肪 15,筋肉 20,肋骨 10,肺と心臓 140,背骨 30,背筋 27,皮膚(背中側) 5'],[[-.05,-.65],'皮膚 2,皮下脂肪 8,筋肉 30,大腿骨 25,筋肉 25,皮下脂肪 8,皮膚(裏側) 2'],[[-.09,-1.6],'頭皮 5,頭蓋骨 7,脳 156,頭蓋骨 7,頭皮(後ろ側) 5']]){const o=L('front',P)===w;if(!o){bad++;console.log('NG 層',L('front',P))}}
  // どこを・どの角度で撃っても、層は皮膚で始まり皮膚で終わり、区間はつながっている
  let nb=0;for(const v of['front','side'])for(let a=0;a<90;a+=5){const S=M.BODY[v],e=a*Math.PI/180,[lo,hi]=M.bodyRange(S,e);for(let i=0;i<=60;i++){const h=M.bodyRay(S,M.aimFrom(lo+(hi-lo)*i/60,e),e);if(!h)continue;nb++;const g=h.seg;let ok=g[0].m==='皮膚'&&g[g.length-1].m==='皮膚'&&Math.abs(g[0].a)<1e-9;for(let k=1;k<g.length;k++)ok=ok&&Math.abs(g[k].a-g[k-1].b)<3e-4;for(const f of[.1,.5,1]){const s=M.depAt(g,sum(g)*f);ok=ok&&s>=0&&s<=g[g.length-1].b+1e-9}if(!ok){bad++;if(bad<30)console.log('NG 通り道',v,a,i,g.map(q=>q.nm+(q.b-q.a).toFixed(4)).join())}}}console.log('人間の断面:通り道',nb,'通り')}
if(!ARG||ARG==='star'){require('./tank.js');require('./star.js');const ng=(n,...a)=>{bad++;console.log('NG',n,...a)},R=.45;let n=0;
  // 円に当たる点・通り道・角度
  for(let a=0;a<90;a+=7)for(let u=-.98;u<1;u+=.07){const e=a*Math.PI/180,h=M.starRay(R,u*R,e);n++;const X2=h.X+h.d[0]*h.L,Y2=h.Y+h.d[1]*h.L;if(Math.abs(Math.hypot(h.X,h.Y)-R)>1e-9||Math.abs(Math.hypot(X2,Y2)-R)>1e-9||Math.abs(Math.sin(h.deg*Math.PI/180)-Math.abs(u))>1e-6||Math.abs(-M.aimPos([h.X,h.Y],e)-u*R)>1e-9)ng('円',a,u)}
  if(M.starRay(R,R*1.01,0))ng('外れ');
  // 穴:エネルギーが大きいほど大きく、体より大きくならない。一様な圧力では半球の式とぴったり
  let l=0;for(let k=0;k<20;k++){const E=10**k,c=M.starCavity({R,D:.01,solid:true,steps:[{len:.05,E}],P:()=>1e8,Pmin:1e8,dep:s=>s});n++;if(c.a0<l||c.a0>R||!c.a.every(x=>x>0&&x<=R))ng('穴',k,c.a0);if(c.a0<.9*R&&Math.abs(c.a0/Math.cbrt(1.5*E/(Math.PI*1e8))-1)>1e-6)ng('半球',k);l=c.a0}
  // 音波:一様な音速で、波の先頭が 音速×時間 だけ進む。大きくならない
  {const w=M.starWave(1,()=>1000);w.add([[0,0,.03,1]]);const m0=w.max();const s=Math.round(.5/1000/w.dt);w.step(s);const p=w.p,N=w.n;let b=0,at=0;for(let i=N>>1;i<N;i++){const v=Math.abs(p[(N>>1)*N+i]);if(v>b){b=v;at=(i+.5)*2/N-1}}if(Math.abs(at-.5)>.05)ng('波の速さ',at);w.step(3000);if(!(w.max()<m0))ng('波が増える',w.max())}
  {const w=M.starWave(.45,d=>1.5e4+6e5*(d/.45));w.add([[-.4,0,.05,1]]);const m0=w.max();w.step(4000);if(!(w.max()<m0))ng('波が増える2',w.max())}console.log('星の子の断面',n,'通り')}
if(!ARG||ARG==='rag'){require('./tank.js');require('./body.js');require('./ragdoll.js');const ng=(n,...a)=>{bad++;console.log('NG',n,...a)};let n=0;
  for(const v of['front','side','gfront','gside']){const S0=M.BODY[v],R0=M.createRagdoll(v),S1=R0.section();
    // 立った姿は、もとの断面とぴったり同じ
    S0.P.forEach((q,i)=>q.p.forEach((p,j)=>{if(Math.hypot(p[0]-S1.P[i].p[j][0],p[1]-S1.P[i].p[j][1])>1e-9)ng('立ち姿',v,i)}));if(Math.abs(R0.bones.reduce((a,b)=>a+b.m,0)-65)>1e-6)ng('重さ');
    // 空中では運動量が保たれ、重力どおりに落ちる
    {const r=M.createRagdoll(v);for(const b of r.bones)b.y-=5;r.push(100,-.1,-6.2,[1,0]);for(let i=0;i<30;i++)r.step(1/60,r.tone(0,0));const px=r.bones.reduce((a,b)=>a+b.m*b.vx,0),vy=r.bones.reduce((a,b)=>a+b.m*b.vy,0)/65;if(Math.abs(px-100)>1)ng('運動量',v,px);if(Math.abs(vy-9.81*.5)>.03)ng('落ち方',v,vy)}
    for(const[limp,legs,P]of[[1,0],[0,1],[0,0,[120,-.12,-1.2,[1,0]]],[1,0,[200,-.12,-1.2,[1,0]]],[1,0,[600,0,-1,[1,0],1]],[1,0,[5000,0,-1,[1,0],1]],[1,0,[1e6,-.1,-.6,[.7,.7]]],[1,0,[80,-.08,-1.6,[1,0]]]]){const r=M.createRagdoll(v),T=r.tone(limp,legs);if(P)r.push(...P);else r.buckle();let gap=0,low=0;for(let i=0;i<1200&&r.st==='fall';i++){r.step(1/60,T);gap=Math.max(gap,r.gap());low=Math.max(low,r.low())}n++;
      if(r.st!=='rest')ng('止まらない',v,limp,legs);if(!(gap<.08))ng('関節が外れる',v,gap);if(!(low<.02))ng('地面に沈む',v,low);if(!(r.bones[0].y>-.9))ng('倒れていない',v,r.bones[0].y);
      // 位置の逆引き
      const S=r.section();let e=0;for(const q of S.P)for(let i=0;i<q.p.length;i+=7){const z=r.inv(q.p[i]),t=r.T(z,z[2]);e=Math.max(e,Math.hypot(t[0]-q.p[i][0],t[1]-q.p[i][1]))}if(!(e<.015))ng('逆引き',v,e);
      // 倒れた姿でも、弾の通り道が作れる(外から入って外へ抜ける)
      for(let a=0;a<90;a+=9){const c=a*Math.PI/180,[lo,hi]=M.bodyRange(S,c);for(let i=0;i<=20;i++){const h=M.bodyRay(S,M.aimFrom(lo+(hi-lo)*i/20,c),c);if(h&&!h.seg.every(g=>g.b>g.a&&isFinite(g.b)))ng('通り道',v,a,i)}}
      r.up();for(let i=0;i<200&&r.st==='up';i++)r.step(1/60,T);if(r.st!=='stand'||Math.abs(r.low())>1e-6||Math.abs(r.bones[0].y-R0.bones[0].y)>.004)ng('立ち上がり',v,r.bones[0].y)}}
  // 9mm では押し倒せない
  if(!(M.pushV('front',.008*360,-1.6)<.1))ng('9mm');console.log('倒れる',n,'通り')}
console.log(n+'通り NG',bad,'要素',mn,'〜',mx,'最小角',wa.toFixed(1),'最長',Math.round(tm)+'ms');process.exit(bad?1:0);
