import {createClient} from 'npm:@supabase/supabase-js@2'
import {scan,delay} from './core.mjs'
const env=(k:string)=>Deno.env.get(k)
const url='https://jidaolfifimuntujuocs.supabase.co'
const headers={'Access-Control-Allow-Origin':'https://andrey1904-dev.github.io',
 'Access-Control-Allow-Headers':'authorization,apikey','Cache-Control':'no-store'}
const clock=()=>Math.floor(Date.now()/1000)
Deno.serve(async req=>{
 const reply=(data:unknown,status=200)=>Response.json(data,{headers,status})
 if(req.method==='OPTIONS') return reply(null)
 if(env('SUPABASE_URL')!==url) return reply(null,503)
 const db=createClient(url,env('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false}})
 const table=()=>db.from('radar')
 try {
   if(req.method==='GET'){
     const token=req.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1]
     if(!token || !env('OWNER_ID')) return reply(null,401)
     const {data,error}=await db.auth.getUser(token)
     if(error || data.user?.id!==env('OWNER_ID')) return reply(null,403)
     const {data:row}=await table().select('snapshot').single()
     return reply(row?.snapshot?.until>clock()?row.snapshot:null)
   }
   if(req.method!=='POST'|| !env('RADAR_CRON') || req.headers.get('x-cron')!==env('RADAR_CRON')) return reply(null,403)
   const cfg=JSON.parse(env('WATCH')||'null')
   if(!cfg || ![cfg.server,cfg.item].every(n=>Number.isSafeInteger(n)&&n>=0)) return reply(null,503)
   const now=clock()
   const {data:lock,error}=await table().update({next_at:now+900}).lte('next_at',now).select().maybeSingle()
   if(error||!lock) return reply(null,error?503:202)
   const res=await fetch('https://api.arizonamarket.fun/market?server='+cfg.server+'&item='+cfg.item,
     {signal:AbortSignal.timeout(12000),redirect:'error'})
   if(!res.ok){
     await table().update({snapshot:null,next_at:delay(res.status,res.headers.get('retry-after'),now)}).eq('id',true)
     return reply(null,503)
   }
   const snapshot=scan(await res.json(),cfg,clock())
   const b=snapshot.best
   const fingerprint=JSON.stringify([cfg.server,cfg.item,cfg.currency,b?.enchant,b?.ask,b?.bid,b?.n,b?.gain])
   const send=b && b.until>clock() && b.gain>=(cfg.minGain??1) && fingerprint!==lock.alerted &&
     env('BOT_TOKEN') && /^[1-9]\d+$/.test(env('OWNER_CHAT')||'')
   const saved=await table().update({snapshot,next_at:now+150,alerted:send?fingerprint:lock.alerted}).eq('id',true)
   if(saved.error) return reply(null,503)
   if(send){
     const result=await fetch('https://api.telegram.org/bot'+env('BOT_TOKEN')+'/sendMessage',{
       method:'POST',redirect:'error',signal:AbortSignal.timeout(5000),headers:{'Content-Type':'application/json'},
       body:JSON.stringify({chat_id:env('OWNER_CHAT'),text:
       'Сервер '+cfg.server+' · #'+cfg.item+' '+b.enchant+' · '+b.n+' шт. '+b.ask+' → '+b.bid+' за штуку. Расчётная разница '+b.gain+' '+cfg.currency+'. Проверь наличие.'})})
     if(!result.ok) return reply(null,502)
   }
   return reply(true)
 }catch{return reply(null,503)}
})
