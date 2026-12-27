import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {CheckpointClient} from './checkpoint-client.mjs';
const sha = 'a'.repeat(64), token = 'b'.repeat(32), origin='http://localhost';
test('reject remote endpoints, credentials, missing identity', () => {
  const options = {url:'https://example.com',token,origin,modelId:'test',sha256:sha};
  assert.throws(()=>new CheckpointClient(options));
  assert.throws(()=>new CheckpointClient({...options,url:'http://127.0.0.1:1234',sha256:''}));
});
test('local fixture exercises identity, credentials and fail-closed response', async () => {
  const model={model_id:'test',device:'cpu',checkpoint_sha256:sha};
  let wrong=false, calls=0;
  const server=createServer((req,res)=>{
    assert.equal(req.headers.authorization,'Bearer '+token); assert.equal(req.headers.origin,origin); calls++;
    res.setHeader('Content-Type','application/json');
    res.end(JSON.stringify(req.url==='/api/model'?model:{answer:'fixture',generated_tokens:1,model:{...model,checkpoint_sha256:wrong?'c'.repeat(64):sha}}));
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  try {
    const client=new CheckpointClient({url:'http://127.0.0.1:'+server.address().port,token,origin,modelId:'test',sha256:sha});
    assert.equal((await client.chat('hello')).answer,'fixture');
    wrong=true; await assert.rejects(client.chat('hello'),/identity mismatch/); assert.equal(calls,4);
  } finally {await new Promise(r=>server.close(r));}
});
