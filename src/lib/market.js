import {normalizeName as norm,unitGroup,toBase,joinKey,uid} from './helpers.js'
import {localDate,addDays} from './dates.js'
import {info} from '../data/menu.js'
import {cookRecipe} from './planner.js'
export const round=n=>Math.round(n*1e6)/1e6
export const group=x=>x.group||x.name
export const key=x=>joinKey(group(x),x.unit)
export const factor=u=>u==='ud'?1:1000
export const rate=x=>x.price*factor(x.unit)/toBase(x.quantity,x.unit)
export const portion=(q,u)=>q>=1000&&['g','ml'].includes(u)?{quantity:round(q/1000),unit:u==='g'?'kg':'l'}:{quantity:round(q),unit:u}
export const cat=x=>x.category??info(group(x))?.category??5
export const fmt=n=>n.toLocaleString('es-ES',{maximumFractionDigits:3})
export const amount=x=>fmt(x.quantity)+' '+x.unit
export const eur=x=>x.toLocaleString('es-ES',{style:'currency',currency:'EUR'})
export const basis=x=>({g:'kg',ml:'l',ud:'ud'})[unitGroup(x.unit)]
// Las compras de tickets, voz y carrito comparten el historial de gastos.
// Las ofertas que solo se anotan para comparar nunca cuentan como un gasto.
export function syncPurchases(s){
 const m=s.market
 if(!m)return
 let entries=new Map((s.purchases||[]).map(x=>[x.id,x]))
 let prior=new Map(m.prices.filter(x=>x.source).map(x=>[x.source,x]))
 const quotes=[]
 for(const x of entries.values()){
  if(!(x.quantity>0&&x.totalPrice>0&&x.store&&x.store!=='Sin tienda'))continue
  let old=prior.get(x.id)
  quotes.push({id:'buy-'+x.id,source:x.id,date:x.date,store:x.store,price:x.totalPrice,
    quantity:x.quantity,unit:x.unit,name:x.product,group:old?.group||x.group||x.product,category:old?.category})
 }
 m.prices=[...quotes,...m.prices.filter(x=>!x.source)]
}
export function prices(s,k){
 return s.market.prices.filter(p=>key(p)===k).reverse().sort((a,b)=>b.date.localeCompare(a.date))
}
export function offers(s,k){
 const a=prices(s,k)
 return a.filter((v,i)=>i===a.findIndex(x=>norm(x.store)===norm(v.store)&&norm(x.name)===norm(v.name))).sort((a,b)=>rate(a)-rate(b))
}
export function quote(s,g){
 if(g.price!=null)return {price:g.price,est:false,store:g.store}
 let best=offers(s,key(g)).find(x=>!g.store||norm(x.store)===norm(g.store))
 let item=info(group(g)),r=best?rate(best):item?.unit===unitGroup(g.unit)?item.rate:null
 return {price:r==null?null:Math.round(r*toBase(g.quantity,g.unit)*100/factor(g.unit))/100,est:true,store:g.store||best?.store||''}
}
export const usable=x=>!x.expiry||x.expiry>=localDate()
export const stock=s=>s.pantry.filter(usable).map(x=>({...x,name:group(x)}))
export function need(s,config=s.market.config){
 if(!config)return []
 let sums=new Map(),pots={}
 for(const t of s.prepared)pots[t.recipeId]=(pots[t.recipeId]||0)+t.servings
 for(let p of s.plan.filter(x=>x.date>=config.start&&x.date<addDays(config.start,config.days)&&!x.skip&&!x.eaten&&(!config.only||x.kind==='comida'))){
 let r=s.recipes.find(v=>v.id===p.recipeId);if(!r)continue
 let use=Math.min(pots[r.id]||0,p.servings);pots[r.id]=(pots[r.id]||0)-use
 for(let i of r.ingredients){
 let k=key(i),it=sums.get(k)||{id:'auto:'+k,name:i.name,unit:unitGroup(i.unit),quantity:0,auto:true}
 it.quantity+=toBase(i.quantity,i.unit)*(p.servings-use)/r.servings
 sums.set(k,it)
 }}
 for(let i of stock(s)){
 let it=sums.get(key(i));if(it)it.quantity-=toBase(i.quantity,i.unit)
 }
 return [...sums.values()].filter(x=>round(x.quantity)>0).map(g=>({...g,...portion(g.quantity,g.unit)}))
}
export function list(s){
 let m=s.market||{config:null,exclude:[],overrides:{}}
 const pending=new Map(need(s,m.config).map(g=>[key(g),g]))
 for(const row of s.pantry){
  if(!row.habitual||row.stockStatus==='available'||(row.stockStatus==='low'&&!row.quantity))continue
  const k=key(row),qty=s.pantry.filter(v=>usable(v)&&key(v)===k).reduce((a,v)=>a+toBase(v.quantity,v.unit),0)
  const min=toBase(Math.max(0.01,row.minStock??1),row.unit)
  if(qty>=min)continue
  const due=round(Math.max(min,toBase(row.restockQuantity??1,row.unit))-qty)
  const prev=pending.get(k)
  if(!prev||due>toBase(prev.quantity,prev.unit))pending.set(k,{id:'auto:'+k,auto:true,name:group(row),...portion(due,unitGroup(row.unit))})
 }
 for(const g of s.groceries)pending.delete(key(g))
 return [...s.groceries,...[...pending.values()].filter(x=>!m.exclude.includes(x.id)).map(g=>({...g,...m.overrides[g.id]}))]
}
export function remove(s,x){
 if(x.auto){delete s.market.overrides[x.id];s.market.exclude.push(x.id)}
 else s.groceries=s.groceries.filter(i=>i.id!==x.id)
}
export function update(s,x,fields){
 if(x.auto){let o=s.market.overrides;o[x.id]={...o[x.id],...fields}}
 else Object.assign(x,fields)
}
export function record(s,x){
 if(x.price==null||!x.store)return
 let {name,store,quantity,unit,price,category}=x
 s.market.prices.push({name,store,quantity,unit,price,category,group:group(x),date:localDate(),id:uid()})
}
export function put(s,x){
 let {name,store,quantity,unit,expiry,category}=x
 let found=s.pantry.find(t=>norm(t.name)===norm(name)&&key(t)===key(x)&&(t.expiry||'')===(expiry||'')&&norm(t.store||'')===norm(store||''))
 if(found){found.quantity=round(found.quantity+toBase(quantity,unit)/toBase(1,found.unit));delete found.stockStatus;found.updatedAt=new Date().toISOString()}
 else s.pantry.push({id:uid(),name,group:group(x),quantity,unit,store,category,expiry,updatedAt:new Date().toISOString()})
}
export function checkout(s){
 let rows=list(s).filter(x=>x.checked)
 if(!rows.length)throw Error('Marca algún producto primero.')
 let items=[]
 for(let x of rows){
 let q=quote(s,x)
 const item={...x,...q}
 if(!q.est&&q.price>0){
   item.purchaseId=uid()
   ;(s.purchases??=[]).push({id:item.purchaseId,date:localDate(),store:x.store||'Sin tienda',
     product:x.name,group:group(x),totalPrice:q.price,quantity:x.quantity,unit:x.unit})
 }
 items.push(item)
 put(s,x)
 if(x.auto)delete s.market.overrides[x.id]
 else remove(s,x)
 }
 s.market.bills.push({items,date:localDate(),id:uid()})
 syncPurchases(s)
}
export function spend(s,start){
 const range=b=>b.date>=start&&b.date<addDays(start,7)
 const extra=s.market.bills.filter(range).flatMap(b=>b.items).filter(i=>!i.purchaseId)
 return [...extra,...(s.purchases||[]).filter(range).map(x=>({name:x.product,price:x.totalPrice,store:x.store}))]
}
export function cook(s,r,n,location,day,eat=false){
 let pantry=stock(s).sort((a,b)=>(a.expiry||'9999').localeCompare(b.expiry||'9999'))
 let copy={pantry,prepared:[]}
 if(!cookRecipe(copy,r,n,location,day))return false
 pantry.forEach(v=>{const x=s.pantry.find(x=>x.id===v.id);if(x.quantity>0&&!v.quantity)delete x.stockStatus;x.quantity=round(v.quantity)})
 if(!eat)s.prepared.push(...copy.prepared)
 return true
}
