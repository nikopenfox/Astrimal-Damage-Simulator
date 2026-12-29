// 人間の断面。単位 m、X = 右(弾は左から来る)、Y = 下(地面が 0)。身長 1.70 m
// 組織は重ねた図形で持つ:あとに描くものが上。弾の通り道の層は、この図形から求めて1Dに渡す(絵と計算が同じ形を使う)
(function(M){'use strict';
const cl=(x,a,b)=>Math.min(b,Math.max(a,x));
// 行き過ぎない補間(pchip)。同じ値が続く所はまっすぐになる
function pchip(P){const n=P.length,h=[],s=[],m=[];for(let i=0;i<n-1;i++){h.push(P[i+1][0]-P[i][0]);s.push((P[i+1][1]-P[i][1])/h[i])}m[0]=s[0];m[n-1]=s[n-2];for(let i=1;i<n-1;i++)m[i]=s[i-1]*s[i]<=0?0:(h[i-1]+h[i])*3/((2*h[i]+h[i-1])/s[i-1]+(h[i]+2*h[i-1])/s[i]);
  return y=>{if(y<=P[0][0])return P[0][1];if(y>=P[n-1][0])return P[n-1][1];let i=0;while(y>P[i+1][0])i++;const t=(y-P[i][0])/h[i],a=P[i][1],b=P[i+1][1];if(a===b&&!m[i]&&!m[i+1])return a;const t2=t*t,t3=t2*t;return a*(2*t3-3*t2+1)+b*(3*t2-2*t3)+h[i]*(m[i]*(t3-2*t2+t)+m[i+1]*(t3-t2))}}
// 縦に長い図形:高さごとの左端・右端 [Y,左,右] から輪郭を作る。cap:上下の端を丸める長さ [上,下]
function tube(R,cap=[0,0]){const f=pchip(R.map(r=>[r[0],r[1]])),g=pchip(R.map(r=>[r[0],r[2]])),a=R[0][0],b=R[R.length-1][0],Y=new Set(R.map(r=>r[0]));for(let i=0,n=Math.ceil((b-a)/.008);i<=n;i++)Y.add(a+(b-a)*i/n);
  for(const[c,e,s]of[[cap[0],a,1],[cap[1],b,-1]])if(c>0)for(let i=1;i<8;i++)Y.add(e+s*c*(1-Math.cos(i*Math.PI/16)));
  const ys=[...Y].sort((p,q)=>p-q),L=[],Q=[];for(const y of ys){let l=f(y),r=g(y),w=1;if(cap[0]>0&&y<a+cap[0])w=Math.sqrt(Math.max(0,1-((a+cap[0]-y)/cap[0])**2));if(cap[1]>0&&y>b-cap[1])w=Math.min(w,Math.sqrt(Math.max(0,1-((y-b+cap[1])/cap[1])**2)));if(w<1){const c=(l+r)/2;l=c+(l-c)*w;r=c+(r-c)*w}L.push([l,y]);Q.push([r,y])}
  return L.concat(Q.reverse())}
const lower=(R,d)=>R.map((r,i)=>i&&i<R.length-1?r:[r[0]+(i?-.008:d),r[1],r[2]]);
const inset=(R,a,b=a)=>R.map(r=>[r[0],r[1]+a,r[2]-b]);
// なめらかな閉じた線(Catmull-Rom)
function blob(P,n=8){const o=[],N=P.length;for(let i=0;i<N;i++){const a=P[(i+N-1)%N],b=P[i],c=P[(i+1)%N],d=P[(i+2)%N];for(let j=0;j<n;j++){const t=j/n,q=k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t);o.push([q(0),q(1)])}}return o}
const ell=(x,y,a,b,n=40)=>Array.from({length:n},(_,i)=>[x+a*Math.cos(i*2*Math.PI/n),y+b*Math.sin(i*2*Math.PI/n)]);
const COL={'皮膚':'#f0c8a8','皮下脂肪':'#f3e2a6','筋肉':'#c95a50','肋骨':'#efe9dc','背骨':'#efe9dc','首の骨':'#efe9dc','骨盤':'#efe9dc','大腿骨':'#efe9dc','すねの骨':'#efe9dc','足の骨':'#efe9dc','上腕骨':'#efe9dc','前腕の骨':'#efe9dc','手の骨':'#efe9dc','顎の骨':'#efe9dc','顔の骨':'#efe9dc','頭蓋骨':'#efe9dc','肺と心臓':'#d9828c','脳':'#e8b9c3','首の血管と気管':'#d98a7c','肝臓':'#8e3f35','胃':'#d99a78','腸':'#e0a690','尾の骨':'#efe9dc'};
M.BODYCOL=COL;
// reg:0 胴体・1 手足・2 頭。z:重ねる順(皮膚 0・脂肪 1・筋肉 2・骨 3・臓器 4・脳 5)。deco:絵だけ
const mk=L=>L.map((q,i)=>({m:q[0],reg:q[1],z:q[2],p:q[3],deco:q[4]||0,i})).sort((a,b)=>a.z-b.z||a.i-b.i);
const LEG=(xc,k,reg=1)=>{const S=[[-.9,-.07,.07],[-.78,-.066,.064],[-.68,-.05,.05],[-.62,-.05,.05],[-.52,-.046,.044],[-.46,-.05,.042],[-.38,-.04,.05],[-.32,-.038,.053],[-.2,-.034,.038],[-.1,-.032,.032],[-.03,-.034,.036]].map(r=>[r[0],xc+r[1]*k,xc+r[2]*k]);return S};
function front(){const T=[[-1.47,-.042,.062],[-1.43,-.06,.09],[-1.38,-.098,.118],[-1.3,-.125,.125],[-1.24,-.125,.125],[-1.12,-.118,.112],[-1.0,-.115,.1],[-.92,-.108,.122],[-.86,-.094,.128],[-.81,-.072,.104],[-.76,-.062,.064]],
    TF=[[-1.47,-.039,.06],[-1.43,-.057,.086],[-1.38,-.095,.113],[-1.3,-.122,.12],[-1.24,-.122,.12],[-1.12,-.115,.106],[-1.0,-.112,.093],[-.92,-.105,.115],[-.86,-.091,.124],[-.81,-.069,.1],[-.76,-.06,.06]],
    TM=[[-1.47,-.036,.058],[-1.43,-.05,.084],[-1.38,-.083,.112],[-1.3,-.107,.12],[-1.24,-.107,.12],[-1.12,-.096,.103],[-1.0,-.088,.086],[-.92,-.082,.095],[-.86,-.074,.102],[-.81,-.056,.084],[-.76,-.052,.052]],
    G=LEG(.0,1),LF=inset(G,.002),LM=inset(G,.01);
  // もも:皮膚2・脂肪8・筋肉30・大腿骨25・筋肉25・脂肪8・皮膚2(1Dの四肢と同じ)
  const hd=blob([[-.082,-1.66],[-.03,-1.697],[.035,-1.697],[.078,-1.665],[.09,-1.62],[.09,-1.58],[.078,-1.535],[.056,-1.49],[.055,-1.45],[-.03,-1.44],[-.045,-1.463],[-.082,-1.468],[-.093,-1.49],[-.09,-1.512],[-.094,-1.522],[-.112,-1.535],[-.095,-1.57],[-.09,-1.58],[-.09,-1.62]],6).map(q=>Math.abs(q[1]+1.6)<=.024?[q[0]<0?-.09:.09,q[1]]:q);
  // 脳の高さ(-1.62〜-1.58)は、皮膚5・頭蓋骨7・脳156・頭蓋骨7・皮膚5(1Dの頭と同じ)
  const sk=tube([[-1.692,-.03,.03],[-1.67,-.063,.062],[-1.62,-.085,.085],[-1.58,-.085,.085],[-1.54,-.08,.07],[-1.525,-.05,.045]],[.012,.006]),br=tube([[-1.685,-.03,.03],[-1.662,-.06,.06],[-1.62,-.078,.078],[-1.58,-.078,.078],[-1.55,-.06,.063],[-1.537,-.02,.045]],[.014,.008]);
  const foot=blob([[-.034,-.07],[-.08,-.045],[-.16,-.028],[-.19,-.012],[-.18,0],[-.06,-.002],[.04,0],[.055,-.02],[.036,-.07]],6),fb=blob([[-.02,-.06],[-.08,-.035],[-.155,-.02],[-.16,-.01],[-.06,-.01],[.03,-.008],[.038,-.025],[.02,-.06]],6);
  const P=mk([['皮膚',2,0,hd],['皮膚',0,0,tube(T)],['皮膚',1,0,tube(G)],['皮膚',1,0,foot],
    ['皮下脂肪',0,1,tube(TF)],['皮下脂肪',1,1,tube(LF)],
    ['筋肉',2,2,blob([[-.06,-1.53],[.05,-1.54],[.074,-1.53],[.05,-1.485],[.05,-1.44],[-.028,-1.445],[-.04,-1.47],[-.075,-1.475],[-.082,-1.5]],6)],['筋肉',0,2,tube(TM)],['筋肉',1,2,tube(LM)],['筋肉',1,2,fb.map(q=>[q[0]*1.06,Math.min(-.004,q[1]*1.12)])],
    ['顔の骨',2,3,blob([[-.086,-1.545],[-.05,-1.55],[-.03,-1.53],[-.04,-1.505],[-.082,-1.508]],6)],['顎の骨',2,3,blob([[-.08,-1.492],[-.05,-1.494],[-.015,-1.53],[-.002,-1.525],[-.02,-1.485],[-.055,-1.474],[-.08,-1.474]],6)],
    ['頭蓋骨',2,3,sk],['首の骨',0,3,tube([[-1.54,.012,.036],[-1.5,.012,.038],[-1.45,.018,.046],[-1.43,.03,.056]])],
    ['背骨',0,3,tube([[-1.44,.026,.056],[-1.38,.055,.085],[-1.3,.063,.093],[-1.24,.063,.093],[-1.12,.045,.082],[-1.0,.018,.062],[-.95,.022,.066],[-.9,.045,.082],[-.86,.07,.092]],[0,.01])],
    ['肋骨',0,3,tube([[-1.4,-.056,-.046],[-1.37,-.07,-.06],[-1.3,-.087,-.077],[-1.24,-.087,-.077],[-1.19,-.086,-.076]],[.006,.01])],
    ['骨盤',0,3,blob([[-.062,-.87],[-.04,-.875],[-.032,-.85],[-.045,-.825],[-.062,-.84]],6)],
    ['大腿骨',1,3,tube([[-.84,-.012,.02],[-.78,-.01,.015],[-.68,-.01,.015],[-.62,-.01,.015],[-.53,-.014,.016],[-.49,-.024,.024]],[.014,.012])],['すねの骨',1,3,tube([[-.478,-.024,.022],[-.44,-.026,.004],[-.3,-.024,0],[-.12,-.014,.008],[-.07,-.016,.016]],[.008,.008])],['足の骨',1,3,fb],
    ['首の血管と気管',0,4,tube([[-1.47,-.018,.008],[-1.44,-.016,.014],[-1.41,-.02,.03]],[.004,.01])],
    ['肺と心臓',0,4,tube([[-1.415,-.035,.03],[-1.38,-.06,.055],[-1.3,-.077,.063],[-1.24,-.077,.063],[-1.18,-.073,.055],[-1.14,-.04,.05]],[.02,.012])],
    ['肝臓',0,4,tube([[-1.172,-.055,-.01],[-1.14,-.078,0],[-1.1,-.079,-.02],[-1.07,-.075,-.05]],[.014,.012])],['胃',0,4,tube([[-1.142,.004,.04],[-1.1,-.016,.044],[-1.07,-.046,.03],[-1.045,-.05,0]],[.012,.012])],
    ['腸',0,4,tube([[-1.062,-.066,.028],[-1.0,-.073,.014],[-.93,-.068,.018],[-.88,-.05,.036]],[.02,.02])],
    ['脳',2,5,br]]);
  return{back:1,nm:'前から(体のまん中の縦の断面)',box:[-.25,.2],P,def:[-.125,-1.27],T:[['頭',[-.09,-1.6]],['顔',[-.09,-1.525]],['首',[-.04,-1.455]],['胸',[-.125,-1.27]],['腹の上(肝臓・胃)',[-.115,-1.1]],['腹',[-.11,-.98]],['腰',[-.09,-.85]],['太もも',[-.05,-.65]],['すね',[-.04,-.3]],['足',[-.1,-.03]]],
    deco:(x,P)=>{x.fillStyle='#b9404a';M.pathOf(x,P(blob([[-.05,-1.27],[-.035,-1.305],[-.005,-1.31],[.02,-1.285],[.015,-1.245],[-.015,-1.205],[-.045,-1.22]],5)));x.fill();x.fillStyle='#3a2a2a';M.pathOf(x,P(ell(-.081,-1.568,.004,.006,14)));x.fill()},gut:[[-.07,.02,-1.045,-.885]]}}
function side(){const m=R=>R.map(r=>[r[0],-r[2],-r[1]]),two=(a)=>[a,m(a)],T=[[-1.47,-.056,.056],[-1.44,-.075,.075],[-1.41,-.14,.14],[-1.38,-.165,.165],[-1.3,-.162,.162],[-1.2,-.155,.155],[-1.08,-.138,.138],[-1.0,-.142,.142],[-.9,-.168,.168],[-.84,-.165,.165],[-.79,-.13,.13]],
    A=[[-1.42,-.215,-.15],[-1.38,-.232,-.14],[-1.3,-.24,-.158],[-1.2,-.238,-.164],[-1.1,-.242,-.18],[-1.03,-.25,-.184],[-.9,-.252,-.2],[-.85,-.248,-.208]],L=[[-.87,-.165,-.01],[-.8,-.166,-.008],[-.7,-.158,-.018],[-.6,-.148,-.03],[-.5,-.134,-.045],[-.45,-.13,-.046],[-.34,-.138,-.038],[-.2,-.118,-.052],[-.1,-.112,-.058],[-.03,-.114,-.054]],
    O=[],both=(nm,r,z,R,c)=>{for(const q of two(R))O.push([nm,r,z,tube(q,c)])},bl=(nm,r,z,P)=>{O.push([nm,r,z,blob(P,6)]);O.push([nm,r,z,blob(P.map(q=>[-q[0],q[1]]).reverse(),6)])};
  const hd=[[-1.7,-.03,.03],[-1.68,-.058,.058],[-1.62,-.078,.078],[-1.58,-.077,.077],[-1.53,-.066,.066],[-1.49,-.05,.05],[-1.465,-.03,.03]],hand=[[-.232,-.87],[-.25,-.8],[-.243,-.72],[-.225,-.685],[-.21,-.71],[-.205,-.77],[-.212,-.87]],ft=[[-.112,-.07],[-.135,-.02],[-.13,0],[-.045,0],[-.045,-.02],[-.056,-.07]];
  O.push(['皮膚',2,0,tube(hd,[.02,.01])],['皮膚',2,0,tube([[-1.54,-.063,.063],[-1.5,-.052,.052],[-1.455,-.058,.058]])],['皮膚',2,0,ell(-.081,-1.57,.009,.026)],['皮膚',2,0,ell(.081,-1.57,.009,.026)],['皮膚',0,0,tube(T)]);both('皮膚',1,0,A,[.03,0]);bl('皮膚',1,0,hand);both('皮膚',1,0,L);bl('皮膚',1,0,ft);
  O.push(['皮下脂肪',0,1,tube(inset(T,.003))]);both('皮下脂肪',1,1,lower(inset(A,.002),.0025),[.028,0]);both('皮下脂肪',1,1,inset(L,.002));
  O.push(['筋肉',2,2,tube([[-1.53,-.058,.058],[-1.5,-.047,.047],[-1.46,-.045,.045]],[.006,0])],['筋肉',0,2,tube([[-1.49,-.045,.045],...inset(T,.013).slice(1).map((r,i)=>i===5?[r[0],r[1]+.006,r[2]-.006]:r)])]);both('筋肉',1,2,lower(inset(A,.007),.009),[.024,0]);bl('筋肉',1,2,hand.map(q=>[-.227+(q[0]+.227)*.84,-.78+(q[1]+.78)*.95]));both('筋肉',1,2,inset(L,.01));bl('筋肉',1,2,ft.map(q=>[-.088+(q[0]+.088)*.9,q[1]*.9-.004]));
  O.push(['頭蓋骨',2,3,tube([[-1.695,-.03,.03],[-1.675,-.053,.053],[-1.62,-.073,.073],[-1.58,-.072,.072],[-1.55,-.058,.058],[-1.535,-.04,.04]],[.018,.008])],['顔の骨',2,3,tube([[-1.54,-.045,.045],[-1.52,-.04,.04],[-1.508,-.028,.028]],[.003,.004])],['顎の骨',2,3,tube([[-1.5,-.045,.045],[-1.485,-.036,.036],[-1.473,-.02,.02]],[.004,.005])],['首の骨',0,3,tube([[-1.51,-.018,.018],[-1.45,-.02,.02],[-1.42,-.022,.022]])]);
  // 肋骨のかご:外の輪郭(中の肺を上に重ねて、厚さ 1 cm の骨の輪にする)
  O.push(['肋骨',0,3,tube([[-1.43,-.03,.03],[-1.415,-.08,.08],[-1.38,-.12,.12],[-1.3,-.138,.138],[-1.2,-.138,.138],[-1.13,-.13,.13],[-1.115,-.122,.122]],[.008,0])],['背骨',0,3,tube([[-1.12,-.022,.022],[-1.0,-.024,.024],[-.92,-.026,.026]])]);
  bl('骨盤',0,3,[[-.03,-.93],[-.08,-.965],[-.135,-.975],[-.145,-.94],[-.12,-.88],[-.09,-.835],[-.05,-.82],[-.03,-.84],[-.055,-.875],[-.035,-.9]]);
  both('上腕骨',1,3,[[-1.4,-.206,-.17],[-1.36,-.206,-.174],[-1.3,-.21,-.188],[-1.2,-.212,-.19],[-1.12,-.222,-.2]],[.016,.01]);both('前腕の骨',1,3,[[-1.105,-.226,-.2],[-1.0,-.23,-.206],[-.88,-.238,-.216]],[.008,.008]);both('手の骨',1,3,[[-.865,-.238,-.215],[-.79,-.24,-.214],[-.71,-.232,-.218]],[.008,.01]);
  both('大腿骨',1,3,[[-.88,-.112,-.08],[-.83,-.142,-.104],[-.78,-.122,-.094],[-.65,-.104,-.078],[-.52,-.106,-.072],[-.485,-.116,-.062]],[.016,.012]);both('すねの骨',1,3,[[-.47,-.114,-.062],[-.42,-.1,-.07],[-.2,-.094,-.072],[-.07,-.1,-.072]],[.008,.008]);both('足の骨',1,3,[[-.06,-.102,-.07],[-.015,-.112,-.062]],[.01,.006]);
  O.push(['首の血管と気管',0,4,ell(-.032,-1.45,.008,.03)],['首の血管と気管',0,4,ell(.032,-1.45,.008,.03)],
    ['肺と心臓',0,4,tube([[-1.42,-.04,.04],[-1.405,-.07,.07],[-1.37,-.11,.11],[-1.3,-.128,.128],[-1.2,-.128,.128],[-1.16,-.112,.112]],[.012,.02])],
    ['肝臓',0,4,blob([[-.118,-1.12],[-.112,-1.165],[-.06,-1.182],[.01,-1.165],[.03,-1.14],[-.03,-1.115],[-.085,-1.07],[-.112,-1.08]],7)],['胃',0,4,blob([[.035,-1.15],[.07,-1.17],[.108,-1.15],[.108,-1.1],[.07,-1.06],[.01,-1.055],[.005,-1.08],[.04,-1.1]],7)],
    ['腸',0,4,tube([[-1.055,-.075,.095],[-1.0,-.102,.102],[-.94,-.1,.1],[-.89,-.066,.066],[-.86,-.04,.04]],[.014,.02])],
    ['脳',2,5,tube([[-1.688,-.03,.03],[-1.668,-.048,.048],[-1.62,-.066,.066],[-1.58,-.065,.065],[-1.558,-.05,.05]],[.018,.012])]);
  return{nm:'横から(正面から見た縦の断面)',box:[-.27,.27],P:mk(O),def:[-.24,-1.27],T:[['頭',[-.078,-1.6]],['首',[-.056,-1.455]],['腕と胸',[-.24,-1.27]],['腕と腹',[-.25,-1.03]],['手と腰',[-.24,-.8]],['太もも',[-.15,-.62]],['すね',[-.13,-.3]],['足',[-.12,-.03]]],
    deco:(x,P)=>{x.fillStyle='#b9404a';M.pathOf(x,P(blob([[-.018,-1.27],[-.012,-1.31],[.025,-1.315],[.055,-1.285],[.075,-1.225],[.06,-1.2],[.01,-1.215]],5)));x.fill()},gut:[[-.095,.095,-1.045,-.875]]}}
M.pathOf=(x,P)=>{x.beginPath();for(let i=0;i<P.length;i++)x[i?'lineTo':'moveTo'](P[i][0],P[i][1]);x.closePath()};
// 点が図形の中か(回った数で見る。曲げて端が重なった所も中とみなす)
const inP=(P,X,Y)=>{let c=0;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>Y)!==(b[1]>Y)&&X<(b[0]-a[0])*(Y-a[1])/(b[1]-a[1])+a[0])c+=a[1]>Y?1:-1}return c!==0};
// 巨ケモ:人間と同じ比率の体(1 = 身長の 1/1.7)に、耳としっぽを足す。長さは tgt の sc 倍して1Dに渡す。ch:つなぐ部分の番号(ragdoll.js)
function giant(S,v){const add=[],p=(m,reg,z,q,col,ch)=>add.push({m,reg,z,p:q,deco:0,i:90+add.length,col,ch}),sm=(P,c,k,l=k)=>P.map(q=>[c[0]+(q[0]-c[0])*k,c[1]+(q[1]-c[1])*l]),FUR='#d2a77c',IN='#e9b5a6';
  if(v==='front'){const E=blob([[-.012,-1.672],[-.006,-1.73],[.014,-1.785],[.034,-1.815],[.05,-1.775],[.056,-1.72],[.052,-1.672]],7);p('皮膚',1,0,E,FUR,0);p('皮下脂肪',1,1,sm(E,[.026,-1.69],.6,.78),IN,0);
    const T=blob([[.06,-.9],[.1,-.932],[.17,-.89],[.25,-.845],[.32,-.785],[.365,-.712],[.3,-.708],[.215,-.735],[.14,-.785],[.08,-.835]],7);p('皮膚',1,0,T,FUR,1);const c=[.06,-.873];p('皮下脂肪',1,1,sm(T,c,.94,.9),null,1);p('筋肉',1,2,blob([[.07,-.893],[.11,-.9],[.18,-.86],[.25,-.815],[.3,-.765],[.32,-.738],[.24,-.76],[.16,-.81],[.09,-.853]],7),null,1);p('尾の骨',1,3,blob([[.085,-.878],[.12,-.878],[.2,-.834],[.27,-.782],[.262,-.776],[.19,-.82],[.115,-.862]],7),null,1);S.box=[-.25,.38]}
  else for(const s of[-1,1]){const E=blob([[.03,-1.675],[.036,-1.73],[.058,-1.785],[.082,-1.815],[.092,-1.76],[.088,-1.7],[.074,-1.645]].map(q=>[q[0]*s,q[1]]),7),F=s<0?E.reverse():E;p('皮膚',1,0,F,FUR,0);p('皮下脂肪',1,1,sm(F,[.062*s,-1.69],.58,.76),IN,0)}
  for(const q of S.P)if(q.m==='皮膚')q.col='#e3bd92';S.P=S.P.concat(add).sort((a,b)=>a.z-b.z||a.i-b.i);S.T=[['耳',[v==='front'?0:-.045,-1.765]],...S.T];S.top=1.815;return S}
