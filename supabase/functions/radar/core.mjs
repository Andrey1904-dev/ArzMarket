export function scan({updated,listings}, {server,item,budget,fee,currency}, now) {
  const valid = t => Number.isSafeInteger(t) && now-t >= 0 && now-t <= 300
  const positive = n => Number.isSafeInteger(n) && n>0
  if (!valid(updated) || !Array.isArray(listings) || !positive(budget) ||
      !Number.isInteger(fee) || fee<0 || fee>10000 ||
      !['$','VC$'].includes(currency)) throw Error('invalid snapshot')
  const groups = new Map()
  for (const x of listings) {
    if (x?.serverId!==server || x.item!==item || !valid(x.ostime) ||
        !positive(x.price) || !positive(x.count) || !['sell','buy'].includes(x.side) ||
        typeof x.uuid!=='string' || !x.uuid || typeof x.seller!=='string' || !x.seller.trim() ||
        !['number','string'].includes(typeof (x.enchant ?? ''))) continue
    const key = String(x.enchant ?? '')
    if (!groups.has(key)) groups.set(key,new Map())
    const offers=groups.get(key)
    if (!offers.has(x.uuid) || offers.get(x.uuid).ostime<x.ostime) offers.set(x.uuid,x)
  }
  if (listings.length && !groups.size) throw Error('no valid offers')
  let best=null
  for (const [enchant,map] of groups) {
    const rows=[...map.values()]
    const buys=rows.filter(x=>x.side==='buy')
    for (const a of rows.filter(x=>x.side==='sell')) {
      for (const b of buys) {
        if (b.price<=a.price || a.seller.trim().toLowerCase()===b.seller.trim().toLowerCase()) continue
        const n=Math.min(a.count,b.count,Math.floor(budget/a.price))
        if (!n || !Number.isSafeInteger(n*b.price)) continue
        const cost=n*a.price
        const gain=Number(BigInt(n*b.price)*BigInt(10000-fee)/10000n)-cost
        if (gain>(best?.gain??0)) best={enchant,n,cost,gain,ask:a.price,bid:b.price,
          until:Math.min(updated,a.ostime,b.ostime)+300}
      }
    }
  }
  return {server,item,currency,budget,fee,updated,best,until:best?.until??updated+300}
}

export function delay(status,retry,now) {
  if ([401,403,451].includes(status)) return 2147483647
  return now+Math.max(900,Number(retry)||Math.ceil(Date.parse(retry)/1000-now)||0)
}
