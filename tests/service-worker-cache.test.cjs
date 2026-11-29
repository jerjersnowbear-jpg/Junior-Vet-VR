'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8');
for(const hit of [true,false]){
  test('asset lookup stays in active cache; hit='+hit,async()=>{
    const handlers={}; const request={method:'GET',url:'https://example.test/curriculum.js',mode:'cors'};
    let opened=0, network=0, response;
    vm.runInNewContext(source,{
      URL,
      self:{location:{origin:'https://example.test'},addEventListener:(name,fn)=>handlers[name]=fn},
      caches:{match:async()=> 'stale',open:async name=>{
        assert.match(name,/^junior-vet-v/); opened++;
        return {match:async req=>{assert.equal(req,request);return hit?'current':undefined;}};
      }},
      fetch:async req=>{assert.equal(req,request);network++;return 'network';}
    });
    handlers.fetch({request,respondWith:p=>{response=p;}});
    assert.equal(await response,hit?'current':'network');
    assert.equal(opened,1);
    assert.equal(network,hit?0:1);
  });
}
