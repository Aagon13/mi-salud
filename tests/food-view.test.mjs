import test from 'node:test'
import assert from 'node:assert/strict'
import {recipes,recipeDetail} from '../dist/assets/screens/recipes.js'
import {initialData} from '../dist/assets/data/seed.js'
import {upgrade} from '../dist/assets/data/menu.js'
import {kitchen} from '../dist/assets/screens/kitchen.js'

test('Recetas busca sin tildes y solo indica disponibilidad con todas las raciones cubiertas',()=>{
 const s=upgrade(initialData())
 s.recipes=[{id:'a',name:'Crema <casera>',ingredients:[{name:'Brócoli',quantity:400,unit:'g'}],servings:2,habitual:true}]
 s.pantry=[{id:'b',name:'Brócoli',quantity:300,unit:'g'}]
 assert.match(recipes(s),/data-dish="crema &lt;casera&gt; brocoli" data-usual="true" data-ready="false"/)
 assert.match(recipeDetail(s,'a'),/100 g/)
 s.pantry[0].quantity=400
 assert.match(recipes(s),/data-ready="true"/)
 s.pantry[0].expiry='2000-01-01'
 assert.match(recipes(s),/data-ready="false"/)
 delete s.pantry[0].expiry
 s.pantry[0].quantity=0
 s.pantry[0].stockStatus='available'
 assert.match(recipes(s),/Revisar cantidades/)
 assert.match(recipes(s),/data-ready="false"/)
})
test('Las vistas de alimentación conservan los datos y los accesos de uso diario',()=>{
 const s=upgrade(initialData())
 s.pantry=[{id:'b',name:'Brócoli',quantity:300,unit:'g'}]
 const before=structuredClone(s)
 const pantry=kitchen(s,'pantry',{},true)
 for(const a of ['edit-p','consume','repeat'])assert.match(pantry,new RegExp('data-action="'+a+'"'))
 const shop=kitchen(s,'shop',{},true)
 for(const a of ['load-cart','generate','actions'])assert.match(shop,new RegExp('data-action="'+a+'"'))
 const day=kitchen(s,'planner',{},true)
 assert.equal(day.match(/data-action="day"/g).length,7)
 assert.match(day,/aria-current="date"/)
 recipes(s)
 assert.deepEqual(s,before)
})

test('El menú distingue platos pendientes, registrados y opcionales sin cambiar el plan',()=>{
 const s=upgrade(initialData())
 const date=kitchen(s,'planner',{},true).match(/data-id="([\d-]+)" aria-pressed="true"/)[1]
 const slots=s.plan.filter(x=>x.date===date)
 const meal=slots.find(x=>x.id===date+':comida')
 meal.eaten=true
 slots.find(x=>x.id===date+':media').skip=true
 const before=structuredClone(s.plan)
 const view=kitchen(s,'planner',{},true)
 assert.match(view,/Comida · registrada/)
 assert.doesNotMatch(view,/aria-label="Registrar Comida"/)
 assert.match(view,/aria-label="Registrar Cena"/)
 assert.match(view,/Media mañana · opcional/)
 assert.match(view,/class="meal-facts"/)
 assert.deepEqual(s.plan,before)
})
