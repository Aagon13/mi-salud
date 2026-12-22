import {validateFit,empty} from './strength.js'
// Only import workout data from another installation. Purchases, pantry,
// meals, account settings and other sections remain owned by this device.
export function mergeTraining(current,source){
 if(!source?.fit||!Array.isArray(source.workouts)||!validateFit(source))throw Error('Esta copia no contiene datos compatibles de Gym.')
 const next=structuredClone(current),f=next.fit??=empty()
 const present=new Set(next.workouts.filter(w=>w.plan===2).map(w=>w.started))
 let sessions=0, extras=0, active=false
 for(const w of source.workouts.filter(w=>w.plan===2)){
  if(!Number.isSafeInteger(w.started)||present.has(w.started)||w.started===f.active?.started)continue
  next.workouts.push(structuredClone(w))
  const day=next.completions[w.date]??=[]
  if(!day.includes('fuerza'))day.push('fuerza')
  present.add(w.started);sessions++
 }
 next.workouts.sort((a,b)=>a.date.localeCompare(b.date)||(a.started||0)-(b.started||0))
 if(source.fit.active&&!f.active&&!present.has(source.fit.active.started)){
  f.active=structuredClone(source.fit.active);active=true
 }
 for(const key of ['cardio','metrics','photos']){
  const rows=f[key]??=[]
  const seen=new Set(rows.map(r=>JSON.stringify(r)))
  for(const item of source.fit[key]||[]){
   const fingerprint=JSON.stringify(item)
   if(!seen.has(fingerprint)){rows.push(structuredClone(item));seen.add(fingerprint);extras++}
  }
  rows.sort((a,b)=>a.date.localeCompare(b.date))
 }
 for(const key of ['prefs','choices']){
  for(const [k,v] of Object.entries(source.fit[key])){
   if(!Object.hasOwn(f[key],k)&&!['__proto__','prototype','constructor'].includes(k)){f[key][k]=structuredClone(v);extras++}
  }
 }
 for(const [date,ids] of Object.entries(source.completions||{})){
  if(!/^\d{4}-\d\d-\d\d$/.test(date)||!Array.isArray(ids)||!ids.includes('movilidad'))continue
  const day=next.completions[date]??=[]
  if(!day.includes('movilidad')){day.push('movilidad');extras++}
 }
 if(!validateFit(next))throw Error('No se pudo verificar el historial.')
 return {next,sessions,extras,active}
}
