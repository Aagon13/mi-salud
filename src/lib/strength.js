import {localDate, currentWeek, addDays} from './dates.js'
const chest='Pecho',back='Espalda',front='Hombro anterior',side='Hombro lateral',rear='Hombro posterior',quad='Cuádriceps',ham='Isquios',glute='Glúteos',calf='Gemelos',abs='Abdomen',bi='Bíceps',tri='Tríceps'
export const lifts={}
function define(key,names,direct,indirect=[],step=2.5,unit='kg'){
 lifts[key]={names:names.split('|'),direct,indirect,step,unit}
}
define('bench','Press banca|Press de pecho en máquina|Press banca en multipower',[chest],[front,tri])
define('squat','Sentadilla|Sentadilla hack|Sentadilla en multipower',[quad,glute])
define('row','Remo con pecho apoyado|Remo sentado en polea|Remo convergente',[back],[bi,rear])
define('leg','Curl femoral sentado|Curl femoral tumbado',[ham])
define('calf','Gemelos de pie|Gemelos en prensa|Gemelos sentado',[calf])
define('lateral','Elevaciones laterales en polea|Elevaciones laterales en máquina|Elevaciones con mancuernas',[side],[],1)
define('crunch','Crunch en polea|Crunch en máquina',[abs])
define('hinge','Peso muerto rumano|Rumano en multipower',[ham,glute])
define('pull','Jalón al pecho|Dominadas asistidas|Jalón en máquina',[back],[bi])
define('incline','Press inclinado en máquina|Press inclinado con barra|Press inclinado en multipower',[chest],[front,tri])
define('ext','Extensión de cuádriceps|Extensión unilateral',[quad])
define('curl','Curl inclinado con mancuernas|Curl en polea|Curl predicador',[bi],[],1)
define('triceps','Tríceps sobre la cabeza en polea|Extensión en polea alta',[tri],[],1)
define('rev','Crunch invertido|Elevación de rodillas',[abs],[],1)
define('press','Prensa 45°|Prensa horizontal|Sentadilla hack',[quad],[glute],5)
define('military','Press militar|Press de hombros en máquina',[front],[tri,side])
define('bag','Sentadilla con mochila',[quad,glute],[],1)
define('push','Flexiones|Flexiones inclinadas',[chest],[front,tri],1)
define('bagrow','Remo con mochila por lado',[back],[rear,bi],1)
define('bridge','Puente de glúteos',[glute],[],1)
define('plank','Plancha',[abs],[],1,'s')
export const names={A:'Banca y sentadilla',B:'Rumano y espalda',C:'Prensa y torso',CASA:'Fuerza en casa'}
export const plans={
 A:[['bench',4,6,8,180],['squat',3,6,8,180],['row',3,8,12,120],['leg',3,10,12,90],['calf',3,10,15,90],['lateral',2,12,20,75],['crunch',2,10,15,75]],
 B:[['hinge',3,6,8,180],['pull',4,6,10,120],['incline',3,8,12,120],['ext',3,10,15,90],['curl',2,10,15,90],['triceps',2,10,15,90],['rev',2,12,15,75]],
 C:[['press',4,8,12,180],['bench',3,8,10,150],['row',3,8,12,120,2],['leg',3,10,15,90],['military',2,8,10,120],['lateral',2,12,20,75],['calf',3,10,15,90]],
 CASA:[['bag',3,8,15,90],['push',3,6,15,90],['bagrow',3,8,15,90],['bridge',3,12,15,75],['plank',3,20,40,60]]
}
export const empty=()=>({cardio:[],metrics:[],prefs:{},choices:{},active:null})
export function schedule(s){
 const gym=s.workouts.filter(w=>w.plan===2&&w.routineId!=='CASA'&&w.advance)
 const next='ABC'[('ABC'.indexOf(gym.at(-1)?.routineId)+1)%3]
 const week=Math.min(16,1+Math.floor(gym.length/3))
 return {next,week,count:gym.length,rir:week===1?3:2,phase:week===1?'Reactivación':week===2?'Adaptación':week<=6?'Progresión':week<=10?'Intensificación':week<=15?'Especialización':'Evaluación'}
}
export function build(s,id,week=schedule(s).week){
 return plans[id].map(([key,n,lo,hi,rest,base=0],i)=>({
 key,n:week===1?2:week===2?(i<3?3:2):n,lo,hi,rest,variant:s.fit?.choices[id+i]??base,sets:[]
 }))
}
export const title=e=>lifts[e.key].names[e.variant]
export const assisted=e=>e.key==='pull'&&e.variant===1
export const timed=e=>e.key==='plank'
export const setting=(s,e)=>({step:lifts[e.key].step,note:'',...s.fit?.prefs[title(e)]})
export const sum=(rows,fn)=>rows.reduce((v,r)=>v+fn(r),0)
export const done=a=>sum(a.rows,e=>e.sets.length)
export const total=a=>sum(a.rows,e=>e.n)
export function history(s,e,matching=false){
 return s.workouts.filter(w=>w.plan===2).flatMap(w=>w.rows.filter(r=>r.sets.length&&title(r)===title(e)&&(!matching||(r.lo===e.lo&&r.hi===e.hi))).map(row=>({row,date:w.date}))).reverse()
}
export function advice(s,e,rir=2){
 const records=history(s,e,true),last=records[0]?.row, sets=last?.sets
 const load=sets?.at(-1).kg??history(s,e)[0]?.row.sets.at(-1).kg
 const keep={load,flag:'keep',label:'Mantén la carga. Suma una repetición si conservas el RIR.'}
 if(timed(e))return {load:0,label:'Suma segundos hasta 40 sin perder la postura.'}
 if(!last)return {load,label:load==null?'Busca una carga de referencia con buena técnica.':'Otro rango de repeticiones. Ajusta la carga al RIR.'}
 if(sets.length!==last.n||sets.some(t=>t.kg!==load))return {...keep,label:'Ajusta por sensaciones. Faltan series comparables.'}
 const dir=assisted(e)?-1:1,step=setting(s,e).step
 const missed=r=>r.sets.some(t=>t.reps<e.lo||t.rir<rir-1)
 if(missed(last))return {load:Math.max(0,load-dir*step),flag:'review',label:records[1]&&missed(records[1].row)?'Dos sesiones exigentes. Revisa descanso y volumen.':'Revisa el esfuerzo. Prueba un paso más fácil.'}
 if(sets.every(t=>t.reps>=e.hi&&t.rir>=rir)&&e.n<=last.n){
  if(load===0)return {...keep,label:'Rango completo. Revisa la dificultad antes de añadir carga.'}
  return {load:Math.max(0,load+dir*step),flag:'up',label:dir===1?'Rango completo. Prueba un incremento.':'Rango completo. Prueba menos asistencia.'}
 }
 return keep
}
export function start(s,id){
 const {week,rir}=schedule(s)
 return {plan:2,routineId:id,date:localDate(),week,rir,rows:build(s,id),index:0,restUntil:0,started:Date.now()}
}
function nextOpen(a){
 let fallback=-1
 for(let step=1;step<a.rows.length;step++){
  const i=(a.index+step)%a.rows.length,r=a.rows[i]
  if(r.sets.length>=r.n)continue
  if(!r.deferred)return i
  if(fallback<0)fallback=i
 }
 return fallback
}
export function deferExercise(a){
 const next=nextOpen(a)
 if(next<0||a.rows[a.index].sets.length>=a.rows[a.index].n)return false
 a.rows[a.index].deferred=true
 a.index=next
 return true
}
export function record(a,set){
 const row=a.rows[a.index]
 if(!row||row.sets.length>=row.n||!validSet(set))throw Error('Revisa los valores de la serie.')
 row.sets.push(set)
 a.restUntil=Date.now()+row.rest*1000
 if(row.sets.length===row.n){
 delete row.deferred
 const next=nextOpen(a)
 if(next>=0)a.index=next
 }
}
export function finish(s,advance){
 const a=s.fit.active
 if(!a||done(a)===0)throw Error('Registra al menos una serie.')
 s.workouts.push({...a,advance:advance&&a.routineId!=='CASA',ended:Date.now()})
 const day=s.completions[a.date]??=[]
 if(!day.includes('fuerza'))day.push('fuerza')
 s.fit.active=null
}
export function volume(rows,planned=false){
 const v={}
 for(const r of rows){
 const n=planned?r.n:r.sets.length
 for(const [role,coef] of [['direct',1],['indirect',.5]])for(const m of lifts[r.key][role])v[m]=(v[m]||0)+coef*n
 }
 return v
}
export function weekData(s,offset=0){
 const start=currentWeek(offset),end=addDays(start,6),inWeek=d=>d>=start&&d<=end
 const w=s.workouts.filter(t=>inWeek(t.date)),cardio=(s.fit?.cardio||[]).filter(t=>inWeek(t.date))
 const moves=Object.keys(s.completions).filter(d=>inWeek(d)&&s.completions[d].includes('movilidad')).length
 const rows=w.filter(t=>t.plan===2).flatMap(t=>t.rows)
 const active=s.fit?.active
 if(active&&inWeek(active.date))rows.push(...active.rows)
 return {start,end,inWeek,rows,moves,cardio,w,minutes:sum(cardio,x=>x.minutes),v:volume(rows)}
}
const finite=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max
const integer=(v,min,max)=>Number.isInteger(v)&&finite(v,min,max)
const validSet=t=>finite(t.kg,0,2000)&&integer(t.reps,1,600)&&integer(t.rir,0,10)
export function validateFit(s){
 const f=s.fit,date=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))
 const session=w=>w.plan===2&&date(w.date)&&Object.hasOwn(plans,w.routineId)&&Array.isArray(w.rows)&&w.rows.length===plans[w.routineId].length&&integer(w.index,0,w.rows.length-1)&&integer(w.rir,0,10)&&integer(w.week,1,16)&&finite(w.restUntil,0,1e14)&&(!w.last||(integer(w.last.i,0,w.rows.length-1)&&integer(w.last.j,0,w.rows[w.last.i].sets.length-1)))&&w.rows.every((e,i)=>e.key===plans[w.routineId][i][0]&&integer(e.variant,0,lifts[e.key].names.length-1)&&integer(e.n,1,8)&&integer(e.lo,1,600)&&integer(e.hi,e.lo,600)&&integer(e.rest,1,600)&&Array.isArray(e.sets)&&e.sets.length<=e.n&&e.sets.every(validSet))
 if(!s.workouts.every(w=>w.plan!==2||session(w)))return false
 if(f==null)return true
 if(f.photos!=null&&(!Array.isArray(f.photos)||!f.photos.every(x=>date(x.date)&&typeof x.image==='string'&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(x.image))))return false
 return (!f.active||session(f.active))&&Array.isArray(f.cardio)&&f.cardio.every(t=>date(t.date)&&typeof t.mode==='string'&&finite(t.minutes,1,1440)&&finite(t.effort,1,10)&&(t.km==null||finite(t.km,0,1000)))&&Array.isArray(f.metrics)&&f.metrics.every(t=>date(t.date)&&['waist','ankle','reach'].every(k=>t[k]==null||finite(t[k],-200,400)))&&f.choices&&typeof f.choices==='object'&&Object.entries(f.choices).every(([k,v])=>/^(A|B|C|CASA)\d$/.test(k)&&integer(v,0,lifts[plans[k.slice(0,-1)][+k.at(-1)][0]].names.length-1))&&f.prefs&&typeof f.prefs==='object'&&Object.values(f.prefs).every(p=>typeof p.note==='string'&&finite(p.step,.01,100))
}
