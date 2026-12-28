const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
test('interface sounds default to muted and tolerate unsupported audio',()=>{
 const values=new Map();
 const context=vm.createContext({window:{},localStorage:{getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)}});
 vm.runInContext(fs.readFileSync('public/ui-sounds.js','utf8'),context);
 assert.equal(vm.runInContext('OfficeAudio.isEnabled()',context),false);
 vm.runInContext('OfficeAudio.setEnabled(true); OfficeAudio.play("stamp")',context);
 assert.equal(values.get('front-office-interface-sound'),'true');
 vm.runInContext('OfficeAudio.setEnabled(false)',context);
 assert.equal(values.get('front-office-interface-sound'),'false');
});
