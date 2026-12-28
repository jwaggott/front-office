import {execFileSync} from 'node:child_process';
import {cpSync,existsSync,mkdtempSync,mkdirSync,readFileSync,renameSync,rmSync,writeFileSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const source=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const destination=process.argv[2] && resolve(process.argv[2]);
if (!destination || destination.split('/').at(-1)!=='front-office') {
  throw Error('Supply the generated front-office folder in the jwaggott.github.io checkout.');
}
const portfolio=dirname(destination);
const git=(cwd,...args)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
if (git(source,'remote','get-url','origin')!=='https://github.com/jwaggott/front-office.git' || git(portfolio,'remote','get-url','origin')!=='https://github.com/jwaggott/jwaggott.github.io.git') {
  throw Error('Use the Front Office source and portfolio repositories owned by jwaggott.');
}
if (git(source,'status','--porcelain')) throw Error('Commit the tested source before preparing a release.');
if (git(portfolio,'status','--porcelain','--','front-office')) throw Error('The existing generated game has local changes. Commit or resolve them first.');
if (existsSync(destination)) {
  const marker=join(destination,'RELEASE.json');
  if (!existsSync(marker) || JSON.parse(readFileSync(marker,'utf8')).source_repository!=='https://github.com/jwaggott/front-office') {
    throw Error('The destination is not a recognised generated Front Office release.');
  }
}
const commit=git(source,'rev-parse','HEAD');
execFileSync(process.execPath,['scripts/build-pages.mjs'],{cwd:source,stdio:'inherit'});
mkdirSync(portfolio,{recursive:true});
const staging=mkdtempSync(join(portfolio,'.front-office-release-'));
const previous=staging+'.previous';
try {
  cpSync(join(source,'dist/pages'),staging,{recursive:true});
  writeFileSync(join(staging,'RELEASE.json'),JSON.stringify({source_repository:'https://github.com/jwaggott/front-office',source_commit:commit,public_url:'https://jwaggott.github.io/front-office/',hosting:'static',data:'bundled dated evidence',feedback:'local downloads'},null,2)+'\n');
  if (existsSync(destination)) renameSync(destination,previous);
  try { renameSync(staging,destination); }
  catch (error) { if(existsSync(previous))renameSync(previous,destination); throw error; }
  rmSync(previous,{recursive:true,force:true});
} finally {
  rmSync(staging,{recursive:true,force:true});
}
console.log('Prepared '+destination+' from '+commit+'. Review and commit the generated release in the portfolio checkout.');
