const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('a cached pre-scrimmage entry page can load the current one-drive interface',()=>{
 const listeners={},context=vm.createContext({structuredClone,Date,console,sessionStorage:{getItem(){return null},setItem(){}},document:{addEventListener(type,callback){listeners[type]=callback},querySelector(){return null}},heading:(label,title)=>'<h1>'+title+'</h1>',esc:String,render(){}});
 // Old HTML lists the drive scripts but has no coach-game scripts.
 for(const name of ['drive-engine','drive-ui'])vm.runInContext(fs.readFileSync('public/'+name+'.js','utf8'),context);
 assert.match(vm.runInContext('drivePage()',context),/Call the next play/);
 const button={disabled:false,dataset:{drivePlay:'short'}};
 listeners.click({target:{closest(){return button}}});
 assert.equal(vm.runInContext('practiceDrive.calls.length',context),1);
});

test('cached balanced scrimmage scripts remain usable without the new roster module',()=>{
 const context=vm.createContext({structuredClone});
 for(const name of ['drive-engine','coach-game-engine'])vm.runInContext(fs.readFileSync('public/'+name+'.js','utf8'),context);
 assert.equal(vm.runInContext('CoachGameEngine.play(CoachGameEngine.create(1),"short").calls.length',context),1);
});