M.BODY={front:front(),side:side(),gfront:giant(front(),'front'),gside:giant(side(),'side')};for(const k in M.BODY)for(const q of M.BODY[k].P){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const p of q.p){a=Math.min(a,p[0]);b=Math.min(b,p[1]);c=Math.max(c,p[0]);d=Math.max(d,p[1])}q.b=[a,b,c,d]}
M.tissue=(S,X,Y)=>{for(let i=S.P.length-1;i>=0;i--){const q=S.P[i];if(X>=q.b[0]&&X<=q.b[2]&&Y>=q.b[1]&&Y<=q.b[3]&&inP(q.p,X,Y))return q}return null};
// 光線の通り道:当たる所から抜ける所までの区間 [{m(組織。null = すき間),reg,a,b}](a,b = 当たった所からの距離 m)
M.bodyRay=function(S,P,e){const d=[Math.cos(e),Math.sin(e)],o=[P[0]-3*d[0],P[1]-3*d[1]],s=[];for(const q of S.P)for(let i=0,n=q.p.length;i<n;i++){const a=q.p[i],b=q.p[(i+1)%n],u=(a[0]-o[0])*-d[1]+(a[1]-o[1])*d[0],v=(b[0]-o[0])*-d[1]+(b[1]-o[1])*d[0];if((u>0)===(v>0))continue;const t=u/(u-v);s.push((a[0]+(b[0]-a[0])*t-o[0])*d[0]+(a[1]+(b[1]-a[1])*t-o[1])*d[1])}
  if(!s.length)return null;s.sort((a,b)=>a-b);const G=[];for(let i=0;i<s.length-1;i++){const w=s[i+1]-s[i];if(w<1e-9)continue;const c=(s[i]+s[i+1])/2,q=M.tissue(S,o[0]+d[0]*c,o[1]+d[1]*c),m=q?q.m:null,l=G[G.length-1];if(!q&&!l)continue;if(l&&(l.m===m&&(!q||l.reg===q.reg)||w<2e-4)){l.b=s[i+1];continue}G.push({m,reg:q?q.reg:-1,a:s[i],b:s[i+1]})}
  while(G.length&&!G[G.length-1].m)G.pop();if(!G.length)return null;const s0=G[0].a;for(const g of G){g.a-=s0;g.b-=s0}
  // 層の名前を1Dにそろえる
  const skin=G.filter(g=>g.m==='皮膚');let sp=false;for(let i=0;i<G.length;i++){const g=G[i];if(!g.m)continue;if(g.m==='背骨')sp=true;g.nm=g.m;if(S.back&&g.m==='筋肉'&&sp&&g.reg===0)g.nm='背筋';if(g.m==='皮膚'){const n=G[i+1],back=i>0&&(!n||!n.m);g.nm=g.reg===2?'頭皮':'皮膚';if(back)g.nm=g.reg===2?'頭皮(後ろ側)':g.reg===1?'皮膚(裏側)':'皮膚(背中側)'}}
  return{X:o[0]+d[0]*s0,Y:o[1]+d[1]*s0,d,seg:G}};
