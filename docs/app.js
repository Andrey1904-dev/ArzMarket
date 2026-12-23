const root='https://jidaolfifimuntujuocs.supabase.co'
const form=document.querySelector('form'), state=document.querySelector('#state'),
 info=document.querySelector('#info'), logout=document.querySelector('#exit')
let token='', snapshot=null
const fmt=n=>n.toLocaleString('ru')
function draw(){
 if(!token)return
 const x=snapshot
 if(!x || x.until<=Date.now()/1000){
   state.textContent='Нет свежих данных'
   info.textContent='Ожидаем обновления рынка.'
   return
 }
 const b=x.best
 state.textContent=b?'+'+fmt(b.gain)+' '+x.currency:'Нет подходящих пар'
 info.textContent='Сервер '+x.server+' · Предмет #'+x.item+' · '+new Date(x.updated*1000).toLocaleString('ru')+
 '\nБюджет '+fmt(x.budget)+' '+x.currency+' · Комиссия '+x.fee/100+'%'+
 (b?'\nЗаточка '+(b.enchant||'—')+' · '+fmt(b.n)+' шт. · '+fmt(b.ask)+' → '+fmt(b.bid)+' за шт.\nЗатраты '+fmt(b.cost)+' '+x.currency:'')
}
async function refresh(){
 if(!token)return
 const current=token
 try{
  const r=await fetch(root+'/functions/v1/radar',{headers:{authorization:'Bearer '+token},signal:AbortSignal.timeout(10000)})
  if(current!==token)return
  if([401,403].includes(r.status))return logout.click()
  const data=r.ok?await r.json():null
  if(current===token)snapshot=data
 }catch{snapshot=null}
 draw()
}
logout.onclick=()=>{token='';snapshot=null;form.style.display='';logout.hidden=true;state.textContent='Нет свежих данных';info.textContent='Войдите в личный радар.'}
if(window.publicKey){
 form.hidden=false
 logout.click()
 form.onsubmit=async e=>{
  e.preventDefault()
  const [email,password,button]=form.elements
  button.disabled=true
  try{
   const r=await fetch(root+'/auth/v1/token?grant_type=password',{method:'POST',
    headers:{apikey:window.publicKey,'Content-Type':'application/json'},
    body:JSON.stringify({email:email.value,password:password.value}),signal:AbortSignal.timeout(10000)})
   if(!r.ok)throw Error()
   token=(await r.json()).access_token
   if(!token)throw Error()
   form.style.display='none';logout.hidden=false
   await refresh()
  }catch{info.textContent='Вход не выполнен. Проверьте данные и соединение.'}
  finally{form.reset();button.disabled=false}
 }
 setInterval(refresh,60000)
 setInterval(draw,1000)
}
