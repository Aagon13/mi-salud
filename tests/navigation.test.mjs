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
