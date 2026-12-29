const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const data=JSON.stringify(JSON.parse(read('data.json'))).replace(/</g,'\\u003c');
const html=read('index.html').replace('/*__STYLE__*/',()=>read('style.css'))
 .replace('/*__DATA__*/',()=>data).replace('/*__SCRIPT__*/',()=>read('app.js').replace(/<\/script/gi,'<\\/script'));
fs.writeFileSync(path.join(root,'index.html'),html,'utf8');
console.log('Production site: '+path.join(root,'index.html'));
