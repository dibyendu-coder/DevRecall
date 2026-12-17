import { mkdtemp, copyFile, writeFile, rm, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { verifyRepository, executeSnapshot } from '../packages/verification/repository.ts';

if(!process.argv.includes('--approve-tests')) throw Error('Review the fixtures before approving tests.');
const saveReceipt=process.argv.includes('--save-receipt') || undefined;
const results=[];
for(const name of ['boundary','retry']){
  const fixture=join('benchmarks','fixtures',name);
  const workspace=await mkdtemp(join(tmpdir(),'dr-controls-'));
  const options={runner:'node',test:'cases.mjs',source:'subject.mjs',approveTests:true};
  try {
    for(const stage of ['base','attempt','fixed']){
      const root=join(workspace,stage);
      await mkdir(root);
      await copyFile(join(fixture,stage+'.mjs'),join(root,options.source));
      await copyFile(join(fixture,options.test),join(root,options.test));
    }
    const attempt=await executeSnapshot({...options,root:join(workspace,'attempt')});
    const receipt=await verifyRepository({...options,baseRoot:join(workspace,'base'),root:join(workspace,'fixed'),saveReceipt});
    if(attempt.exit!==1 || attempt.harness!==receipt.red.harness ||
      [receipt.red,receipt.green].some(x=>x.revision===attempt.revision)) throw Error('Unexpected control outcome');
    results.push({name,attempt,receipt});
    console.log(name,[receipt.red,attempt,receipt.green].map(x=>[x.passed,x.failed,x.exit]),receipt.digest);
  } finally {await rm(workspace,{recursive:true,force:true});}
}
if(saveReceipt) await writeFile('docs/verification/controls.json',JSON.stringify(results,null,2)+'\n');
