import {barbell,convertRow,warmups} from '../lib/loading.js'
import {weeklyHistory} from '../lib/strength.js'
import {localDate,shortDate,addDays,dateLabel} from '../lib/dates.js'
import {escapeHTML as h,pretty,shrinkPhoto} from '../lib/helpers.js'
import {dumbbell} from '../ui/illustrations.js'
import {icon} from '../ui/icons.js'
import {empty,names,lifts,build,title,assisted,timed,setting,schedule,history,advice,weekData,volume,done,total,start,record,deferExercise,finish,sum} from '../lib/strength.js'
let tab='today',offset=0,preview='',full=false,trend=''
const tabs={today:'Hoy',plan:'Rutinas',stats:'Progreso',analysis:'Análisis'}
const btn=(a,t,id='',cls='btn',extra='')=>`<button type="button" class="${cls}" data-action="fit-${a}" data-id="${h(id)}" ${extra}>${t}</button>`
const main=(a,t,id='',extra='')=>btn(a,t,id,'btn btn-primary btn-wide',extra)
const line=(l,r)=>`<div class="fit-line"><div>${l}</div><div>${r}</div></div>`
const option=(v,label,selected)=>`<option value="${h(v)}" ${v===selected?'selected':''}>${h(label)}</option>`
const section=(label,content)=>`<section class="card"><h2>${label}</h2>${content}</section>`
const input=(name,label,min,max,value='',step='any',req='')=>`<label class="field">${label}<input type="number" step="${step}" inputmode="${step===1?'numeric':'decimal'}" name="${name}" min="${min}" max="${max}" value="${h(value)}" ${req}></label>`
const submit=t=>`<button class="btn btn-primary btn-wide" type="submit">${t}</button>`
const rep=e=>e.lo+'–'+e.hi+(timed(e)?' s':' reps')
const tag=e=>assisted(e)?'kg de ayuda':/mancuerna/.test(title(e))?'kg por mano':e.key==='ext'&&e.variant?'kg por lado':'kg'
const clock=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
const setText=(e,t)=>timed(e)?t.reps+' s':pretty(t.kg)+' '+tag(e)+' × '+t.reps+' · RIR '+t.rir
const summary=e=>e.sets.map(t=>setText(e,t)).join('  /  ')
const compactDate=d=>dateLabel(d,{day:'numeric',month:'short'})
const weekLabel=w=>compactDate(w.start)+' – '+compactDate(w.end)+(w.end.slice(0,4)!==localDate().slice(0,4)?' '+w.end.slice(0,4):'')
const gym=id=>id==='CASA'?'Casa':'Rutina '+id
const reach={waist:'Cintura',ankle:'Rodilla a pared',reach:'Manos a pies'}
const movement=[
 ['Cadera 90/90','2 × 8 cambios lentos, sin levantar los glúteos a la fuerza.'],
 ['Flexores de cadera','2 × 40 s por lado. En zancada de rodillas, contrae el glúteo de atrás.'],
 ['Isquiotibiales','2 × 40 s por lado. Tumbado, eleva una pierna con una toalla.'],
 ['Tobillo','2 × 10 por lado. Acerca la rodilla a la pared sin levantar el talón.'],
 ['Rotación torácica','2 × 8 por lado. Tumbado de lado, abre el brazo hacia atrás.'],
 ['Sentadilla asistida','2 × 45 s. Sujétate a un apoyo firme y baja hasta una posición cómoda.']
]
function cardioPlan(week){
 return week<3?'2 × 20–30 min · Ritmo cómodo':week<5?'35 + 30 min · Ritmo cómodo':'40–45 min suaves + otro día de intervalos'
}
const progressBar=(n,t)=>`<div class="fit-track"><i style="width:${Math.min(100,n*100/t)}%"></i></div>`
function listRows(rows,id,current=-1){
 const live=current>=0
 return rows.map((e,i)=>{
 const complete=e.sets.length===e.n,selected=live&&i===current
 const label=live?e.sets.length+'/'+e.n:e.n+' × '+e.lo+'–'+e.hi+(timed(e)?' s':'')
 const status=live&&e.deferred&&!complete&&!selected?'Pendiente · ':''
 return btn(live?'focus':'variant',`<span class="fit-num ${complete?'checked':''}">${complete?icon('check',18):i+1}</span>
 <span class="fit-name"><b>${title(e)}</b><small>${status}${live?rep(e)+' · ':''}${icon('clock',13)} ${clock(e.rest)}<span class="sr-only"> de descanso</span></small></span>
 <b class="fit-target">${label}</b>${icon(live?'right':'settings',16)}`,id+i,'fit-row',selected?'aria-current="step"':'')
 }).join('')
}
const fold=(label,body)=>'<details class="card gym-fold"><summary>'+label+'</summary>'+body+'</details>'
const intervals=['Marcha rápida','Pasos laterales','Boxeo al aire','Rodillas alternas']
let timer=null
export function intervalAt(ms){
 const seconds=Math.max(0,Math.floor(ms/1000))
 if(seconds>=240)return {done:true}
 const i=Math.floor(seconds/30),phase=seconds%30,rest=phase>=20
 return {round:i+1,rest,seconds:(rest?30:20)-phase,name:rest?'Descanso':intervals[i%4],next:i===7?'Final':intervals[(i+1)%4]}
}
const elapsedInterval=()=>timer.saved+(timer.start==null?0:Date.now()-timer.start)
function timerHtml(){
 const z=intervalAt(elapsedInterval())
 if(z.done)return '<h2>¡Completado!</h2><p>8 rondas · 4 min</p>'+main('save-interval','Registrar 4 min')
 return '<small>Ronda '+z.round+' de 8</small><h2>'+z.name+'</h2><strong class="gym-clock">'+z.seconds+' s</strong>'+progressBar(z.rest?10-z.seconds:20-z.seconds,z.rest?10:20)+'<p>'+(z.rest?'Después · '+z.next:'Luego · 10 s de descanso')+'</p>'
}
function refreshInterval(){
 const box=document.querySelector('[data-interval]')
 if(!box){timer=null;return}
 if(!timer)return
 const done=intervalAt(elapsedInterval()).done
 if(!box.querySelector('[data-action="fit-save-interval"]'))box.innerHTML=timerHtml()
 const button=document.querySelector('[data-action="fit-pause-interval"]')
 if(button){button.style.display=done?'none':'';button.textContent=timer.start==null?'Continuar':'Pausar'}
}
function activities(s,p,w){
 const moved=s.completions[localDate()]?.includes('movilidad')
 const optionRow=(act,label,symbol,value,description)=>btn(act,`<span class="gym-symbol">${icon(symbol,21)}</span><b>${label}</b><span>${value}</span>${icon('right',16)}`,'','gym-extra','aria-label="'+label+' · '+description+'"')
 const tabata=s.fit?.cardio.some(x=>x.date===localDate()&&x.mode==='Tabata')
 const minutes=sum(w.cardio.filter(c=>c.mode!=='Tabata'),c=>c.minutes)
 return '<section class="extras"><h2>Complementos</h2><div class="card">'+
 optionRow('move','Movilidad','stretch',moved?'Hecha ✓':'15 min',moved?'Hecha':'15 min · 6 ejercicios')+
 optionRow('interval','Tabata','clock',tabata?'Hecho ✓':'4 min',tabata?'Hecho':'4 min · Sin saltos')+
 optionRow('cardio','Cardio','pulse',minutes?minutes+' min':'Registrar','Registrar · '+minutes+' min esta semana')+'</div></section>'
}
const prep={
 A:'8 sentadillas sin carga, 8 retracciones de escápulas y 8 círculos de brazos por sentido.',
 B:'8 bisagras de cadera sin carga, 8 remos suaves con banda y 8 flexiones en pared.',
 C:'8 sentadillas sin carga, 8 balanceos de tobillo por lado y 8 flexiones en pared.',
 CASA:'Marcha suave, 8 sentadillas al aire y 8 círculos de brazos por sentido.'
}
function warmupText(id){
 return '<p>Si vienes andando, pasa a la movilidad. Si no, camina o pedalea suave 3–5 min.</p><p>'+prep[id]+'</p><small>Haz las aproximaciones antes de cada básico. No cuentan como series de trabajo.</small>'
}
function prepare(id){
 return '<details><summary>Calentamiento · '+gym(id)+'</summary>'+warmupText(id)+'</details>'
}
function ramp(e,load,pref){
 if(!['bench','squat','hinge','press','military','pull','row','incline'].includes(e.key))return ''
 const bar=barbell(e)?pref.bar:0
 const steps=bar==null||assisted(e)?[]:warmups(load,bar,pref.step)
 return '<details><summary>Series de aproximación</summary><p>'+(steps.length?steps.map(x=>pretty(x.kg)+' kg × '+x.reps).join(' → '):'Empieza con una carga fácil para 6–8 repeticiones. Si lo necesitas, haz otras 3 algo más pesadas.')+'</p><small>Sin fatiga. Ajusta al material disponible y omite estas series del registro.</small></details>'
}
function goal(e,t){
 return (t.load!=null&&!timed(e)?pretty(t.load)+' '+tag(e)+' · ':'')+(t.targets?t.targets.join(' / ')+' reps':e.n+' × '+(t.reps||e.lo)+(timed(e)?' s':' reps'))
}
function guide(s,rows,rir,inline=false){
 const content=rows.map(e=>{
 const t=advice(s,e,rir),weeks=weeklyHistory(s,e)
 const log=weeks.slice(0,2).map(w=>'<p class="minor">Semana del '+shortDate(w.start)+'<br>'+w.rows.map(summary).join('<br>')+'</p>').join('')
 const flag=t.load==null?'Calibrar':t.flag==='up'?'Subir dificultad':t.flag==='review'?'Ajustar':weeks.length?'Mantener':'Calibrar'
 return '<details><summary>'+title(e)+'<br><small>'+flag+' · '+goal(e,t)+'</small></summary><p>'+t.label+'</p>'+log+'</details>'
 }).join('')
 return inline?content:fold('Progresión semanal',content)
}
export function exerciseCSV(s,e){
 const header=['Fecha','Ejercicio','Serie','Carga','Unidad','Barra kg','Kg por lado',timed(e)?'Segundos':'Repeticiones','RIR']
 const rows=history(s,e).reverse().flatMap(({date,row})=>row.sets.map((t,i)=>[
  date,title(e),i+1,timed(e)?'':pretty(t.kg),timed(e)?'':barbell(e)?'kg totales':tag(e),
  t.bar!=null?pretty(t.bar):'',t.side!=null?pretty(t.side):'',t.reps,timed(e)?'':t.rir
 ]))
 return '\uFEFF'+[header,...rows].map(r=>r.join(';')).join('\r\n')
}
function exerciseLog(s,e){
 const hist=history(s,e)
 if(!hist.length)return ''
 return '<details><summary>Historial · '+title(e)+'</summary>'+btn('csv','Descargar CSV',title(e),'text-link')+
 hist.map(t=>line(t.date,'<small>'+summary(t.row)+'</small>')).join('')+'</details>'
}
function historyBar(s,w,r){
 if(!barbell(r))return ''
 const key=s.workouts.indexOf(w)+'-'+w.rows.indexOf(r)
 return r.sets.every(t=>t.converted)?btn('undo-bar','Deshacer conversión',key,'fit-link'):r.sets.every(t=>t.bar==null&&!t.includesBar)?btn('history-bar','Convertir discos por lado a peso total',key,'fit-link'):''
}
function findRow(s,id){
 const [i,j]=id.split('-').map(Number)
 return s.workouts[i].rows[j]
}

