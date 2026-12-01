/* Atomic browser-local career saves with optimistic revision checks. */
const Saves=(()=>{
let connection,queue=Promise.resolve();const fingerprints=new WeakMap();
const fingerprint=state=>JSON.stringify(state, (key,value)=>key==='_saveRevision'?undefined:value);
function open(){if(!connection)connection=new Promise((resolve,reject)=>{const r=indexedDB.open('front-office-careers',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('saves'))r.result.createObjectStore('saves')};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});return connection}
async function rawRead(key){const db=await open();return new Promise((resolve,reject)=>{const r=db.transaction('saves','readonly').objectStore('saves').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function read(key){let state=await rawRead(key);if(state?.careerKey)state=await rawRead(state.careerKey);if(state&&typeof state==='object')fingerprints.set(state,fingerprint(state));return state}
function unchanged(state){return fingerprints.get(state)===fingerprint(state)}
function write(key,state){const copy=structuredClone(state),signature=fingerprint(state);queue=queue.catch(()=>{}).then(async()=>{const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction('saves','readwrite'),store=tx.objectStore('saves'),r=store.get(key);let conflict=false;r.onsuccess=()=>{const actual=r.result?._saveRevision||0,expected=state._saveRevision||0;if(actual!==expected){conflict=true;tx.abort();return}copy._saveRevision=actual+1;store.put(copy,key);store.put({careerKey:key},'front-office-v64')};tx.oncomplete=()=>{state._saveRevision=copy._saveRevision;fingerprints.set(state,signature);resolve()};tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(Error(conflict?'This career changed in another tab. Reload before making another decision. Your newer saved career has been protected.':'Could not save this career.'))})});return queue}
async function keys(){
 const db=await open();
 return new Promise((resolve,reject)=>{
  const request=db.transaction('saves','readonly').objectStore('saves').getAllKeys();
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error);
 });
}
return{keys,read,write,unchanged,flush:()=>queue};})();
