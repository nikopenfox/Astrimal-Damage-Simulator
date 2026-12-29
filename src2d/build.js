// node src2d/build.js:src2d の部品を1つにまとめ、index.html の印のあいだに入れる(外の道具は要らない)
const fs=require('fs'),path=require('path'),d=__dirname,f=path.join(d,'..','index.html'),A='<!-- M2D:BEGIN(src2d/build.js が入れる。直接は直さない) -->',B='<!-- M2D:END -->';
const js=['vendor/delaunator.min.js','geom.js','mesh.js','fem.js','particles.js','tank.js','full.js','body.js','ragdoll.js','star.js','view.js'].map(n=>fs.readFileSync(path.join(d,n),'utf8').trim()).join('\n');
if(/<\/script/i.test(js))throw Error('</script が入っている');
let h=fs.readFileSync(f,'utf8');const i=h.indexOf(A),j=h.indexOf(B);if(i<0||j<i)throw Error('印がない');
h=h.slice(0,i)+A+'\n<script>\n'+js+'\n</script>\n'+h.slice(j);fs.writeFileSync(f,h);console.log('index.html',h.length,'2D',js.length);
