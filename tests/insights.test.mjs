import test from 'node:test'
import assert from 'node:assert/strict'
import {initialData} from '../dist/assets/data/seed.js'
import {upgrade} from '../dist/assets/data/menu.js'
import {localDate,addDays} from '../dist/assets/lib/dates.js'
import {empty,start,finish,record} from '../dist/assets/lib/strength.js'
import {training,trainingAction,resetTraining,selectTrend} from '../dist/assets/screens/fitness.js'

function setup(){
 resetTraining()
 return {...upgrade(initialData()),workouts:[],completions:{},fit:empty()}
}
async function view(s,tab){
 await trainingAction('tab',{dataset:{id:tab}},s,{render(){}})
 return training(s)
}
function log(s,kg,days=0,id='A',index=0){
 const a=s.fit.active=start(s,id)
 a.index=index
 a.date=addDays(localDate(),days)
 record(a,{kg,reps:8,rir:3})
 finish(s,true)
}
test('Progreso usa datos reales y conserva el historial y el CSV del ejercicio',async()=>{
 const s=setup()
 assert.match(await view(s,'stats'),/Tu primera marca/)
 log(s,45,-7)
 assert.match(training(s),/first-sets/)
 assert.doesNotMatch(training(s),/lift-chart/)
 log(s,40)
 const before=structuredClone(s)
 const html=training(s)
 assert.match(html,/lift-chart/)
 assert.match(html,/Carga máxima por sesión/)
 assert.match(html,/Última[^<]*<\/small><strong>40</)
 assert.match(html,/Récord<\/small><strong>45</)
 assert.match(html,/Próximo objetivo · Rutina A/)
 assert.match(html,/Descargar CSV/)
 assert.deepEqual(s,before)
})
test('Menos ayuda en dominadas, más segundos en plancha y curva plana sin errores',async()=>{
 const s=setup()
 s.fit.choices.B1=1
 log(s,15,-7,'B',1)
 log(s,25,0,'B',1)
 assert.match(await view(s,'stats'),/Menor ayuda por sesión/)
 assert.match(training(s),/Récord<\/small><strong>15</)
 log(s,0,-1,'CASA',4)
 log(s,0,0,'CASA',4)
 selectTrend('Plancha')
 assert.match(training(s),/Mejor tiempo por sesión/)
 assert.doesNotMatch(training(s),/NaN|undefined|Infinity/)
})
test('Análisis separa Tabata, movilidad y cardio y acota el resumen a la semana visible',async()=>{
 const s=setup(),date=localDate()
 log(s,50,-7)
 s.fit.cardio=[{date,mode:'Tabata',minutes:4},{date,mode:'Bici',minutes:25}]
 s.completions[date]=['movilidad']
 const before=structuredClone(s)
 const current=await view(s,'analysis')
 assert.match(current,/25 min<\/b><small>Cardio/)
 assert.match(current,/4 min<\/b><small>Tabata/)
 assert.match(current,/1<span>\/5/)
 assert.match(current,/1<span>\/2/)
 assert.match(current,/0<span>\/3/)
 assert.match(current,/Próximas cargas/)
 await trainingAction('week',{dataset:{id:'-1'}},s,{render(){}})
 const past=training(s)
 assert.match(past,/Semana pasada/)
 assert.match(past,/1<span>\/3/)
 assert.match(past,/1<\/b><small>Series/)
 assert.doesNotMatch(past,/Próximas cargas|25 min/)
 assert.deepEqual(s,before)
})
