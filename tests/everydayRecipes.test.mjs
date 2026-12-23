import test from 'node:test'
import assert from 'node:assert/strict'
import {initialData} from '../dist/assets/data/seed.js'
import {upgrade,macros} from '../dist/assets/data/menu.js'
import {everydayRecipes} from '../dist/assets/data/habitual.js'
import {list,stock,cook,put,quote} from '../dist/assets/lib/market.js'
import {recipeDetail} from '../dist/assets/screens/recipes.js'
import {localDate} from '../dist/assets/lib/dates.js'

test('Colección de recetas: actualización aditiva con datos de compras, despensa y gimnasio intactos',()=>{
 const s=upgrade(initialData())
 // Simular una instalación previa a la incorporación de la colección.
 delete s.habitualRecipePack
 s.recipes=s.recipes.filter(r=>!everydayRecipes.some(x=>x.id===r.id))
 s.recipes.push({id:'mio',name:'Mi receta propia',servings:1,ingredients:[{name:'Arroz',quantity:50,unit:'g'}],method:'Mi método'})
 s.market.config=null
 s.purchases=[{id:'p1',date:localDate(),store:'Tienda',product:'Patata',quantity:2,unit:'kg',totalPrice:3}]
 put(s,{name:'Patata',quantity:2,unit:'kg'})
 s.weights.push({date:localDate(),weight:71})
 s.workouts.push({date:localDate(),routineId:'A',note:'Prueba'})
 s.market.prices.push({id:'q',date:localDate(),store:'Tienda',name:'Arroz',quantity:1,unit:'kg',price:1})
 const before=structuredClone(s)
 const updated=upgrade(s)
 assert.equal(updated.recipes.length,before.recipes.length+5)
 assert.deepEqual(updated.recipes.slice(5),before.recipes)
 assert.deepEqual(updated.recipes.slice(0,5),everydayRecipes)
 const {recipes:_,habitualRecipePack:__,...rest}=updated
 const {recipes:___,...expected}=before
 assert.deepEqual(rest,expected)
 assert.deepEqual(list(updated),[])
 // Ni los cambios posteriores, ni eliminar una receta, se deshacen al reabrir la app.
 updated.recipes[0].method='Mi versión'
 updated.recipes.splice(1,1)
 const reopened=upgrade(JSON.parse(JSON.stringify(updated)))
 assert.deepEqual(reopened,JSON.parse(JSON.stringify(updated)))
})

test('Si ya existe una receta con el mismo nombre se conserva la propia',()=>{
 const s=upgrade(initialData())
 delete s.habitualRecipePack
 s.recipes=s.recipes.filter(r=>!everydayRecipes.some(x=>x.id===r.id))
 const own={...structuredClone(everydayRecipes[0]),id:'mi-batido',method:'Personalizado'}
 s.recipes.push(own)
 upgrade(s)
 assert.deepEqual(s.recipes.filter(r=>r.name===own.name),[own])
})

test('Todas las recetas tienen una ración, estimación nutricional y se pueden preparar con sus ingredientes',()=>{
 for(const r of everydayRecipes){
  assert.equal(r.servings,1)
  assert.ok(macros(r).every(Number.isFinite))
  const s=upgrade(initialData())
  for(const i of r.ingredients)put(s,{...i,name:'Formato: '+i.name,group:i.name,quantity:i.quantity*2})
  assert.match(recipeDetail(s,r.id),/Ingredientes disponibles/)
  assert.match(recipeDetail(s,r.id),/Por ración \(aprox\.\)/)
  assert.ok(cook(s,r,1,'nevera',localDate()))
  for(const i of r.ingredients)assert.equal(stock(s).find(x=>x.name===i.name&&x.unit===i.unit).quantity,i.quantity)
 }
})

test('El kéfir por peso mantiene las estimaciones sin inventar un precio por kilo',()=>{
 const s=upgrade(initialData())
 assert.equal(quote(s,{name:'Kéfir natural',quantity:200,unit:'g'}).price,null)
 assert.ok(quote(s,{name:'Kéfir natural',quantity:200,unit:'ml'}).price>0)
})
