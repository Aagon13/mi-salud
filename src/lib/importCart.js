import {normalizeName as norm,uid,toBase,unitGroup} from './helpers.js'
import {key,group,round,put,syncPurchases,usable} from './market.js'
import {info} from '../data/menu.js'

function check(test,message='Revisa el formato del archivo de compra.'){
 if(!test)throw Error(message)
}
const label=(s,n=80)=>{
 check(typeof s==='string'&&s.trim().length>0&&s.length<=n&&!/[\x00-\x1f<>]/.test(s))
 return s.trim()
}
const number=v=>Number.isFinite(v)&&v>0&&v<=100000
const units=['g','kg','ud','ml','l']
export function readCart(t){
 check(t?.format==='mi-salud.compra.v1','Elige un archivo de compra de Mi Salud. Las copias completas se gestionan desde Mi progreso.')
 const store=label(t.store),date=label(t.date,10),id=label(t.id)
 check(/^[a-z0-9_-]+$/i.test(id)&&/^\d{4}-\d\d-\d\d$/.test(date)&&Number.isFinite(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date)
 check(Array.isArray(t.items)&&t.items.length>0&&t.items.length<=100)
 const items=t.items.map(x=>{
  check(x&&number(x.quantity)&&units.includes(x.unit)&&Number.isSafeInteger(x.cents)&&x.cents>0&&x.cents<=10000000)
  const name=label(x.name),group=label(x.group||name)
  const item={name,group,store,quantity:x.quantity,unit:x.unit,price:x.cents/100,category:info(group)?.category??5}
  if(x.note)item.note=label(x.note,240)
  if(x.pieces!=null){check(Number.isInteger(x.pieces)&&number(x.pieces)&&x.unit!=='ud');item.pieces=x.pieces}
  if(x.ask!=null){check(units.includes(x.ask));item.ask=x.ask}
  if(x.confirmName)item.confirmName=label(x.confirmName)
  if(x.suggestion!=null){check(number(x.suggestion));item.suggestion=x.suggestion}
  return item
 })
 check(t.items.reduce((v,x)=>v+x.cents,0)===t.totalCents,'El total no coincide con los productos. No se ha cargado nada.')
 const atHome=t.atHome??[]
 check(Array.isArray(atHome)&&atHome.length<=70)
 const basics=atHome.map(name=>{
   const food=info(label(name))
   check(food,'Revisa el nombre de los básicos.')
   return {name:food.name,unit:food.unit,auto:true,id:'auto:'+key(food)}
 })
 return {id:'import-'+id,date,store,items,total:t.totalCents/100,basics}
}
export function imported(s,t){
 return s.market.bills.some(b=>b.id===t.id)||(s.purchases||[]).some(p=>p.receiptId===t.id)
}
export function matches(s,t,x){
 return (s.purchases||[]).some(p=>p.date===t.date&&norm(p.store)===norm(t.store)&&
   (norm(p.product)===norm(x.name)||norm(p.group||p.product)===norm(group(x)))&&
   (p.totalPrice==null||Math.round(p.totalPrice*100)===Math.round(x.price*100)))
}
function reconcile(s,x){
 const k=key(x)
 delete s.market.overrides['auto:'+k]
 let pending=toBase(x.quantity,x.unit)
 s.groceries=s.groceries.filter(g=>{
  if(key(g)!==k||pending<=0)return true
  const rest=round(toBase(g.quantity,g.unit)-pending)
  pending=Math.max(0,-rest)
  if(rest<=0)return false
  g.quantity=round(rest/toBase(1,g.unit))
  g.checked=false
  delete g.price
  return true
 })
}
export function applyCart(s,t,choices,basics=[]){
 check(!imported(s,t),'Esta compra ya está registrada.')
 check(choices.length===t.items.length)
 const bill={date:t.date,id:t.id,store:t.store,items:[]}
 // Construir primero una copia completa para que un error no deje media compra guardada.
 const next=structuredClone(s)
 for(const [i,raw] of t.items.entries()){
  const choice=choices[i]
  if(choice.skip)continue
  const x={...raw}
  if(choice.amount!=null){
    check(number(choice.amount)&&units.includes(x.ask),'Comprueba las cantidades del ticket.')
    if(x.ask==='ud'&&x.unit!=='ud'){check(Number.isInteger(choice.amount),'El número de piezas debe ser entero.');x.pieces=choice.amount}
    else {x.quantity=choice.amount;x.unit=x.ask}
  }
  if(x.confirmName&&choice.confirm){
    x.name=x.group=x.confirmName
    x.category=info(x.name)?.category??5
    x.quantity=x.suggestion||x.quantity
    x.unit='ud'
    delete x.note
  }
  const id=uid()
  const p={id,receiptId:t.id,store:t.store,date:t.date,product:x.name,group:group(x),unit:x.unit,quantity:x.quantity,totalPrice:x.price}
  if(x.note)p.note=x.note
  ;(next.purchases??=[]).push(p)
  bill.items.push({...x,id,purchaseId:id,est:false})
  if(!choice.onlyCost){
    const food=x.pieces?{...x,quantity:x.pieces,unit:'ud'}:x
    put(next,food)
    reconcile(next,food)
  }
 }
 check(bill.items.length,'Selecciona al menos un artículo.')
 for(const i of basics){if(t.basics[i])covered(next,t.basics[i])}
 next.market.bills.push(bill)
 syncPurchases(next)
 return next
}
export function covered(s,g){
 // Una respuesta afirmativa no implica un peso medido ni una compra.
 if(!g.auto)return
 if(!s.market.exclude.includes(g.id))s.market.exclude.push(g.id)
 delete s.market.overrides[g.id]
 const name=group(g)
 const known=s.pantry.some(p=>norm(group(p))===norm(name)&&usable(p)&&(p.quantity>0||p.stockStatus))
 if(!known)s.pantry.push({id:uid(),name,group:name,unit:unitGroup(g.unit),quantity:0,stockStatus:'available',updatedAt:new Date().toISOString()})
}