M.bodyRange=function(S,e){let a=1e9,b=-1e9;for(const q of S.P)if(!q.z)for(const p of q.p){const v=-(p[1]*Math.cos(e)-p[0]*Math.sin(e));a=Math.min(a,v);b=Math.max(b,v)}return[a+.004,b-.004]};
// 組織の中の深さ → 通り道の距離(すき間を飛ばす)
M.depAt=(seg,dep)=>{let z=0;for(const g of seg){if(!g.m)continue;const t=g.b-g.a;if(z+t>=dep-1e-9)return g.a+Math.max(0,dep-z);z+=t}return seg[seg.length-1].b};
M.bodyPath=S=>{const p=new Path2D();for(const q of S.P)if(!q.z){q.p.forEach((c,i)=>p[i?'lineTo':'moveTo'](c[0],c[1]));p.closePath()}return p};
// 傷の形(世界の座標の点の列)。w:{X,Y,dx,dy,L 抜けるまでの距離,s 深さの所,pass,rh 穴の半径,rc えぐれの半径,dep,blunt}
function wound(w){if(w.poly)return w.poly;const O=[],u=[w.dx,w.dy],n=[-w.dy,w.dx],at=(s,r)=>[w.X+u[0]*s+n[0]*r,w.Y+u[1]*s+n[1]*r];if(!w.blunt&&w.s>0&&w.rh>0){const e=w.s+(w.pass?.02:0),N=Math.max(8,Math.ceil(e/.006)),A=[],B=[],fq=e/N/Math.max(w.rh,.006),wob=i=>1+.13*Math.sin(i*fq*3.1+w.X*90)+.08*Math.sin(i*fq*7.3+w.Y*70);for(let i=0;i<=N;i++){const s=-.012+(e+.012)*i/N,r=w.rh*wob(i)*(w.pass?1+.9*Math.max(0,(s-w.s*.6)/(w.s*.4+1e-6))**2:1);A.push(at(s,-r));B.push(at(s,r))}if(!w.pass)for(let i=1;i<6;i++)A.push(at(e+w.rh*Math.sin(i*Math.PI/6),-w.rh*Math.cos(i*Math.PI/6)));O.push(A.concat(B.reverse()))}
  if(w.rc>0){const dp=w.pass||!(w.dep>0)?w.rc:Math.min(w.rc,w.dep),b=w.rc*Math.sqrt(w.rc/dp),A=[];for(let i=0;i<=24;i++){const f=-Math.PI/2+Math.PI*i/24,k=1+.07*Math.sin(i*2.3)+.05*Math.sin(i*5.1);A.push(at(dp*Math.cos(f),b*k*Math.sin(f)))}A.push(at(-.05,b),at(-.05,-b));O.push(A)}return w.poly=O}
