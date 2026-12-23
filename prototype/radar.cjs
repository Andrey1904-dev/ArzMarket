const fs=require('node:fs'),http=require('node:http')
const html=fs.readFileSync(__dirname+'/Radar.html','utf8')
if(process.argv.includes('--test')){
 const script=html.split('<script>')[1].split('</script>')[0]
 new Function(script)
 const scan=new Function(script.split('const $=')[0]+';return scan')()
 const a={uuid:'1:1',serverId:1,item:5,price:80,count:100,ostime:1000,side:'sell',seller:'a'}
 const b={...a,price:125,side:'buy',uuid:'1:2',seller:'b',count:50}
 const run=(o={},c={})=>scan([a,{...b,...o}],{server:'',item:'',fee:0,profit:0,age:10,...c},1000).deals
 const assert=require('node:assert/strict')
 assert.equal(run()[0].gain,2250)
 assert.equal(run({},{budget:800,fee:10})[0].gain,325)
 for(const x of [{serverId:0},{item:6},{enchant:'+5'},{ostime:1},{count:0},{uuid:a.uuid},{seller:'a'},{price:79}])assert.equal(run(x).length,0)
 console.log('10 checks passed');process.exit()
}
const server=http.createServer(async(req,res)=>{
 if(req.headers.host!=='127.0.0.1:18764'||req.method!=='GET'){res.writeHead(403);return res.end()}
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Frame-Options','DENY')
 if(req.url==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(html)}
 if(!/^\/market(?:\?(?:server=\d+&?)?(?:item=\d+)?)?$/.test(req.url)){res.writeHead(404);return res.end()}
 try{
 const r=await fetch('https://api.arizonamarket.fun'+req.url,{signal:AbortSignal.timeout(40000),redirect:'error'})
 const body=await r.text()
 res.writeHead(r.status,{'Content-Type':'application/json','X-Content-Type-Options':'nosniff'});res.end(body)
 }catch(e){console.log(e.cause?.code||e.message);res.writeHead(502);res.end()}
})
server.listen(18764,'127.0.0.1',()=>{console.log('http://127.0.0.1:18764/');if(!process.argv.includes('--silent'))require('child_process').execFile('explorer.exe',['http://127.0.0.1:18764/'])})

