import {createHash} from "node:crypto";
import {relative} from 'node:path';
import {cpSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
const output='dist/pages';
rmSync(output,{recursive:true,force:true});mkdirSync(output,{recursive:true});
cpSync('public',output,{recursive:true,filter:source=>!['review.html','app.js','assets.js','v3.js','style.css'].includes(relative('public',source))});
let html=readFileSync(output+'/index.html','utf8');
html=html.replace('<script src="engine.js', '<script src="static-hosting.js"></script><script src="engine.js');
html=html.replace('</body>','<script src="pages.js"></script></body>');
html=html.replaceAll('https://front-office-gm.singlecookie4.chatgpt.site','https://jwaggott.github.io/front-office');
// Give changed scripts and styles new URLs even when the display version is unchanged.
html=html.replace(/(src|href)="([^"?#]+\.(?:js|css))(?:\?[^"#]*)?"/g,(match,attribute,file)=>{
 const contents=readFileSync(output+'/'+file);
 const digest=createHash('sha256').update(contents).digest('hex').slice(0,12);
 return `${attribute}="${file}?v=${digest}"`;
});
writeFileSync(output+'/index.html',html);writeFileSync(output+'/.nojekyll','');
console.log('Built GitHub Pages frontend at '+output);
