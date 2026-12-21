import assert from 'node:assert/strict'
import {upgrade,fillWeek,macros,week,recipesBase} from '../dist/assets/data/menu.js'
import {initialData} from '../dist/assets/data/seed.js'
import {isValidBackup} from '../dist/assets/lib/storage.js'
import {addDays,currentWeek,localDate} from '../dist/assets/lib/dates.js'
import {list,stock,quote,need,prices,offers,rate,group,key,amount,cat,basis,eur,fmt,round,usable,portion,put,remove,update,record,checkout,spend,cook} from '../dist/assets/lib/market.js'
const old=initialData()
old.completions[localDate()]=['fuerza'];old.weights.push({date:localDate(),weight:69.9});old.groceries.push({id:'g0',name:'Pan',quantity:1,unit:'ud'})
assert.ok(isValidBackup(old))
const previous=upgrade(structuredClone(old))
assert.deepEqual(previous.groceries,old.groceries);assert.deepEqual(previous.weights,old.weights);assert.deepEqual(previous.completions,old.completions)
const s=upgrade(initialData())
assert.equal(s.plan.length,35);assert.equal(list(s).length,38)
let full=list(s).reduce((a,x)=>a+quote(s,x).price,0)
assert.ok(full<60);console.log('Full plan',full)
const rice=()=>list(s).find(x=>x.name==='Arroz')
let original=rice().quantity
put(s,{name:'Arroz',quantity:.1,unit:'kg',category:3})
assert.equal(rice().quantity,original-100)
put(s,{name:'Arroz',quantity:.2,unit:'kg',expiry:addDays(localDate(),-1)})
assert.equal(rice().quantity,original-100)
update(s,rice(),{name:'Basmati',group:'Arroz',store:'A',price:1.75,unit:'g',quantity:500,checked:true})
assert.ok(isValidBackup(JSON.parse(JSON.stringify(s))))
checkout(s);assert.equal(rice(),undefined);assert.equal(s.market.prices.length,1);assert.equal(spend(s,currentWeek()).length,1)
record(s,{name:'Arroz largo',group:'Arroz',quantity:1,unit:'kg',price:2.55,store:'B'})
record(s,{name:'Arroz en unidosis',group:'Arroz',quantity:3,unit:'ud',price:1.7,store:'C'})
let options=offers(s,'arroz|g')
assert.equal(options.length,2);assert.equal(options[0].store,'B');assert.equal(rate(options[1]),3.5)
remove(s,list(s)[0]);assert.equal(list(s).length,36)
assert.ok(isValidBackup(JSON.parse(JSON.stringify(s))))
const t=upgrade(initialData());t.market.config.days=5;t.market.config.only=true
console.log('5 lunches',list(t).length, list(t).reduce((a,x)=>a+quote(t,x).price,0))
for(let row of list(t))update(t,row,{checked:true})
checkout(t);assert.equal(list(t).length,0)
assert.ok(cook(t,t.recipes.find(r=>r.id==='base-9'),1,'nevera',localDate()))
assert.equal(list(t).length,0)
assert.ok(isValidBackup(JSON.parse(JSON.stringify(t))))
const malformed={...t,plan:[{date:'bad'}]};assert.ok(!isValidBackup(malformed))
const stats=week.map(day=>day.filter((_,i)=>i!==1).map(i=>macros(recipesBase[i])).reduce((a,b)=>a.map((n,j)=>n+b[j])))
console.log('Mean daily',stats.reduce((a,b)=>a.map((n,j)=>n+b[j])).map(v=>v/7))
assert.ok(stats.every(([k,p])=>p>=110&&p<=140))
console.log('OK')
import {syncPurchases} from '../dist/assets/lib/market.js'
const before=initialData()
before.purchases=[{id:'p0',date:localDate(),store:'A',product:'Arroz',quantity:1,unit:'kg',totalPrice:2.1},{id:'p1',date:localDate(),store:'B',product:'Agua',unit:'l',totalPrice:3}]
before.receipts=[{id:'rec1',purchaseIds:['p0']}]
before.pantry=[{id:'p',name:'Jabón',quantity:0,unit:'ud',habitual:true,minStock:1,restockQuantity:2}]
const u=upgrade(before)
syncPurchases(u);syncPurchases(u)
assert.equal(u.market.prices.length,1)
assert.equal(offers(u,'arroz|g')[0].price,2.1)
assert.equal(spend(u,currentWeek()).length,2)
const soap=list(u).find(i=>i.name==='Jabón')
assert.equal(soap.quantity,2)
update(u,soap,{checked:true,price:4,store:'C'})
checkout(u);syncPurchases(u)
assert.equal(spend(u,currentWeek()).length,3)
assert.equal(u.purchases.length,3)
assert.equal(u.market.prices.length,2)
assert.ok(!list(u).some(i=>i.name==='Jabón'))
assert.deepEqual(u.receipts,[{id:'rec1',purchaseIds:['p0']}])
assert.equal(upgrade(u).recipes.length,u.recipes.length)
