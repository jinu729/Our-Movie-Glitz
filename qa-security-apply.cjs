const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process');
const verify=process.argv[2]==='verify';
const dirs=[['omg_back','verified-back'],['omg_front','verified-front']];
const allowed=['omg_back/package-lock.json','omg_front/package-lock.json','omg_front/package.json'];
for(const [dir,source] of dirs){
 const root=path.join(process.env.RUNNER_TEMP,source);
 const audit=f=>JSON.parse(fs.readFileSync(f,'utf8')).metadata.vulnerabilities;
 const before=audit(path.join(root,'audit-before.json')),after=audit(path.join(root,'audit-after.json'));
 for(const k of ['total','critical','high'])assert.ok(Number.isInteger(before[k])&&Number.isInteger(after[k])&&after[k]<=before[k],dir+' '+k);
 assert.ok(after.total<before.total);
 console.log(dir,JSON.stringify({before,after}));
 for(const file of dir==='omg_front'?['package.json','package-lock.json']:['package-lock.json']){
  const src=path.join(root,file),dst=path.join(dir,file);
  if(verify)assert.deepEqual(fs.readFileSync(dst),fs.readFileSync(src));
  else {
   if(file==='package.json'){
    const old=JSON.parse(fs.readFileSync(dst)),next=JSON.parse(fs.readFileSync(src));
    old.dependencies={...old.dependencies,'@popperjs/core':'2.11.8'};
    assert.deepEqual(next,old,'Only Popper peer addition permitted');
   }
   fs.copyFileSync(src,dst);
  }
 }
 if(verify){const final=audit(path.join(dir,'audit-final.json'));for(const k of ['total','critical','high'])assert.ok(Number.isInteger(final[k])&&final[k]<=before[k]);console.log('FINAL',dir,JSON.stringify(final));}
}
const changed=cp.execFileSync('git',['diff','--name-only'],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
assert.ok(changed.every(f=>allowed.includes(f)),'Unexpected tracked modifications: '+changed.join(','));
