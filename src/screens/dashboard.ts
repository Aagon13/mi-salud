import {missions} from '../data/seed.js'
import {localDate} from '../lib/dates.js'
import {levelInfo,totalXP,isMissionDone,todayXP} from '../lib/progress.js'
import {icon} from '../ui/icons.js'
import {avocado,dumbbell,buddy} from '../ui/illustrations.js'
import type {AppData} from '../types.js'

const skills=[['nutricion','Nutrición','leaf'],['fuerza','Fuerza','dumbbell'],['movilidad','Movilidad','stretch'],['descanso','Descanso','moon']] as const
const stages=[[1,'Brote'],[3,'Impulso'],[6,'Vuelo'],[10,'Corona']] as const
const labels:Record<string,string>={fuerza:'Fuerza',movilidad:'Movilidad · 15 min',cocina:'Preparar comida',plan:'Planificar el menú',sueno:'Registrar el sueño'}
export function dashboard(s:AppData):string{
 const date=localDate(),xp=totalXP(s),lv=levelInfo(xp)
 const done=missions.filter(m=>isMissionDone(s,date,m.id)).length
 const entries=missions.map(m=>{
  const yes=isMissionDone(s,date,m.id)
  return `<button type="button" class="mission-row ${yes?'is-done':''}" data-action="toggle-mission" data-id="${m.id}" aria-pressed="${yes}"><span class="mission-check">${yes?icon('check',16):''}</span><span class="mission-name">${labels[m.id]||m.name}</span><span class="mission-xp">+${m.xp} XP</span></button>`
 }).join('')
 return `<div class="hub">
 <div class="portals">
 <button class="portal grove" data-action="go" data-tab="planner"><span class="portal-copy"><b>Alimentación</b><span>Menú, compra y despensa</span><i>${icon('right',19)}</i></span>${avocado()}</button>
 <button class="portal iron" data-action="go" data-tab="training"><span class="portal-copy"><b>Entrenamiento</b><span>${s.fit?.active?'Continuar sesión':'Rutinas y progreso'}</span><i>${icon('right',19)}</i></span>${dumbbell()}</button>
 </div>
 <div class="hub-label"><h2>Mi progreso</h2><span>${icon('sparkle',16)} +${todayXP(s,date)} XP hoy</span></div>
 <section class="player-panel">
 <button class="player" data-action="evolution" aria-label="Nivel ${lv.level}. Ver evolución">
 ${buddy(lv.level)}
 <span class="player-info"><span class="lv-head"><b>Nivel ${lv.level}</b>${icon('right',17)}</span>
 <span class="xp-bar"><i style="width:${lv.percent}%"></i></span>
 <span class="lv-total">${lv.earned} / ${lv.needed} XP</span></span></button>
 <div class="merits">${skills.map(([key,label,i])=>{
  const amount=totalXP(s,key),rank=levelInfo(amount)
  return `<button data-action="merit" data-id="${key}" class="medal ${key} ${amount>0?'earned':''}"><span>${icon(i,22)}</span><b>${label}</b><small>Nv. ${rank.level}</small></button>`
 }).join('')}</div>
 </section>
 <details id="missions" class="daily"><summary>${icon('check',20)} Misiones de hoy <b>${done}/${missions.length}</b>${icon('down',18)}</summary>${entries}</details>
 </div>`
}
export function evolution(s:AppData,id:string){
 const skill=skills.find(([key])=>key===id)
 const points=totalXP(s,skill?.[0]),lv=levelInfo(points)
 const days=skill?Object.values(s.completions).filter(ids=>missions.some(m=>m.category===skill[0]&&ids.includes(m.id))).length:0
 const badges=skill?[1,7,30,100].map(n=>`<span class="${days>=n?'met':''}">${days>=n?icon('check',14):''}${n} ${n===1?'día':'días'}</span>`).join(''):''
 const active=stages.filter(([n])=>n<=lv.level).length-1
 const next=stages[active+1]
 const threshold=(n:number)=>50*(n-1)*(n+2)
 const info=skill?(lv.needed-lv.earned)+' XP para subir':next?(threshold(next[0])-points)+' XP para '+next[1]:'Evolución máxima'
 const detail=skill?missions.filter(m=>m.category===skill[0]).map(m=>`<div class="history-row"><b>${labels[m.id]}</b><span>+${m.xp} XP</span></div>`).join(''):
 '<div class="evo-grid">'+stages.map(([n,name],i)=>{
  const art=buddy(n).replaceAll('id="','id="form'+n+'-').replaceAll('url(#','url(#form'+n+'-')
  return `<div class="evo-stage ${i===active?'current':''}">${art}<b>${name}</b><small>Nivel ${n}</small><small>${i===active?'Actual':threshold(n)+' XP'}</small></div>`
 }).join('')+'</div>'
 return {title:skill?.[1]||'Evolución',body:`<div class="lv-preview">${skill?icon(skill[2],38):''}<b>Nivel ${lv.level} · ${points} XP</b><span>${info}</span></div>${skill?`<h3 class="badgetitle">Méritos · ${days} ${days===1?'día activo':'días activos'}</h3><div class="milestones">${badges}</div>`:''}${detail}<button class="btn btn-primary btn-wide" data-action="missions">Misiones de hoy</button>`}
}
