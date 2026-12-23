import assert from 'node:assert/strict'
import {scan,delay} from './supabase/functions/radar/core.mjs'
const a={serverId:1,item:4,side:'sell',price:80,count:30,seller:'a',uuid:'a',ostime:990}
const b={...a,side:'buy',price:125,count:12,seller:'b',uuid:'b'}
const cfg={server:1,item:4,currency:'VC$',fee:1000,budget:800}
const run=(patch={},c={},updated=1000)=>scan({updated,listings:[a,a,{...b,...patch}]},{...cfg,...c},1000)
assert.deepEqual(run().best,{gain:325,n:10,cost:800,ask:80,bid:125,enchant:'',until:1290})
assert.equal(run({}, {budget:10000}).best.n,12)
for(const patch of [{serverId:2},{item:5},{ostime:699},{ostime:1001},{uuid:'a'},{seller:'A'},{enchant:1},{count:0},{price:88}]) assert.equal(run(patch).best,null)
assert.equal(run({},{budget:79}).best,null)
assert.throws(()=>run({},{},699))
assert.throws(()=>run({},{fee:-1}))
assert.equal(delay(429,'1800',1000),2800)
assert.equal(delay(503,null,1000),1900)
assert.equal(delay(403,null,1000),2147483647)
console.log('17 cloud checks passed')
