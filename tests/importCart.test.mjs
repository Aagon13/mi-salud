import test from 'node:test'
import assert from 'node:assert/strict'
import {readCart,applyCart,covered,imported,matches} from '../dist/assets/lib/importCart.js'
import {initialData} from '../dist/assets/data/seed.js'
import {upgrade} from '../dist/assets/data/menu.js'
import {localDate,currentWeek} from '../dist/assets/lib/dates.js'
import {list,spend,update} from '../dist/assets/lib/market.js'
import {isValidBackup} from '../dist/assets/lib/storage.js'
const data={format:'mi-salud.compra.v1',id:'demo',store:'Tienda',date:localDate(),totalCents:295,atHome:['Ajo'],
items:[{name:'Grano',group:'Arroz',quantity:1,unit:'kg',cents:170},{name:'Fruta',group:'Manzana',quantity:0.6,unit:'kg',cents:125,ask:'ud'}]}
const t=readCart(data),fresh=()=>upgrade(initialData())
test('Importar sin reemplazar datos, con unidades de compra y consumo separadas',()=>{
 const s=fresh()
 const rice=list(s).find(x=>x.name==='Arroz')
 update(s,rice,{checked:true})
 s.workouts.push({date:localDate(),routineId:'B',note:'test'})
 const copy=structuredClone(s)
 const a=applyCart(s,t,[{},{amount:3}],[0])
 assert.deepEqual(s,copy)
 assert.deepEqual(a.workouts,s.workouts)
 assert.equal(a.purchases[1].quantity,0.6)
 assert.equal(a.pantry[1].quantity,3)
 assert.equal(a.pantry[2].stockStatus,'available')
 assert.equal(a.pantry[2].quantity,0)
 assert.equal(a.market.prices.length,2)
 assert.equal(spend(a,currentWeek()).length,2)
 assert.equal(list(a).some(i=>['Arroz','Manzana','Ajo'].includes(i.name)),false)
 assert.ok(isValidBackup(a))
 assert.ok(imported(a,t))
 assert.ok(matches(a,t,t.items[0]))
 assert.throws(()=>applyCart(a,t,[{},{}]))
})
test('Importación parcial, solo gasto y comprobación de básicos sin dobles entradas',()=>{
 const s=fresh()
 const a=applyCart(s,t,[{onlyCost:true},{skip:true}])
 assert.equal(a.pantry.length,0)
 assert.equal(a.purchases.length,1)
 const g=list(a)[0]
 covered(a,g);covered(a,g)
 assert.equal(a.pantry.length,1)
 assert.equal(list(a).find(v=>v.id===g.id),undefined)
})
test('Rechazar cantidades erróneas y totales incoherentes antes de guardar',()=>{
 for(const patch of [{date:'2022-02-30'},{format:'x'},{items:[]},{totalCents:2},{store:'<i>'},{atHome:['xx']}]){
  assert.throws(()=>readCart({...data,...patch}))
 }
 assert.throws(()=>applyCart(fresh(),t,[{},{amount:1.5}]))
})
test('Compra parcial en la misma unidad de base',()=>{
 const s=fresh()
 s.groceries.push({id:'extra',name:'Arroz',unit:'g',quantity:1500,checked:true})
 const a=applyCart(s,t,[{},{skip:true}])
 assert.equal(a.groceries[0].quantity,500)
 assert.equal(a.groceries[0].checked,false)
})

