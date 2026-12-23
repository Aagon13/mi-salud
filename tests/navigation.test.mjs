import test from 'node:test'
import assert from 'node:assert/strict'
import {dashboard,evolution} from '../dist/assets/screens/dashboard.js'
import {buddy} from '../dist/assets/ui/illustrations.js'
import {initialData} from '../dist/assets/data/seed.js'
import {upgrade} from '../dist/assets/data/menu.js'
import {totalXP,levelInfo} from '../dist/assets/lib/progress.js'
import {empty,start,record} from '../dist/assets/lib/strength.js'
import {training} from '../dist/assets/screens/fitness.js'
import {kitchen} from '../dist/assets/screens/kitchen.js'
test('Inicio presenta dos secciones y deja intacta la sesión activa al consultar el menú',()=>{
 const s=upgrade(initialData())
 s.fit=empty()
 s.fit.active=start(s,'A')
 record(s.fit.active,{kg:40,reps:8,rir:2})
 const saved=structuredClone(s.fit.active)
 const page=dashboard(s)
 assert.equal(page.match(/class="portal /g).length,2)
 assert.doesNotMatch(page,/Dictado|Tickets/)
 assert.match(page,/Continuar sesión/)
 assert.match(training(s),/aria-label="Entrenamiento"/)
 assert.doesNotMatch(kitchen(s,'pantry',{},true),/Dictado/)
 kitchen(s,'planner',{},true)
 assert.deepEqual(s.fit.active,saved)
})
test('Los méritos cuentan días distintos y respetan la experiencia original',()=>{
 const s=initialData()
 s.completions={'2025-01-02':['cocina','plan'],'2025-01-03':['plan']}
 const snapshot=structuredClone(s)
 assert.match(evolution(s,'nutricion').body,/2 días activos/)
 assert.equal(totalXP(s),35)
 assert.match(dashboard(s),/35 \/ 200 XP/)
 assert.deepEqual(snapshot,s)
 assert.equal(levelInfo(500).level,3)
 assert.equal(new Set([1,3,6,10].map(buddy)).size,4)
 assert.equal(buddy(2),buddy(1))
})
test('Las cuatro formas muestran el siguiente umbral sin reiniciar la XP',()=>{
 const s=initialData()
 const expected=[[0,1,'500 XP para Impulso'],[500,3,'1500 XP para Vuelo'],[2000,6,'3400 XP para Corona'],[5400,10,'Evolución máxima']]
 for(const [xp,lvl,message] of expected){
  s.completions=Object.fromEntries(Array.from({length:xp/10},(_,i)=>[new Date(2023,0,i+1).toISOString().slice(0,10),['plan']]))
  assert.equal(levelInfo(xp).level,lvl)
  const html=evolution(s,'').body
  assert.ok(html.includes(message))
  assert.equal(html.match(/evo-stage current/g).length,1)
  assert.equal(html.match(/class="buddy"/g).length,4)
  const ids=[...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1])
  assert.equal(ids.length,new Set(ids).size)
 }
})

test('Calentamiento y vista de rutina conservan el registro y la selección de la barra',async()=>{
 const {trainingAction,resetTraining}=await import('../dist/assets/screens/fitness.js')
 const s=upgrade(initialData())
 s.fit=empty()
 resetTraining()
 const before=structuredClone(s)
 let panel=''
 const api={render(){},modalHeading:t=>t,showModal:v=>panel=v}
 const tap=(action,id)=>trainingAction(action,{dataset:{id}},s,api)
 assert.match(training(s),/data-action="fit-warmup"/)
 await tap('warmup','A')
 assert.match(panel,/Calentamiento · Rutina A/)
 assert.match(panel,/sentadillas sin carga/)
 await tap('preview','A')
 assert.match(training(s),/data-view="plan"/)
 for(const id of ['stats','analysis','today']){
  await tap('tab',id)
  const html=training(s)
  assert.equal(html.match(/aria-pressed="true"/g).length,1)
  assert.match(html,new RegExp('data-view="'+id+'"'))
 }
 assert.deepEqual(s,before)
 resetTraining()
})
