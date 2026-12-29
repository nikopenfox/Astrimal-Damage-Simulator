// 外れた要素を粒子に変える。種類は温度で決める:破片(固体)・滴(溶けた)・ガス(蒸発)。速さは見せるためのもので、物理の速さではない
(function(M){'use strict';
const TM=1800,TV=3100,MAX=600;
// q:{hole,mark:{ang,through,kin},T0(K),frac(飛び散る割合。残りは横へ押しのけられる),view(m),delay(x)}
M.spawn=function(ms,hi,q){const L=[],h=ms.holes[hi],id=[];for(let e=0;e<ms.nt;e++)if(ms.hole[e]===hi)id.push(e);const n=id.length;if(!n||h.kind==='crack')return L;
  const keep=Math.min(1,MAX/n)*Math.max(.12,Math.min(1,q.frac)),v0=q.view*1.1,co=ms.co;
  for(const e of id){if(Math.random()>keep)continue;const x=ms.cx[e],y=ms.cy[e],rel=Math.min(1,M.dist(h,x,y)/Math.max(h.a,1e-6)),T=293+(q.T0-293)*(.55+.45*rel),kind=T>=TV?2:T>=TM?1:0,
      fwd=h.kind==='spall'||h.through&&q.kin&&Math.random()<.35+.6*x/ms.T,sp=(kind===2?1.5:kind===1?.7:1)*v0*(.25+Math.random()*.9)*(fwd?1.15:.75),
      a=fwd?q.ang+(Math.random()-.5)*(h.kind==='spall'?1.5:.8):Math.PI-q.ang*.4+(Math.random()-.5)*2.3;
    const t=ms.tri,p=[];for(let i=0;i<3;i++){const v=t[3*e+i];p.push(co[2*v]-x,co[2*v+1]-y)}
    L.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,p,r:Math.sqrt(ms.area[e]/Math.PI),kind,T,rot:0,w:(Math.random()-.5)*16,t0:q.delay(x),life:(kind===2?.45:.8)+Math.random()*.6,age:0})}
  return L};
M.stepParticles=function(L,dt,view,gx=0,gy=1){for(let i=L.length-1;i>=0;i--){const p=L[i];if(p.t0>0){p.t0-=dt;continue}p.age+=dt;if(p.age>p.life){L.splice(i,1);continue}if(p.kind===2){const f=Math.exp(-3*dt);p.vx*=f;p.vy*=f;p.r+=view*.03*dt}else{p.vx+=view*.9*dt*gx;p.vy+=view*.9*dt*gy}p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.w*dt;if(p.kind<2)p.T=293+(p.T-293)*Math.exp(-.8*dt)}};
})(globalThis.M2=globalThis.M2||{});
