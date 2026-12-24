export const barbell=e=>['bench','squat','hinge','military'].includes(e.key)&&!e.variant||e.key==='incline'&&e.variant===1
export const roundKg=n=>Math.round(n*1000)/1000
export function totalKg(side,bar){
 const total=roundKg(2*side+bar)
 if(!Number.isFinite(bar)||bar<=0||bar>100||!Number.isFinite(side)||side<0||total>2000)throw Error('Comprueba la barra y los discos.')
 return total
}
export function convertRow(row,bar){
 if(!barbell(row)||!row.sets.length||row.sets.some(t=>t.bar!=null||t.includesBar))throw Error('Esa carga ya incluye la barra o no es compatible.')
 return row.sets.map(t=>({...t,kg:totalKg(t.kg,bar),side:t.kg,bar,converted:true}))
}
export function warmups(load,bar,step){
 if(!(load>0&&step>0)||bar>=load)return []
 const result=bar?[{kg:bar,reps:8}]:[]
 for(const [ratio,reps] of [[.5,6],[.75,3]]){
  const kg=roundKg(bar+Math.floor((load*ratio-bar)/step)*step)
  if(kg>(result.at(-1)?.kg??bar)&&kg<load)result.push({kg,reps})
 }
 return result
}