function today(s,p,w){
 const id=p.next,rows=build(s,id),last=s.workouts.filter(t=>t.plan===2&&t.routineId!=='CASA').at(-1)
 const count=w.w.filter(t=>t.routineId!=='CASA').length
 const restDay=last?.date===localDate()
 return `<div class="fit-grid"><div>
 <section class="card fit-hero">
 <div class="routine-face"><div><div class="fit-over">${restDay?'PRÓXIMA · ':''}RUTINA ${id}</div>
 <h2>${names[id]}</h2><p>${rows.length} ejercicios · ${total({rows})} series</p></div>${dumbbell(true)}</div>
 ${restDay?main('move',icon('stretch')+' Hacer movilidad · 15 min'):main('start',icon('play',18)+' Empezar rutina',id,'aria-label="Empezar rutina '+id+'"')}
 <div class="routine-options">${btn('preview','Ver rutina '+icon('right',16),id,'fit-link','aria-label="Ver rutina '+id+'"')}
 ${!restDay?btn('warmup','Calentamiento '+icon('right',16),id,'fit-link'):''}</div></section>
 ${activities(s,p,w)}</div><div class="week-recap">
 ${section('Esta semana',`<div class="fit-count">${[['Gym',count,3],['Cardio',w.cardio.filter(c=>c.mode!=='Tabata').length,2],['Movilidad',w.moves,5]].map(([l,n,t])=>'<div><small>'+l+'</small><strong>'+n+'<small>/'+t+'</small></strong>'+progressBar(n,t)+'</div>').join('')}</div>`+(last&&timing(last)?line('Última · '+gym(last.routineId),elapsed(last.started,last.ended)) :''))}
 </div></div>`
}
function stepper(name,label,val,min,max,step,target){
 return `<div class="fit-step"><label for="fit-${name}">${label}${target==null?'':'<span class="fit-goal">'+target+'</span>'}</label><div>${btn('step',icon('minus',18),name,'',`aria-label="Restar ${label}" data-delta="-${step}"`)}<input required type="number" min="${min}" max="${max}" step="${name==='kg'?'any':1}" value="${val??''}" placeholder="—" id="fit-${name}" name="${name}" inputmode="${name==='kg'?'decimal':'numeric'}">${btn('step',icon('plus',18),name,'',`aria-label="Sumar ${label}" data-delta="${step}"`)}</div></div>`
}
function setFields(e,v,step,aim={}){
 return `<div class="fit-inputs">${timed(e)?'<input type="hidden" name="kg" value="0">':stepper('kg',barbell(e)?'kg con barra':tag(e),v.kg,0,2000,step,aim.kg)}${stepper('reps',timed(e)?'Segundos':'Repeticiones',v.reps,1,600,timed(e)?5:1,aim.reps)}${timed(e)?'<input type="hidden" name="rir" value="0">':stepper('rir','RIR',v.rir,0,10,1,aim.rir)}</div>`
}
function rest(a){
 const secs=Math.max(0,Math.ceil((a.restUntil-Date.now())/1000))
 return a.restUntil?`<div class="fit-rest">${icon('clock')}<b data-rest="${a.restUntil}">${secs?'Descanso · '+clock(secs):'Descanso completo'}</b>${btn('skip','Cerrar','','text-link')}</div>`:''
}
const validTime=t=>Number.isSafeInteger(t)&&t>0&&t<=8640000000000000
const hour=t=>new Date(t).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})
export function elapsed(start,end){
 if(!validTime(start)||!validTime(end)||end<start)return ''
 const sec=Math.floor((end-start)/1000)
 return (sec>=3600?Math.floor(sec/3600)+' h ':'')+Math.floor(sec/60)%60+' min '+String(sec%60).padStart(2,'0')+' s'
}
function timing(w){
 const duration=elapsed(w.started,w.ended)
 return duration?'<b>'+duration+'</b> · '+hour(w.started)+' – '+hour(w.ended):''
}
export function tick(){
 if(timer)refreshInterval()
 const counter=document.querySelector('[data-elapsed]')
 if(counter)counter.textContent=elapsed(+counter.dataset.elapsed,Date.now())||'—'
 const el=document.querySelector('[data-rest]')
 if(el){const n=Math.ceil((+el.dataset.rest-Date.now())/1000);el.textContent=n>0?'Descanso · '+clock(n):'Descanso completo'}
}
function live(s,a){
 const e=a.rows[a.index],pref=setting(s,e),prev=history(s,e)[0],tip=advice(s,e,a.rir),last=e.sets.at(-1),all=done(a)===total(a)
 const reps=timed(e)?Math.min(e.hi,(last?.reps??prev?.row.sets.at(-1)?.reps??e.lo-5)+5):tip.targets?.[e.sets.length]??tip.reps??e.lo
 const load=last?.kg??tip.load??(['rev','bag','push','bagrow','bridge'].includes(e.key)?0:undefined)
 const key=a.routineId+a.index
 return `<div class="fit-grid"><div>
 <section class="card fit-live">
 <div class="session-progress"><b>${gym(a.routineId)}</b><span>${done(a)} / ${total(a)} series</span>
 ${validTime(a.started)?`<strong title="${shortDate(a.date)} · Desde las ${hour(a.started)}">${icon('clock',15)} <span data-elapsed="${a.started}">${elapsed(a.started,Date.now())||'—'}</span></strong>`:''}</div>
 ${progressBar(done(a),total(a))}
 ${all?'<h2>Series completadas</h2><p>Guarda la sesión para actualizar tu progreso.</p>'+main('finish','Finalizar sesión'):rest(a)}
 <div class="lift-heading"><div><div class="lift-position">Ejercicio ${a.index+1} de ${a.rows.length}</div>
 <h2>${title(e)}</h2></div>${btn('variant',icon('settings',19),key,'icon-btn outline','aria-label="Máquina y ajustes"')}</div>
 <div class="lift-info"><b>${e.n} × ${rep(e)}</b><span>${icon('clock',15)} Descanso ${clock(e.rest)}</span></div>
 ${pref.note?'<small>'+h(pref.note)+'</small>':''}
 ${!last?ramp(e,load,pref):''}
 ${e.sets.length<e.n?`<form id="fit-set">
 ${setFields(e,{kg:load,reps,rir:a.rir},pref.step,{
 kg:tip.load==null?'Calibrar':'Objetivo '+pretty(tip.load),
 reps:'Objetivo '+reps,rir:'Objetivo '+a.rir})}
 ${submit(icon('check',18)+' Guardar serie '+(e.sets.length+1)+' de '+e.n)}
 </form>`:''}
 ${e.sets.length<e.n&&a.rows.some(r=>r!==e&&r.sets.length<r.n)?btn('defer',a.routineId==='CASA'?'Dejar para después':'Máquina ocupada','','fit-link'):''}
 ${a.rows.map((r,i)=>r.deferred&&r!==e&&r.sets.length<r.n?btn('focus','Retomar · '+title(r)+' ('+r.sets.length+'/'+r.n+')',a.routineId+i,'fit-link'):'').join('')}
 ${exerciseLog(s,e)}
 ${e.sets.map((t,i)=>line('Serie '+(i+1)+' · '+setText(e,t),btn('edit','Editar',i,'text-link'))).join('')}
 ${a.last&&a.last.i!==a.index?btn('last','Editar última serie · '+title(a.rows[a.last.i]),'','fit-link'):''}
 </section></div><div>
 ${section('Orden de ejercicios',listRows(a.rows,a.routineId,a.index))}
 ${!all&&done(a)?main('finish','Terminar antes'):''}${btn('discard','Descartar sesión','','fit-link')}</div></div>`
}
function plan(s,p){
 const id=preview||p.next,rows=build(s,id,full?3:p.week)
 return `<div class="fit-grid"><div><div class="routine-tabs">${['A','B','C'].map(k=>btn('preview',gym(k),k,k===id?'active':'','aria-pressed="'+(k===id)+'"')).join('')}</div>
 <section class="card plan-card"><div class="plan-heading"><div><h2>${names[id]}</h2>
 <small>${total({rows})} series · ${full?'Plan completo':'Ciclo '+p.week}</small>
 ${btn('full',full?'Ver ciclo actual':'Ver plan completo','','text-link')}</div>${dumbbell(true)}</div>
 ${listRows(rows,id)}
 ${s.fit?.active?main('tab','Volver a la sesión','today'):full?btn('full','Volver al ciclo actual','','btn btn-wide'):main('start','Empezar rutina '+id,id)}</section></div>
 <div>${section('Antes de entrenar',prepare(id))}${guide(s,rows,full?2:p.rir)}${fold('¿Qué es un ciclo?', '<p>A + B + C = 1 ciclo.</p>'+line('Ciclo 1','14 series')+line('Ciclo 2','17 series')+line('Desde el 3','19–20 series'))}</div></div>`
}
const chevron=()=>icon('down',17)
function drawer(symbol,label,value,body,tone='lime'){
 return `<details class="insight-fold"><summary><span class="insight-icon ${tone}">${icon(symbol,20)}</span><b>${label}</b><span class="insight-count">${value}</span>${chevron()}</summary><div>${body}</div></details>`
}
function sessionChart(points,unit,label){
 // One point per logged session. Avoid drawing an invented baseline for a single visit.
 if(points.length<2)return ''
 const low=Math.min(...points.map(p=>p.value)),high=Math.max(...points.map(p=>p.value))
 const range=Math.max(high-low,high*.1,1)
 const xy=points.map(({value},i)=>[10+300*i/(points.length-1),46-62*(value-(high+low)/2)/range])
 const path=xy.map(([x,y],i)=>(i?'L':'M')+x+' '+y).join(' ')
 const desc=points.map(p=>compactDate(p.date)+' · '+pretty(p.value)+' '+unit).join(', ')
 return `<figure class="lift-chart"><figcaption>${label} por sesión</figcaption>
 <svg role="img" aria-label="${h(desc)}" viewBox="0 0 320 92">
 <defs><linearGradient id="session-fill" x2="0" y2="1"><stop stop-color="#dbfa79" stop-opacity=".36"/><stop offset="1" stop-color="#dbfa79" stop-opacity="0"/></linearGradient></defs>
 <path d="M10 15H310M10 46H310M10 77H310" stroke="#ffffff30" stroke-dasharray="3 5"/>
 <path d="${path} L310 92H10Z" fill="url(#session-fill)"/>
 <path d="${path}" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>
 ${xy.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="4" fill="#1c2b37" stroke="currentColor" stroke-width="2.5"><title>${compactDate(points[i].date)} · ${pretty(points[i].value)} ${unit}</title></circle>`).join('')}
 <circle cx="310" cy="${xy.at(-1)[1]}" r="9" fill="#dbfa7938"/><circle cx="310" cy="${xy.at(-1)[1]}" r="4" fill="currentColor"/>
 </svg><div>${[points[0],points.at(-1)].map(p=>'<span>'+compactDate(p.date)+' · '+pretty(p.value)+' '+unit+'</span>').join('')}</div></figure>`
}
function exerciseProgress(s,e,choices){
 const hist=history(s,e).sort((a,b)=>b.date.localeCompare(a.date))
 const latest=hist[0],sets=hist.flatMap(t=>t.row.sets)
 const byReps=timed(e)||(['push','rev','bridge','bag','bagrow'].includes(e.key)&&sets.every(t=>t.kg===0))
 const unit=timed(e)?'s':byReps?'reps':tag(e)
 const metric=timed(e)?'Mejor tiempo':byReps?'Máx. repeticiones':assisted(e)?'Menor ayuda':'Carga máxima'
 const peak=items=>items.reduce((a,b)=>{
  const diff=byReps?0:assisted(e)?a.kg-b.kg:b.kg-a.kg
  return diff>0||(!diff&&b.reps>a.reps)?b:a
 })
 const value=t=>byReps?t.reps:t.kg
 const points=hist.slice(0,8).reverse().map(t=>({date:t.date,value:value(peak(t.row.sets))}))
 const best=peak(sets),last=peak(latest.row.sets)
 const row=latest.row,p=schedule(s)
 // Match the same exercise and rep range when the next cycle changes the number of sets.
 const next=[0,1,2].flatMap(n=>{const {id,rows,rir}=upcoming(s,p,n);return rows.map(r=>({...r,rir,id}))}).find(r=>title(e)===title(r)&&r.lo===row.lo&&r.hi===row.hi)??row
 const hint=advice(s,next,next.rir??p.rir)
 const target=timed(e)?Math.min(next.hi,latest.row.sets.at(-1).reps+5)+' s':
  hint.load==null?'Calibrar · '+next.n+' × '+next.lo+' reps':goal(next,byReps?{...hint,load:null}:hint)
 const mark=t=>`<strong>${pretty(value(t))}</strong> <span>${unit}${byReps?'':' × '+t.reps}</span>`
 const breakdown=latest.row.sets.map(t=>timed(e)?t.reps+' s':byReps?t.reps+' reps':pretty(t.kg)+' × '+t.reps)
 return `<section class="card insight-hero">
 <div class="trend-picker">${icon('dumbbell',22)}<select aria-label="Ejercicio para comparar" id="fit-trend">${choices.map(r=>option(title(r),title(r),title(e))).join('')}</select>${chevron()}</div>
 <div class="lift-marks"><div><small>Última · ${compactDate(latest.date)}</small>${mark(last)}</div>
 <div><small>${icon('trophy',15)} Récord</small>${mark(best)}</div></div>
 ${points.length>1?sessionChart(points,unit,metric):'<div class="first-sets"><span>Series</span>'+breakdown.map(t=>'<b>'+t+'</b>').join('')+'</div>'}
 <div class="next-target">${icon('right',20)}<div><small>Próximo objetivo${next.id?' · '+gym(next.id):''}</small><b>${target}</b></div></div>
 ${exerciseLog(s,e)}</section>`
}
function stats(s){
 const f=s.fit||empty(),past=s.workouts.slice().reverse().sort((a,b)=>b.date.localeCompare(a.date))
 const rows=past.filter(w=>w.plan===2).flatMap(w=>w.rows).filter(e=>e.sets.length)
 const choices=[...new Map(rows.map(e=>[title(e),e])).values()]
 const e=choices.find(e=>title(e)===trend)||choices[0]
 const duration=f.cardio.filter(x=>x.minutes===20&&x.km>0).slice().reverse()
 const measures=Object.entries(reach).map(([k,l])=>{
 const points=f.metrics.filter(x=>x[k]!=null)
 return line(l,points.length?(points.length>1?'<small>Inicio '+pretty(points[0][k])+' cm</small>':'')+'<b>'+pretty(points.at(-1)[k])+' cm</b>':'—')
 }).join('')
 const liftView=e?exerciseProgress(s,e,choices):`<section class="card insight-hero empty-lift">
 <div class="lift-position">Fuerza</div><h2>Tu primera marca</h2><p>Guarda una sesión para ver tus pesos y repeticiones.</p>
 ${f.active?main('tab','Continuar sesión','today'):main('preview','Ver rutina '+schedule(s).next,schedule(s).next)}</section>`
 const archive=past.map(w=>'<details><summary>'+shortDate(w.date)+' · '+h(gym(w.routineId))+(w.plan===2?' · '+done(w)+' series'+(timing(w)?'<br>'+timing(w):''):' · registro anterior')+'</summary>'+(w.plan===2?w.rows.filter(r=>r.sets.length).map(r=>'<p><b>'+title(r)+'</b><small>'+summary(r)+'</small>'+historyBar(s,w,r)+'</p>').join(''):'<small>Sesión guardada sin desglose de series.</small>')+'</details>').join('')
 const resistance=btn('cardio','Registrar cardio','','btn btn-wide')+
 (duration.length?'<h3>Distancia en 20 minutos</h3>'+duration.slice(0,6).map(t=>line(shortDate(t.date)+' · '+h(t.mode),pretty(t.km)+' km · '+t.effort+'/10')).join(''):'')+
 f.cardio.slice(-8).reverse().map((t,i)=>line(h(t.mode)+' · '+t.minutes+' min<small>'+shortDate(t.date)+' · '+t.effort+'/10'+(t.km?' · '+pretty(t.km)+' km':'')+'</small>',btn('cardio','Editar',f.cardio.length-i-1,'text-link'))).join('')
 const body=measures+btn('measure','Registrar o corregir medidas','','btn btn-wide')+
 (f.metrics.length?'<details><summary>Historial de medidas</summary>'+f.metrics.slice().reverse().map(x=>line(shortDate(x.date),'<small>'+Object.entries(reach).filter(([k])=>x[k]!=null).map(([k,v])=>v+' '+pretty(x[k])+' cm').join(' · ')+'</small>')).join('')+'</details>':'')+
 btn('health','Registrar peso o sueño','','fit-link')
 const photos='<p class="minor">Opcionales. Se guardan en este dispositivo y se incluyen en las copias JSON.</p>'+btn('photo','Añadir foto','','btn btn-wide')+
 ((f.photos||[]).length?'<details><summary>Ver fotos ('+f.photos.length+')</summary><div class="fit-photos">'+f.photos.map((v,i)=>'<div><img loading="lazy" src="'+h(v.image)+'" alt="Foto del '+shortDate(v.date)+'">'+line(shortDate(v.date),btn('drop-photo',icon('trash',18),i,'icon-btn','aria-label="Eliminar foto"'))+'</div>').join('')+'</div></details>':'')
 return `<div class="fit-grid insights"><div>${liftView}</div><div class="card insight-menu">
 ${drawer('calendar','Historial de fuerza',past.length||'',archive||'<p>Tus sesiones aparecerán aquí.</p>')}
 ${drawer('pulse','Resistencia',f.cardio.length||'',resistance,'blue')}
 ${drawer('stretch','Medidas y flexibilidad',f.metrics.length||'',body,'purple')}
 ${drawer('camera','Fotos de progreso',f.photos?.length||'',photos,'gold')}</div></div>`
}
function upcoming(s,p,n){
 const id='ABC'[('ABC'.indexOf(p.next)+n)%3],cycle=Math.min(16,1+Math.floor((p.count+n)/3)),rir=cycle===1?3:2
 return {id,cycle,rir,rows:build(s,id,cycle)}
}
function weekRing(label,symbol,tone,n,total){
 return `<div class="week-goal ${tone}"><div>
 <svg viewBox="0 0 84 84" aria-hidden="true" fill="none" stroke-width="6">
 <circle cx="42" cy="42" r="37" stroke="#ffffff20"/>
 ${n?`<circle cx="42" cy="42" r="37" pathLength="100" stroke="currentColor" stroke-linecap="round" stroke-dasharray="${Math.min(100,n*100/total)} 100" transform="rotate(-90 42 42)"/>`:''}</svg>
 <b>${n}<span>/${total}</span></b></div><strong>${icon(symbol,16)} ${label}</strong></div>`
}
function analysis(s,p,w){
 const logs=w.w.filter(t=>t.plan===2),gymCount=w.w.filter(t=>t.routineId!=='CASA').length
 const live=s.fit?.active,active=live&&w.inWeek(live.date)
 const cycle=active?live.week:logs.at(-1)?.week??p.week
 const target=volume(['A','B','C'].flatMap(id=>build(s,id,cycle)),true)
 const avg=(arr,key,delta=0)=>{const a=arr.filter(r=>r.date>=addDays(w.start,delta)&&r.date<=addDays(w.end,delta));return a.length?pretty(sum(a,r=>r[key])/a.length):'—'}
 const warnings=[...new Set(logs.flatMap(t=>t.rows.filter(r=>r.sets.some(set=>set.reps<r.lo||(!timed(r)&&set.rir<t.rir-1))).map(title)))]
 const cardio=w.cardio.filter(c=>c.mode!=='Tabata'),intervals=w.cardio.filter(c=>c.mode==='Tabata')
 const count=sum(w.rows,r=>r.sets.length)
 const stat=(value,label)=>'<div><b>'+value+'</b><small>'+label+'</small></div>'
 const muscles=[...new Set([...Object.keys(target),...Object.keys(w.v)])]
  .sort((a,b)=>(w.v[b]||0)-(w.v[a]||0)).map(m=>{
   const n=w.v[m]||0,t=target[m]
   return `<div class="muscle-line"><span>${m}</span>${progressBar(n,t||n||1)}<b>${pretty(n)}${t?'<span> / '+pretty(t)+'</span>':''}</b></div>`
  })
 const loads=offset!==0?'':[0,1,2].map(n=>{
 const {id,cycle,rir,rows}=upcoming(s,p,n)
 return `<details class="load-plan"><summary><span class="routine-key">${id}</span><div><b>${names[id]}</b><small>${gym(id)} · Ciclo ${cycle} · RIR ${rir}</small></div>${chevron()}</summary>${guide(s,rows,rir,true)}</details>`
 }).join('')
 return `<div class="fit-grid insights"><div>
 <section class="card insight-hero weekly">
 <div class="fit-week">${btn('week',icon('left'),-1,'icon-btn outline','aria-label="Semana anterior"')}<div><b>${offset===0?'Esta semana':offset===-1?'Semana pasada':'Semana'}</b><small>${weekLabel(w)}</small></div>${btn('week',icon('right'),1,'icon-btn outline','aria-label="Semana siguiente" '+(offset===0?'disabled':''))}</div>
 <div class="week-rings">${weekRing('Gym','dumbbell','lime',gymCount,3)}${weekRing('Cardio','pulse','blue',cardio.length,2)}${weekRing('Movilidad','stretch','purple',w.moves,5)}</div>
 <div class="stat-strip">${stat(count,'Series')}${stat(sum(cardio,c=>c.minutes)+' min','Cardio')}${stat(sum(intervals,c=>c.minutes)+' min','Tabata')}</div>
 ${active?'<small class="ongoing">Incluye las series en curso</small>':''}</section>
 ${warnings.length?`<div class="card insight-menu">${drawer('warning','Revisar carga',warnings.length,'<p>'+warnings.join(' · ')+'</p>','gold')}</div>`:''}
 <section class="card muscle-card"><h2>Series por músculo</h2>
 ${count?'<small>Semana / plan del ciclo '+cycle+' · estimación</small>'+muscles.slice(0,3).join(''):'<p>Sin series registradas.</p>'}
 <details><summary><span>${count?'Ver todos':'Ver plan por músculo'}</span><span>Ver menos</span> ${chevron()}</summary>${count?'':'<small>Referencia · ciclo '+cycle+' completo</small>'}${muscles.slice(count?3:0).join('')}<small>Series directas × 1 · indirectas × 0,5</small></details></section>
 </div><div>
 ${offset===0?'<section class="card next-loads"><h2>Próximas cargas</h2>'+loads+'</section>':''}
 <section class="card recovery"><h2>Peso y sueño</h2><div class="stat-strip">${stat(avg(s.weights,'weight')+' kg','Peso medio')}${stat(avg(s.sleep,'hours')+' h','Sueño medio')}</div>
 <small>Semana anterior · ${avg(s.weights,'weight',-7)} kg</small>
 ${btn('health','Peso, sueño y copias '+icon('right',16),'','fit-link')}</section></div></div>`
}
export function training(s){
 const p=schedule(s),a=s.fit?.active,w=weekData(s,tab==='analysis'?offset:0)
 return `<div class="fit" data-view="${tab}"><div class="fit-title"><h1>${a&&tab==='today'?'Sesión':tabs[tab]}</h1><small>Ciclo ${p.week}/16 · ${p.phase}</small></div>
 <nav class="dock" aria-label="Entrenamiento"><button class="nav-item" data-action="go" data-tab="home">${icon('home',21)}<span>Inicio</span></button>${Object.entries(tabs).map(([k,v])=>btn('tab',icon(({today:'dumbbell',plan:'list',stats:'trophy',analysis:'bar'})[k],21)+'<span>'+(k==='today'&&a?'Sesión':v)+'</span>',k,'nav-item '+(k===tab?'active':''),'aria-pressed="'+(k===tab)+'"')).join('')}</nav>
 ${p.count>=48?'<p class="fit-note">Has completado el bloque. Revisa tus marcas antes de iniciar otro.</p>':''}
 ${a&&tab!=='today'?btn('tab','Continuar sesión · '+done(a)+' series guardadas','today','fit-link'):''}
 ${tab==='today'?(a?live(s,a):today(s,p,w)):tab==='plan'?plan(s,p):tab==='stats'?stats(s):analysis(s,p,w)}
 </div>`
}
export function resetTraining(){tab='today';offset=0;preview='';full=false;trend=''}
export function selectTrend(v){trend=v}
export async function trainingAction(action,el,s,api){
 const {showModal,modalHeading,closeModal,render,commit,go}=api,id=el.dataset.id??''
 const f=s.fit??=empty(),a=f.active,today=localDate()
 const modal=(name,body,sub='')=>showModal(modalHeading(name,sub)+body)
 const form=(k,b,t)=>'<form class="form-grid" id="fit-'+k+'">'+b+submit(t)+'</form>'
 switch(action){
 case 'warmup':return modal('Calentamiento · '+gym(id),warmupText(id))
 case 'csv':{
 const e=s.workouts.filter(w=>w.plan===2).flatMap(w=>w.rows).find(r=>title(r)===id&&r.sets.length)
 if(!e)return
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([exerciseCSV(s,e)],{type:'text/csv;charset=utf-8'}))
 link.download=title(e).toLowerCase().replaceAll(' ','-')+'.csv'
 document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 return
 }
 case 'history-bar':{
 const r=findRow(s,id)
 return modal(title(r),form('convert','<input type="hidden" name="row" value="'+h(id)+'"><p>Solo si anotaste los discos de un lado en todas las series. La app sumará ambos lados y la barra.</p>'+input('bar','Peso real de la barra (kg)',.1,100,setting(s,r).bar??'','any','required'),'Revisar totales'),summary(r))
 }
 case 'undo-bar':{
 const r=findRow(s,id)
 if(!r.sets.every(t=>t.converted)||!confirm('¿Recuperar los números originales de este ejercicio?'))return
 r.sets=r.sets.map(({converted,side,bar,...t})=>({...t,kg:side}))
 return commit('Registro original recuperado')
 }
 case 'health':return go('health')
 case 'tab':tab=id;offset=0;return render(true)
 case 'week':offset=Math.min(0,offset+Number(id));return render()
 case 'preview':if(!['A','B','C'].includes(id))return;full=false;tab='plan';preview=id;return render(true)
 case 'full':full=!full;return render()
 case 'start':
 if(a||!['A','B','C'].includes(id))return
 if(s.workouts.some(w=>w.plan===2&&w.date===today)&&!confirm('Ya has entrenado hoy. ¿Quieres registrar una segunda sesión independiente?'))return
 f.active=start(s,id);resetTraining();window.scrollTo(0,0);return commit('Sesión abierta')
 case 'defer':
 if(!a||!deferExercise(a))return
 window.scrollTo(0,0);return commit('Ejercicio pendiente. Volverás a él al final.')
 case 'focus':a.index=Number(id.at(-1));window.scrollTo(0,0);return commit()
 case 'last':a.index=a.last.i;render();return showEdit(a.last.j)
 case 'edit':return showEdit(+id)
 case 'remove':{
 if(!confirm('¿Eliminar esta serie?'))return
 a.rows[a.index].sets.splice(+id,1);a.last=null;a.restUntil=0;closeModal();return commit('Serie eliminada')
 }
 case 'skip':a.restUntil=0;el.closest('.fit-rest').remove();return api.saveQuiet()
 case 'step':{
 const x=el.closest('form').elements[id]
 const v=x.value===''?0:Number(x.value)
 x.value=Math.min(+x.max,Math.max(+x.min,Math.round((v+Number(el.dataset.delta))*100)/100))
 x.dispatchEvent(new Event('input',{bubbles:true}))
 return}
 case 'variant':{
 const rid=id.slice(0,-1),i=+id.at(-1),liveEdit=a&&a.routineId===rid
 const e=liveEdit?a.rows[i]:build(s,rid)[i],prefs=setting(s,e)
 return modal('Máquina y ajustes',form('variant',`<input type="hidden" name="key" value="${id}">
 <label class="field">Ejercicio<select name="variant" ${e.sets.length?'disabled':''}>${lifts[e.key].names.map((n,i)=>option(i,n,e.variant)).join('')}</select></label>
 ${e.sets.length?'<small>Ya hay series guardadas. Se conserva la variante de esta sesión.</small>':''}
 <label class="field">Ajustes de esta variante<input name="note" maxlength="120" placeholder="Ej. Asiento 4, agarre neutro" value="${h(prefs.note)}"></label>
 ${timed(e)?'<input type="hidden" name="step" value="1">':input('step','Salto de carga (kg)',.01,100,prefs.step,'any','required')}
 <small>Las cargas se recuerdan por variante. Usa siempre la misma máquina para comparar.</small>`,'Guardar ajustes'))
 }
 case 'discard':if(confirm('¿Descartar esta sesión y sus series? Se conservará el historial anterior.')){f.active=null;return commit('Sesión descartada')}return
 case 'finish':
 if(done(a)<total(a))return modal('Quedan series pendientes','<p>Se guardarán las '+done(a)+' series realizadas.</p>'+main('close','Guardar y mantener el turno','stay')+(a.routineId==='CASA'?'':btn('close','Guardar y pasar a la siguiente','next','btn btn-wide')))
 case 'close':finish(s,id!=='stay');const duration=elapsed(a.started,s.workouts.at(-1).ended);closeModal();resetTraining();window.scrollTo(0,0);return commit('Sesión guardada'+(duration?' · '+duration:' en Progreso'))
 case 'interval':
 return modal('Tabata',intervals.map((name,i)=>line(name,'20 s')).join('')+'<p>10 s de pausa entre ejercicios. Dos vueltas.</p>'+main('begin-interval','Empezar · 4 min'),'Después de calentar · Ritmo cómodo')
 case 'begin-interval':
 timer={saved:0,start:Date.now()}
 return modal('Tabata','<div class="gym-timer" data-interval>'+timerHtml()+'</div>'+btn('pause-interval','Pausar','','btn btn-wide')+btn('stop-interval','Salir','','fit-link'))
 case 'pause-interval':
 if(!timer)return
 if(timer.start==null)timer.start=Date.now()
 else{timer.saved=elapsedInterval();timer.start=null}
 return refreshInterval()
 case 'stop-interval':timer=null;return closeModal()
 case 'save-interval':
 if(!timer||!intervalAt(elapsedInterval()).done)return
 timer=null
 return modal('Tabata · 4 min',form('cardio','<input type="hidden" name="mode" value="Tabata"><input type="hidden" name="index" value=""><input type="hidden" name="minutes" value="4"><input type="hidden" name="km" value=""><input type="hidden" name="date" value="'+today+'">'+input('effort','Esfuerzo del 1 al 10',1,10,'',1,'required'),'Guardar'))
 case 'move':{
 const i=+id||0,moved=s.completions[today]?.includes('movilidad')
 const [label,how]=movement[i]
 return modal('Movilidad · '+(i+1)+' de 6',progressBar(i+1,6)+'<h2>'+label+'</h2><p>'+how+'</p>'+
 (i<5?main('move','Siguiente',i+1):moved?main('stop-interval','Listo'):main('moved','Completar movilidad'))+
 (i?btn('move','Anterior',i-1,'fit-link'):'')+(moved?btn('moved','Desmarcar hoy','','fit-link'):''),'Sin dolor ni rebotes')
 }
 case 'moved':closeModal();return api.toggle()
 case 'cardio':{
 const c=id!==''?f.cardio[+id]:{}
 return modal('Resistencia',form('cardio',`<input type="hidden" name="index" value="${id}"><label class="field">Actividad<select name="mode">${['Caminar','Bici','Correr','Baile','Elíptica','Tabata','Otra'].map(l=>option(l,l,c.mode)).join('')}</select></label>
 <label class="field">Fecha<input name="date" type="date" max="${today}" value="${c.date||today}" required></label>
 ${input('minutes','Minutos',1,1440,c.minutes??20,1,'required')}${input('effort','Esfuerzo percibido de 1 a 10',1,10,c.effort??4,1,'required')}${input('km','Kilómetros (opcional)',0,1000,c.km??'')}`,'Guardar actividad')+(id!==''?btn('remove-cardio','Eliminar actividad',id,'fit-link'):''),cardioPlan(schedule(s).week))}
 case 'remove-cardio':if(confirm('¿Eliminar esta actividad?')){f.cardio.splice(+id,1);closeModal();return commit('Actividad eliminada')}return
 case 'photo':return modal('Foto de progreso',form('photo','<label class="field">Foto de hoy<input type="file" name="image" accept="image/*" required></label>','Guardar en este dispositivo'),'La imagen se reduce de tamaño y se incluye en la copia de seguridad local.')
 case 'drop-photo':if(confirm('¿Eliminar esta foto de la app?')){f.photos.splice(+id,1);return commit('Foto retirada')}return
 case 'measure':{
 const m=f.metrics.find(x=>x.date===today)||{}
 return modal('Medidas de hoy',form('measure',input('waist','Cintura (cm)',1,400,m.waist??'')+input('ankle','Rodilla a pared (cm)',0,80,m.ankle??'')+'<small>Talón apoyado y rodilla tocando la pared. Anota la distancia del pie más limitado.</small>'+input('reach','Manos a pies (cm)',-150,150,m.reach??'')+'<small>Sentado con las piernas extendidas, mide hasta los dedos sin forzar. Usa un valor negativo si te faltan centímetros y positivo si los superas.</small>','Guardar medidas'))
 }
 }
 function showEdit(j){
 const e=a.rows[a.index]
 return modal('Corregir serie '+(j+1),form('edit','<input type="hidden" name="index" value="'+j+'">'+setFields(e,e.sets[j],setting(s,e).step),'Guardar corrección')+btn('remove','Eliminar esta serie',j,'fit-link'),title(e))
 }
}
export function variantChange(form,s){
 const id=form.elements.key.value,r=build(s,id.slice(0,-1))[+id.at(-1)]
 r.variant=+form.elements.variant.value
 const pref=setting(s,r)
 form.elements.note.value=pref.note
 form.elements.step.value=pref.step
}
export async function trainingSubmit(form,s,api){
 const f=s.fit,a=f.active,fd=new FormData(form),v=Object.fromEntries(fd),idx=+v.index
 let message=''
 switch(form.id){
 case 'fit-convert':{
 const r=findRow(s,v.row),sets=convertRow(r,+v.bar)
 if(!confirm(title(r)+' · '+sets.map((t,i)=>r.sets[i].kg+' → '+t.kg+' kg').join(' / ')+'\n¿Corregir los pesos de esta sesión?'))return
 r.sets=sets
 message='Totales guardados';break}
 case 'fit-variant':{
 const rid=v.key.slice(0,-1),i=+v.key.at(-1),r=a?.routineId===rid?a.rows[i]:build(s,rid)[i]
 if(!r.sets.length){r.variant=+v.variant;f.choices[v.key]=r.variant}
 f.prefs[title(r)]={note:v.note.trim(),step:+v.step,...(barbell(r)&&setting(s,r).bar?{bar:setting(s,r).bar}:{})};message='Ajustes guardados';break
 }
 case 'fit-set':case 'fit-edit':{
 const t={kg:+v.kg,reps:+v.reps,rir:+v.rir},i=a.index
 // Barbell entries include the bar. Only legacy records may need manual conversion.
 if(barbell(a.rows[i]))t.includesBar=true
 if(form.id==='fit-set'){
 const j=a.rows[i].sets.length;record(a,t);a.last={i,j}
 }else{a.rows[i].sets[idx]=t;message='Serie corregida'}
 window.scrollTo(0,0);break}
 case 'fit-cardio':{
 const c={mode:v.mode,date:v.date,minutes:+v.minutes,effort:+v.effort,km:v.km===''?null:+v.km}
 if(v.index==='')f.cardio.push(c);else f.cardio[idx]=c
 f.cardio.sort((a,b)=>a.date.localeCompare(b.date));message='Actividad guardada';break}
 case 'fit-photo':{
 const button=form.querySelector('button[type="submit"]')
 if(button.disabled)return
 button.disabled=true
 try{
  const image=await shrinkPhoto(v.image)
  if(!form.isConnected)return
  f.photos??=[]
  f.photos.push({date:localDate(),image});message='Foto guardada'
 }finally{button.disabled=false}
 break}
 case 'fit-measure':{
 const date=localDate(),m={date}
 for(const k in reach)if(v[k]!=='')m[k]=+v[k]
 if(Object.keys(m).length===1)throw Error('Introduce al menos una medida.')
 f.metrics=f.metrics.filter(t=>t.date!==date);f.metrics.push(m);message='Medidas guardadas';break}
 }
 api.closeModal();return api.commit(message)
}
