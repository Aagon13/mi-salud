import assert from 'node:assert/strict'
import {upgrade} from '../dist/assets/data/menu.js'
import {initialData} from '../dist/assets/data/seed.js'
import {empty,start,finish,total,done,schedule,build,record,volume,advice} from '../dist/assets/lib/strength.js'
import {isValidBackup} from '../dist/assets/lib/storage.js'
import {training} from '../dist/assets/screens/fitness.js'
import {localDate} from '../dist/assets/lib/dates.js'
const s=upgrade(initialData())
s.workouts.push({date:localDate(),routineId:'B'})
assert.ok(isValidBackup(s))
const foods=structuredClone(s.plan)
assert.equal(schedule(s).next,'A')
s.fit=empty()
for(let i=0;i<48;i++){
 const id='ABC'[i%3]
 const p=schedule(s)
 assert.equal(p.week,1+Math.floor(i/3));assert.equal(p.next,id)
 const a=s.fit.active=start(s,id)
 assert.equal(total(a),i<3?14:i<6?17:[20,19,20][i%3])
 while(done(a)<total(a)){
 const e=a.rows[a.index]
 record(a,{kg:40,reps:e.hi,rir:a.rir})
 assert.ok(!training(s).includes('undefined'))
 }
 assert.ok(isValidBackup(JSON.parse(JSON.stringify(s))))
 finish(s,true)
}
assert.deepEqual(s.plan,foods)
assert.equal(schedule(s).week,16)
assert.equal(s.completions[localDate()].length,1)
let rows=build(s,'A'),expected=volume(['A','B','C'].flatMap(id=>build(s,id)),true)
assert.equal(expected.Pecho,10);assert.equal(expected.Espalda,10);assert.equal(expected['Cuádriceps'],10)
assert.equal(advice(s,rows[0]).load,42.5)
s.fit.active=start(s,'CASA');record(s.fit.active,{kg:0,reps:9,rir:2});finish(s,true)
assert.equal(schedule(s).count,48)
s.fit.choices.B1=1
s.fit.active=start(s,'B')
let a=s.fit.active;a.index=1
for(let i=0;i<4;i++)record(a,{kg:25,reps:10,rir:2})
finish(s,false)
assert.equal(advice(s,build(s,'B')[1]).load,22.5)
assert.equal(advice(s,build(s,'B')[1]).flag,'up')
assert.ok(isValidBackup(s))
s.workouts.at(-1).rows[1].sets[0].kg=-5
assert.equal(isValidBackup(s),false)
console.log('OK · 48 sesiones, variantes, asistencia, volumen, historial anterior y copias')
import {mergeTraining} from '../dist/assets/lib/mergeTraining.js'
const phone=upgrade(initialData())
phone.pantry.push({id:'i',name:'Producto',quantity:1,unit:'ud'})
phone.market.bills.push({id:'previous',items:[],date:localDate()})
const other=upgrade(initialData());other.fit=empty()
other.fit.active=start(other,'B')
record(other.fit.active,{kg:10,reps:8,rir:2});finish(other,true)
const {next}=mergeTraining(phone,other)
assert.deepEqual(next.market,phone.market)
assert.deepEqual(next.pantry,phone.pantry)
assert.equal(next.workouts.length,1)
assert.equal(mergeTraining(next,other).sessions,0)
assert.equal(isValidBackup(next),true)

{
 const {deferExercise}=await import('../dist/assets/lib/strength.js')
 const state=upgrade(initialData())
 state.fit=empty()
 const a=state.fit.active=start(state,'A'),set={kg:15,reps:8,rir:3}
 record(a,set)
 const rest=a.restUntil
 assert.ok(deferExercise(a))
 assert.equal(a.index,1)
 assert.equal(a.restUntil,rest)
 assert.equal(done(a),1)
 assert.ok(deferExercise(a))
 assert.equal(a.index,2)
 assert.ok(isValidBackup(JSON.parse(JSON.stringify(state))))
 assert.match(training(state),/Retomar · Press banca/)
 const resumed=structuredClone(a)
 for(let n=0;n<total(a)&&resumed.index>=2;n++)record(resumed,set)
 assert.equal(resumed.index,0)
 assert.equal(resumed.rows[0].sets.length,1)
 while(resumed.index===0&&done(resumed)<total(resumed))record(resumed,set)
 assert.equal(resumed.index,1)
 assert.equal(deferExercise(resumed),false)
 while(done(resumed)<total(resumed))record(resumed,set)
 assert.equal(done(resumed),total(a))
 assert.ok(!resumed.rows.some(r=>r.deferred))
}

