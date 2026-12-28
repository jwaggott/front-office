const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
require('node:child_process').execFileSync(process.execPath,['scripts/build-pages.mjs']);
const html=fs.readFileSync('dist/pages/index.html','utf8');
assert(html.indexOf('static-hosting.js')<html.indexOf('engine.js'));
assert(html.indexOf('pages.js')>html.indexOf('retro.js'));
for(const file of ['review.html','app.js','assets.js','v3.js','style.css'])assert(!fs.existsSync('dist/pages/'+file),file);
assert(html.includes('https://jwaggott.github.io/front-office'));
const context={FRONT_OFFICE_STATIC:true,location:{href:'https://jwaggott.github.io/front-office/?team=MIN&room=office'},URL,routeURL:null,privacyCopy:null,Feedback:{},modal(){},download(){},$:()=>({value:'test'})};
vm.runInNewContext(fs.readFileSync('public/pages.js','utf8'),context);
assert.equal(context.routeURL().href,'https://jwaggott.github.io/front-office/');
assert.match(context.privacyCopy(),/no report is sent/);
assert.doesNotMatch(context.Feedback.open.toString(),/send-feedback|delete-feedback/);
console.log('GitHub Pages build, clean URL, private-route exclusion and honest feedback mode passed.');

const crypto=require('node:crypto');
for(const match of html.matchAll(/(?:src|href)="([^"?]+\.(?:js|css))\?v=([a-f0-9]{12})"/g)){
 const expected=crypto.createHash('sha256').update(fs.readFileSync('dist/pages/'+match[1])).digest('hex').slice(0,12);
 assert.equal(match[2],expected,match[1]+' should be tied to its actual contents');
}
assert.equal([...html.matchAll(/<script src=/g)].length,[...html.matchAll(/<script src="[^"?]+\.js\?v=[a-f0-9]{12}"/g)].length);