M.woundPoly=wound;
M.createBody=function(host){const cv=host.canvas,x=cv.getContext('2d');let S=null,raf=0,ev=null,t0=0,inset=null,W=0,H=0,d=1,bits=[],last=0,mini=null;
  const LEN=.95,amp=t=>t<0||t>LEN?0:t<.14?Math.sin(t/.14*Math.PI/2):Math.exp(-(t-.14)*4.2)*Math.abs(Math.cos((t-.14)*5.2))*(1-(t-.14)/(LEN-.14));
  function sync(s){S=s;if(!s.on){cv.style.display='none';cancelAnimationFrame(raf);raf=0;ev=null;bits=[];return}cv.style.display='';const nd=Math.min(2,devicePixelRatio||1);if(W!==s.W||H!==s.H||d!==nd){W=s.W;H=s.H;d=nd;cv.width=Math.round(W*d);cv.height=Math.round(H*d)}
    if(s.clean){ev=null;bits=[]}
    for(const m of s.marks)if(m.d3.fresh){m.d3.fresh=0;if(host.noAnim()||m.d3.v!==s.v)continue;ev=m.d3;t0=performance.now();spray(m.d3)}
    if(!raf)raf=requestAnimationFrame(frame)}
  function spray(w){const e3=(w.E||0)/(S.sc||1)**3,n=Math.min(60,Math.round(w.blunt||S.sc>1&&e3<20?0:6+22*Math.max(0,Math.log10(1+e3/50)))),r=Math.random;for(let i=0;i<n;i++){const out=w.pass&&r()<.7,s=out?w.s:0,dir=out?1:-1,a=(r()-.5)*(out?.9:1.5),v=(.5+2.2*r())*(out?1.25:.7),c=Math.cos(a),q=Math.sin(a);bits.push({x:w.X+w.dx*s,y:w.Y+w.dy*s,vx:dir*(w.dx*c-w.dy*q)*v,vy:dir*(w.dy*c+w.dx*q)*v,r:.0015+.004*r()*r(),t:out?-.03:0,l:.5+.7*r()})}if(bits.length>240)bits.splice(0,bits.length-240)}
  // 一時空洞:弾が落としたエネルギーで組織が押しのけられ、すぐ戻る。通り道からの距離 r の点は √(r²+A²) へ動く(面積が変わらない動き)
  function warp(A,T){if(!(A>0)||!ev)return null;let w=ev;const E=w.cav;
    // 倒れている途中は、傷と一緒に動かす
    if(T&&w.r1){const a=T(w.r0,w.r0[2]),b=T(w.r1,w.r1[2]),l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>1e-4)w={...w,X:a[0],Y:a[1],dx:(b[0]-a[0])/l,dy:(b[1]-a[1])/l}}return p=>{const X=p[0]-w.X,Y=p[1]-w.Y,s=X*w.dx+Y*w.dy,r=-X*w.dy+Y*w.dx;let a;if(s<0)a=E[0]*Math.exp(-((s/.03)**2));else{const i=Math.min(E.length-1,s/w.s*(E.length-1)),j=Math.min(E.length-2,Math.floor(i));a=s>w.s?E[E.length-1]*Math.exp(-(((s-w.s)/.03)**2)):E[j]+(E[j+1]-E[j])*(i-j)}a*=A;if(a<2e-4)return p;const q=Math.sqrt(r*r+a*a),sg=r<0?-1:1,m=(q-Math.abs(r))*Math.exp(-Math.abs(r)/(.05+2.5*a));return[p[0]-w.dy*sg*m,p[1]+w.dx*sg*m]}}
  function body(c,sec,px,f){const P=f?q=>q.map(f):q=>q,pa=q=>M.pathOf(c,P(q));for(const q of sec.P){pa(q.p);c.fillStyle=q.col||COL[q.m];c.fill();if(q.z>=3){c.strokeStyle='rgba(60,24,20,.5)';c.lineWidth=px;c.stroke()}}
    const F=sec.map?f?q=>f(sec.map(q)):sec.map:f||(q=>q);sec.deco(c,q=>q.map(F));{c.strokeStyle='rgba(120,50,40,.45)';c.lineWidth=Math.max(px,.0025);for(const[a,b,y0,y1]of sec.gut){c.beginPath();for(let y=y0,i=0;y<y1;y+=.028,i++){const s=(y-y0)/(y1-y0),e=.16*(b-a)*Math.max(0,s-.55)/.45*2;c[i?'lineTo':'moveTo'](...F([i%2?b-e-.006:a+e+.006,y]));c.lineTo(...F([i%2?a+e+.012:b-e-.012,y+.006]))}c.stroke()}}}
  function wounds(c,px,f,L,T){for(const m of L){const w=m.d3;for(const p of w.rp?w.rp.map(P=>P.map(e=>T?T(e,e[2]):e)):wound(w)){const q=f?p.map(f):p;M.pathOf(c,q);c.fillStyle='#24050c';c.fill();c.strokeStyle=w.burn?'#1a1310':'#8a1028';c.lineWidth=Math.max(1.6*px,(w.burn?.006:.0022)/(S.sc||1));c.stroke()}if(S.sc>1&&Math.max(w.rh,w.rc,w.rb)<2*px){const q=w.r0?T?T(w.r0,w.r0[2]):w.r0:[w.X,w.Y];c.fillStyle='#7a0a1c';c.beginPath();c.arc(q[0],q[1],2.6*px,0,6.283);c.fill()}if(w.blunt&&w.rb>0){const C=w.r0?T?T(w.r0,w.r0[2]):w.r0:[w.X,w.Y],r=w.rb,g=c.createRadialGradient(C[0],C[1],0,C[0],C[1],r);g.addColorStop(0,`rgba(78,20,82,${w.kb})`);g.addColorStop(1,'rgba(78,20,82,0)');c.fillStyle=g;c.beginPath();c.arc(C[0],C[1],r,0,6.283);c.fill()}}}
  function frame(now){raf=0;if(!S||!S.on)return;const s=S,R=s.rag&&!s.gone?s.rag:null,Tm=R?R.T:null,mov=R&&R.st!=='rest',sec=mov?R.section():s.sec;if(mov&&s.follow)s.ox=W/2-R.cx*s.k;const dt=Math.min(.05,(now-last)/1000);last=now;let live=false;const k=s.k,px=1/k,t=ev?(now-t0)/1000:9,A=amp(t),f=ev&&ev.v===s.v?warp(A,Tm):null;if(t<LEN||mov)live=true;const L=s.marks.filter(m=>m.d3.v===s.v);
    x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,W,H);x.setTransform(d*k,0,0,d*k,d*s.ox,d*s.oy);x.lineJoin='round';
    x.fillStyle='rgba(0,0,0,.35)';x.beginPath();{const b=R?sec.box:[-.3,.3];x.ellipse((b[0]+b[1])/2,.004,(b[1]-b[0])/2+.04,.012,0,0,6.283)}x.fill();const O=mov?R.path():s.path;
    // 地面の目盛り(1 m ごと、巨ケモは 500 m ごと。体が動いた距離が分かるように)
    if(R){const u=s.sc>1?500/s.sc:1;x.fillStyle='rgba(255,255,255,.5)';for(let i=Math.floor(-s.ox/k/u);i<=(W-s.ox)/k/u;i++)x.fillRect(i*u-px*.75,.0,px*1.5,(i%5?6:11)*px)}
    if(s.gone){x.setLineDash([.02,.02]);x.strokeStyle='#f0c8a8';x.globalAlpha=.6;x.lineWidth=1.5*px;x.stroke(O);x.setLineDash([]);x.globalAlpha=1}
    else{x.save();x.strokeStyle='#5a3b30';x.lineWidth=2.4*px;if(f){for(const q of sec.P)if(!q.z){M.pathOf(x,q.p.map(f));x.stroke()}}else x.stroke(O);body(x,sec,px,f);
      // 傷は体の中だけに描く
      x.save();if(f){const p=new Path2D();for(const q of sec.P)if(!q.z){q.p.forEach((c,i)=>p[i?'lineTo':'moveTo'](...f(c)));p.closePath()}x.clip(p)}else x.clip(O);wounds(x,px,f,L,Tm);x.restore();x.restore()}
    if(!s.gone&&s.hitSeg&&!s.busy&&(!mov||s.sc>1)){const h=s.hitSeg;x.setLineDash([5*px,4*px]);x.strokeStyle='rgba(255,255,255,.75)';x.lineWidth=1.4*px;x.beginPath();x.moveTo(h.X,h.Y);x.lineTo(h.X+h.dx*h.L,h.Y+h.dy*h.L);x.stroke();x.setLineDash([])}
    for(let i=bits.length-1;i>=0;i--){const b=bits[i];b.t+=dt;if(b.t<0){live=true;continue}b.vy+=4.5*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.t>b.l||b.y>0){bits.splice(i,1);continue}live=true;x.globalAlpha=1-b.t/b.l;x.fillStyle='#9c1228';x.beginPath();x.arc(b.x,b.y,b.r,0,6.283);x.fill()}x.globalAlpha=1;
    // 狙い
    if(!s.gone&&(!mov||s.sc>1)){const h=s.hitSeg;x.strokeStyle='#fff';x.lineWidth=1.6*px;x.beginPath();x.moveTo(h.X-h.dx*26*px,h.Y-h.dy*26*px);x.lineTo(h.X-h.dx*6*px,h.Y-h.dy*6*px);x.stroke();x.beginPath();x.arc(h.X,h.Y,5*px,0,6.283);x.stroke()}
    x.setTransform(d,0,0,d,0,0);x.font='13px system-ui,sans-serif';x.textBaseline='alphabetic';x.shadowColor='#000';x.shadowBlur=3;x.fillStyle='#fff';x.fillText(s.label,14,24);if(s.note&&!s.gone){x.font='12px system-ui,sans-serif';x.fillText(s.note,14,42);x.font='13px system-ui,sans-serif'}if(s.gone){x.textAlign='center';x.fillText('体は失われた(リセットで元に戻る)',W/2,H*.4);x.textAlign='left'}
    const kr=k/(s.sc||1),u=[1e3,500,200,100,50,20,10,5,2,1,.5,.2,.1,.05,.02,.01].find(v=>v*kr<=W*.22)||.01;x.strokeStyle='#fff';x.lineWidth=1.5;x.beginPath();x.moveTo(14,H-20);x.lineTo(14,H-15);x.lineTo(14+u*kr,H-15);x.lineTo(14+u*kr,H-20);x.stroke();x.fillText(u>=1e3?u/1e3+' km':u>=1?u+' m':u*100+' cm',20+u*kr,H-13);x.shadowBlur=0;
    // 全身の縮小図
    inset=null;if(!s.whole&&!s.gone&&!s.rag){const top=(s.sec.top||1.7)+.05,h=Math.min(190,H*.5),q=h/(top+.05),w=(s.sec.box[1]-s.sec.box[0]+.16)*q,X=W-w-10,Y=H-h-10,x0=s.sec.box[0]-.08;inset={X,Y,w,h,q,x0,y0:-top};
      if(!mini||mini.v!==s.v||mini.h!==h||mini.d!==d){const c=document.createElement('canvas');c.width=Math.ceil(w*d);c.height=Math.ceil(h*d);const y=c.getContext('2d');y.setTransform(d*q,0,0,d*q,-x0*q*d,top*q*d);body(y,s.sec,1/q,null);mini={v:s.v,h,d,c}}
      x.fillStyle='rgba(14,16,26,.82)';x.strokeStyle='rgba(255,255,255,.5)';x.lineWidth=1;x.beginPath();x.roundRect(X,Y,w,h,8);x.fill();x.stroke();x.drawImage(mini.c,X,Y,w,h);x.save();x.beginPath();x.rect(X,Y,w,h);x.clip();const T=p=>[X+(p[0]-x0)*q,Y+(p[1]+top)*q];for(const m of L){const c=T(m.d3.r0||[m.d3.X,m.d3.Y]);x.fillStyle='#7a0a1c';x.beginPath();x.arc(c[0],c[1],2.2,0,6.283);x.fill()}
      const g=s.hitSeg,a=T([g.X-g.dx*2,g.Y-g.dy*2]),b=T([g.X,g.Y]);x.strokeStyle='#ff3d7f';x.lineWidth=2;x.beginPath();x.moveTo(...a);x.lineTo(...b);x.stroke();const v=T([-s.ox/k,-s.oy/k]);x.strokeStyle='#fff';x.lineWidth=1.2;x.strokeRect(v[0],v[1],W/k*q,H/k*q);x.restore()}
    if(live)raf=requestAnimationFrame(frame)}
  return{sync,wake(){if(!raf&&S&&S.on)raf=requestAnimationFrame(frame)},get ox(){return S?S.ox:0},get inset(){return inset},get cav(){return ev&&(performance.now()-t0)/1000<LEN?amp((performance.now()-t0)/1000):0}}};
})(globalThis.M2=globalThis.M2||{});