{
 const {elapsed,trainingAction,resetTraining}=await import('../dist/assets/screens/fitness.js')
 const t=Date.now()
 assert.equal(elapsed(t,t+3605000),'1 h 0 min 05 s')
 assert.equal(elapsed(t,t-1),'')
 assert.equal(elapsed(t,undefined),'')
 assert.equal(elapsed(t,t),'0 min 00 s')
 const state=upgrade(initialData())
 resetTraining()
 state.fit=empty()
 const a=state.fit.active=start(state,'A')
 a.started=t-2523000
 assert.match(training(state),/data-elapsed/)
 record(a,{kg:20,reps:8,rir:3})
 finish(state,true)
 state.workouts.at(-1).ended=t
 assert.match(training(state),/42 min 03 s/)
 await trainingAction('tab',{dataset:{id:'stats'}},state,{render(){}})
 assert.match(training(state),/42 min 03 s/)
 resetTraining()
}

{
 const {weeklyHistory}=await import('../dist/assets/lib/strength.js')
 const {convertRow,warmups,totalKg}=await import('../dist/assets/lib/loading.js')
 const {trainingAction,resetTraining}=await import('../dist/assets/screens/fitness.js')
 const {addDays}=await import('../dist/assets/lib/dates.js')
 const x=upgrade(initialData())
 x.fit=empty()
 const a=x.fit.active=start(x,'A')
 const e=a.rows[0]
 for(const reps of [8,7])record(a,{kg:12.5,reps,rir:3})
 e.sets=convertRow(e,15)
 assert.equal(totalKg(12.5,15),40)
 assert.throws(()=>convertRow(e,15))
 assert.deepEqual(warmups(40,15,2.5).map(x=>x.kg),[15,20,30])
 finish(x,true)
 assert.ok(isValidBackup(x))
 assert.deepEqual(advice(x,e,3).targets,[8,8])
 const older=structuredClone(x.workouts.at(-1))
 older.date=addDays(localDate(),-7)
 x.workouts.unshift(older)
 assert.equal(weeklyHistory(x,e).length,2)
 e.sets[1].reps=8
 assert.equal(advice(x,e,3).load,42.5)
 assert.equal(advice(x,{...e,n:3},3).load,40)
 assert.equal(advice(x,{...e,variant:1},3).load,undefined)
 e.sets[1].rir=1
 e.sets[1].reps=6
 assert.equal(advice(x,e,3).load,37.5)
 resetTraining()
 await trainingAction('preview',{dataset:{id:'A'}},x,{render(){}})
 assert.match(training(x),/Progresión semanal/)
 assert.match(training(x),/Semana del/)
 resetTraining()
}
{
 const {trainingAction,resetTraining}=await import('../dist/assets/screens/fitness.js')
 const state=upgrade(initialData())
 state.fit=empty()
 state.fit.active=start(state,'A')
 record(state.fit.active,{kg:30,reps:6,rir:3})
 finish(state,true)
 await trainingAction('tab',{dataset:{id:'analysis'}},state,{render(){}})
 assert.match(training(state),/Rutina A · Ciclo 2 · RIR 2/)
 resetTraining()
}
{
 const {exerciseCSV,resetTraining}=await import('../dist/assets/screens/fitness.js')
 const state=upgrade(initialData())
 state.fit=empty()
 const session=state.fit.active=start(state,'A')
 for(let i=0;i<3;i++)record(session,{kg:40,reps:8,rir:3})
 finish(state,true)
 const csv=exerciseCSV(state,session.rows[0])
 assert.match(csv,/Press banca/)
 assert.doesNotMatch(csv,/Sentadilla/)
 assert.equal(csv.split('\r\n').length,3)
 resetTraining()
 state.fit.active=start(state,'A')
 state.fit.prefs['Press banca']={bar:20,step:5,note:''}
 const html=training(state)
 assert.match(html,/Objetivo 45/)
 assert.match(html,/kg con barra/)
 assert.doesNotMatch(html,/Activar discos|kg por lado|data-bar-total/)
 assert.match(html,/aria-current="step"/)
 assert.match(html,/id="fit-kg" name="kg"/)
 assert.match(html,/value="45" placeholder="—" id="fit-kg"/)
 assert.match(html,/Objetivo 6/)
 assert.match(html,/Descargar CSV/)
 assert.doesNotMatch(html,/Revisa las cifras|Sugerencia ·/)
}
{
 const {intervalAt,trainingAction,resetTraining}=await import('../dist/assets/screens/fitness.js')
 const state=upgrade(initialData())
 state.fit=empty()
 resetTraining()
 const before=schedule(state)
 assert.match(training(state),/Tabata/)
 assert.doesNotMatch(training(state),/en casa|Antes de empezar/i)
 let dialog=''
 const api={render(){},modalHeading:t=>t,showModal:v=>dialog=v}
 const act=(action,id='')=>trainingAction(action,{dataset:{id}},state,api)
 await act('tab','plan')
 assert.doesNotMatch(training(state),/CASA|en casa/i)
 await act('start','CASA')
 assert.equal(state.fit.active,null)
 for(let i=0;i<6;i++)await act('move',String(i))
 assert.match(dialog,/Completar movilidad/)
 await act('interval')
 assert.match(dialog,/Empezar · 4 min/)
 assert.equal(intervalAt(0).seconds,20)
 assert.equal(intervalAt(20000).rest,true)
 assert.equal(intervalAt(30000).round,2)
 assert.equal(intervalAt(239999).seconds,1)
 assert.equal(intervalAt(240000).done,true)
 assert.deepEqual(schedule(state),before)
 resetTraining()
}
{
 // A previous per-side preference must never double a new total.
 const {trainingSubmit,trainingAction,resetTraining,tick}=await import('../dist/assets/screens/fitness.js')
 const {convertRow}=await import('../dist/assets/lib/loading.js')
 const state=upgrade(initialData())
 state.fit=empty()
 state.fit.prefs['Press banca']={bar:20,step:2.5,note:''}
 const active=state.fit.active=start(state,'A')
 const before=structuredClone(state.workouts)
 resetTraining()
 let modal=''
 const api={modalHeading:t=>t,showModal:v=>modal=v,closeModal(){},commit(){}}
 await trainingAction('variant',{dataset:{id:'A0'}},state,api)
 assert.doesNotMatch(modal,/bar-option|name="bar"|discos de un solo lado/)
 const original=globalThis.FormData
 const counter={dataset:{elapsed:String(Date.now()-12000)}}
 const rest={dataset:{rest:String(Date.now()+30000)}}
 try{
  globalThis.FormData=class {constructor(form){return Object.entries(form.fields)}}
  globalThis.window={scrollTo(){}}
  globalThis.document={querySelector:q=>q==='[data-elapsed]'?counter:rest}
  await trainingSubmit({id:'fit-set',fields:{kg:'50',reps:'7',rir:'3'}},state,api)
  assert.equal(active.rows[0].sets[0].kg,50)
  assert.throws(()=>convertRow(active.rows[0],20))
  assert.match(training(state),/value="50" placeholder="—" id="fit-kg"/)
  await trainingSubmit({id:'fit-edit',fields:{kg:'52.5',reps:'7',rir:'3',index:'0'}},state,api)
  assert.equal(active.rows[0].sets[0].kg,52.5)
  assert.ok(isValidBackup(state))
  assert.deepEqual(state.workouts,before)
  tick()
  assert.match(counter.textContent,/min .* s/)
  assert.match(rest.textContent,/Descanso/)
 }finally{
  globalThis.FormData=original
  delete globalThis.window
  delete globalThis.document
 }
}
