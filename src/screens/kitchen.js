import {readCart,imported,matches,applyCart,covered} from '../lib/importCart.js'
import {icon as I} from '../ui/icons.js'
import {escapeHTML as e,normalizeName as norm,optUnits,uid,unitGroup,toBase} from '../lib/helpers.js'
import {currentWeek,localDate,addDays,shortDate,dateLabel,weekStart} from '../lib/dates.js'
import {catalog,cats,macros,info,fillWeek,kinds,labels} from '../data/menu.js'
import {enoughForRecipe} from '../lib/planner.js'
import {list,stock,quote,need,prices,offers,rate,group,key,amount,cat,basis,eur,fmt,round,usable,portion,put,remove,update,record,checkout,spend,cook} from '../lib/market.js'
let s,api,tab,filter=0,q='',store='',day=localDate(),fold=new Set(),undo=null
const today=localDate
const btn=(a,t,cl='btn',id='',attr='')=>`<button type="button" class="${cl}" data-action="${a}" data-id="${e(id)}" ${attr}>${t}</button>`
const ib=(a,i,title,id='',cl='')=>btn(a,I(i,19),'icon-btn '+cl,id,`title="${e(title)}" aria-label="${e(title)}"`)
const go=(t,label)=>btn('go',label,'btn','',`data-tab="${t}"`)
const sum=a=>a.reduce((z,x)=>z+(x.price||0),0)
const date=d=>dateLabel(d,{day:'numeric',month:'short'})
const stores=()=>[...new Set([...s.market.prices,...s.groceries,...s.pantry,...Object.values(s.market.overrides)].map(x=>x.store).filter(Boolean))]
const emoji=x=>info(group(x))?.emoji||['🍏','🐟','🥛','🌾','🫘','🛍️'][cat(x)]
const h=(title,actions='',note='')=>`<div class="topline"><div><h1>${title}</h1>${note?`<div class="minor">${note}</div>`:''}</div><div class="tools">${actions}</div></div>`
const addBtn=(a,t='Añadir producto')=>btn(a,I('plus')+'<span>'+t+'</span>','btn btn-primary','','aria-label="'+e(t)+'"')
const empty=(msg,sub='',cta='')=>`<div class="card blank">${I('basket',30)}<h3>${msg}</h3><p>${sub}</p>${cta}</div>`
const field=(l,html)=>`<label class="field">${l}${html}</label>`
const text=(name,val='',placeholder='',attr='')=>`<input name="${name}" value="${e(val)}" placeholder="${e(placeholder)}" maxlength="80" ${attr}>`
const num=(n,v,min='0.001',extra='required')=>`<input name="${n}" type="number" step="any" min="${min}" inputmode="decimal" value="${e(v)}" ${extra}>`
const opt=(v,l,sel)=>`<option value="${e(v)}" ${v===sel?'selected':''}>${e(l)}</option>`
const dl=(name,values)=>`<datalist id="${name}">${[...new Set(values)].map(v=>opt(v,v)).join('')}</datalist>`
const show=(title,html,desc='')=>api.showModal(api.modalHeading(title,desc)+html)
const form=(a,html,cta,id='',foot='')=>`<form id="market-form" data-mode="${a}" data-id="${e(id)}" class="form-grid">${html}<button class="btn btn-primary btn-wide">${cta}</button>${foot}</form>`
const search=(placeholder='Buscar producto…')=>`<label class="finder">${I('search',19)}<input type="search" aria-label="Buscar" id="query" value="${e(q)}" placeholder="${placeholder}"></label>`
const match=(...v)=>norm(v.join(' ')).includes(norm(q))
const tabs=choices=>`<div class="seg">${choices.map((v,i)=>btn('filter',v,filter===i?'on':'',i,'aria-pressed="'+(filter===i)+'"')).join('')}</div>`
const tags=['leaf','food','fridge','chef','basket','list']
function sections(rows,row,emptyMsg){
 if(!rows.length)return empty(emptyMsg,'',q||filter||store?btn('clear','Quitar filtros'):'')
 return cats.map((label,j)=>{
 let a=rows.filter(x=>cat(x)===j);if(!a.length)return ''
 return `<section class="block">${btn('fold',`<span class="cat-mark m${j}">${I(tags[j])}</span>${label}<span class="count">${a.length}</span><span class="spacer"></span>${I('down',18)}`,'ghead '+(fold.has(j)?'folded':''),j,'aria-expanded="'+!fold.has(j)+'"')}${fold.has(j)?'':a.map(row).join('')}</section>`
 }).join('')
}
function summary(){
 let rows=list(s), m=s.market,paid=spend(s,currentWeek()), quotes=rows.map(g=>quote(s,g)),budget=m.budget,total=sum(quotes)+sum(paid),diff=budget-total
 const missing=[...paid,...quotes].filter(x=>x.price==null).length
 return `<section class="banner"><div class="hero-copy"><div class="btitle">${I('wallet',19)} Esta semana ${ib('budget','edit','Editar presupuesto')}</div><div class="bigmoney">${eur(total)} <small>de ${eur(budget)}</small></div><div class="budgetbar"><b style="width:${budget>0?Math.min(100,total*100/budget):total?100:0}%;background:${diff<0?'#b65133':''}"></b></div><div class="bfoot">Estimación · ${diff<0?eur(-diff)+' por encima':eur(diff)+' disponibles'}${missing?' · '+missing+' sin precio':''}</div></div><img src="./assets/bag.svg" alt=""></section>`
}
function item(g){
 let v=quote(s,g)
 return `<div class="line ${g.checked?'checked':''}">${btn('check',g.checked?I('check',16):'','tick',g.id,`aria-label="Marcar ${e(g.name)}" aria-pressed="${!!g.checked}"`)}
 ${btn('edit-g',`<span class="emoji">${emoji(g)}</span><span class="flexname"><b>${e(g.name)}</b><small>${e(amount(g))}${v.store?' · '+e(v.store):''}</small></span>`,'itemname',g.id)}
 ${btn('edit-g',v.price==null?'+ Precio':(v.est?'≈ ':'')+eur(v.price),'pricetag',g.id)}
 ${ib('row-menu','more','Opciones de '+g.name,g.id)}</div>`
}
export function shoppingPeriod(s){
 let c=s.market.config
 return btn('generate',I('calendar',17)+' '+(c?(c.only?'Comidas':'Menú')+' · '+date(c.start)+' – '+date(addDays(c.start,c.days-1)):'Lista manual')+I('down',16),'dateline range')
}
function shopping(){
 let a=list(s), c=a.filter(g=>g.checked),m=s.market, shops=[...new Set(a.map(g=>quote(s,g).store).filter(Boolean))]
 let visible=a.filter(g=>(filter===0||!!g.checked===(filter===2))&&match(g.name,group(g),quote(s,g).store,cats[cat(g)])&&(!store||(quote(s,g).store||'-')===store))
 return h('Compra',addBtn('new-g','Añadir')+ib('actions','more','Opciones de compra','','outline'))+summary()+'<div class="loadcart">'+shoppingPeriod(s)+btn('load-cart',I('upload',16)+' Cargar compra','text-link')+'</div>'+(m.config&&addDays(m.config.start,m.config.days)<=today()?'<div class="tip">La lista es de una semana anterior. '+btn('renew','Preparar esta semana','text-link')+'</div>':'')+
 `<div class="barline">${tabs(['Todos <em>'+a.length+'</em>','Pendientes <em>'+(a.length-c.length)+'</em>','Carrito <em>'+c.length+'</em>'])}
 <div class="tools">${search('Buscar producto')}<label class="storepick">${I('store',18)}<select id="shopfilter" aria-label="Filtrar por tienda">${opt('','Tiendas',store)}${shops.map(v=>opt(v,v,store)).join('')}${opt('-','Sin tienda',store)}</select></label></div></div>
 ${c.length?`<div class="checkout"><span>${c.length} en el carrito · ≈ ${eur(sum(c.map(g=>quote(s,g))))}</span>${btn('review',I('check',18)+' Finalizar compra','btn btn-primary')}</div>`:''}
 ${a.length?sections(visible,item,'No hay productos con ese filtro'):empty('Tu lista está vacía','Añade productos o calcula lo que falta para el menú.',btn('generate','Crear desde el menú','btn btn-primary'))}
 <details class="note-toggle"><summary>Cómo se calcula</summary><div>${m.config?'Menú del '+date(m.config.start)+' al '+date(addDays(m.config.start,m.config.days-1))+'. Se descuenta lo que ya tienes. ':''}≈ indica un precio estimado por cantidad, sin redondear a envases. ${btn('generate','Configurar lista','text-link')}</div></details>`
}
function pantry(){
 const soon=addDays(today(),3)
 const has=x=>x.quantity>0||!!x.stockStatus
 const due=x=>x.expiry&&x.expiry<=soon&&has(x)
 const a=s.pantry.filter(x=>match(x.name,group(x),x.store,cats[cat(x)])&&(!filter||(filter===1?has(x):filter===2?!has(x):due(x))))
 const prepared=s.prepared.filter(t=>t.servings>0)
 const boxes=prepared.length?`<details class="lunchbox"><summary>${I('fridge',18)} Táperes preparados <span class="count">${prepared.length}</span><span class="spacer"></span>${I('down',18)}</summary>${prepared.map(t=>`<div class="line"><div class="flexname"><b>${e(s.recipes.find(r=>r.id===t.recipeId)?.name)}</b><small>${t.servings} ${t.servings===1?'ración':'raciones'} · ${e(t.location)} · ${date(t.date)}</small></div>${btn('consume-prepared','Comer 1','btn',t.id)}</div>`).join('')}</details>`:''
 return h('Despensa',addBtn('new-p','Añadir'))+`<div class="barline">${search('Buscar en la despensa')}${tabs(['Todo','En casa','Agotado','Caducidad'])}</div>`+(!q&&!filter?boxes:'')+
 sections(a,x=>{
 const left=x.quantity?e(amount(x)):x.stockStatus==='available'?'En casa':x.stockStatus==='low'?'Queda poco':'Agotado'
 const expiry=x.expiry&&has(x)?` · <span class="${due(x)?'red':''}">${usable(x)?'Caduca':'Caducado'} ${date(x.expiry)}</span>`:''
 return `<div class="line stock-row">${btn('edit-p',`<span class="emoji" aria-hidden="true">${emoji(x)}</span><span class="flexname"><b>${e(x.name)}</b><small class="${has(x)?'':'red'}">${left}${expiry}${x.store&&!expiry?' · '+e(x.store):''}</small></span>`,'itemname',x.id,'aria-label="Editar '+e(x.name)+' · '+left+'"')}${x.quantity?ib('consume','minus','Descontar '+x.name,x.id):''}${ib('repeat','cart','Reponer '+x.name,x.id)}</div>`
 },'Sin productos para mostrar')+
 `<details class="note-toggle"><summary>Cómo usar la despensa</summary><p>Toca un producto para editarlo. Usa − para descontar o el carrito para reponer. Caducidad muestra los caducados y los que vencen en los próximos 3 días.</p>${go('recipes','Ver recetas')}</details>`
}
function compare(){
 let m=s.market,ids=[...new Set(m.prices.map(key))].reverse()
 let groups=ids.map(k=>[k,offers(s,k)]).filter(([k,a])=>match(group(a[0]),...a.flatMap(x=>[x.name,x.store]))&&(!filter||new Set(a.map(x=>norm(x.store))).size>1))
 return h('Comparar precios',addBtn('new-price','Anotar precio'))+`<div class="barline">${tabs(['Todos','Varias tiendas'])}${search('Producto o tienda…')}</div>`+
 (groups.map(([k,a])=>`<section class="block"><div class="ghead"><span class="emoji">${emoji(a[0])}</span>${e(group(a[0]))} <span class="spacer"></span>${btn('history','Historial','text-link',k)}</div>
 ${a.map((x,j)=>`<div class="line">${btn('edit-price',`<span class="flexname"><b>${e(x.store)}</b><small>${e(x.name)} · ${amount(x)} · ${eur(x.price)} · ${date(x.date)}</small></span>`,'itemname',x.id)}
 <div class="pricebox ${!j?'green':''}">${eur(rate(x))}/${basis(x)}<small>${!j?(a.length>1?'Mejor precio':'Única opción'):'+'+eur(rate(x)-rate(a[0]))+'/'+basis(x)}</small></div>${ib('from-price','cart','Comprar en '+x.store,x.id)}${ib('edit-price','edit','Editar precio',x.id)}</div>`).join('')}</section>`).join('')||empty('Compara dos formatos','Registra el importe total, la tienda y la cantidad. Usa el mismo grupo para dos marcas. Por ejemplo, «Arroz» para paquetes de 500 g y de 1 kg.',btn('new-price','Anotar precio','btn btn-primary')))+
 '<div class="tip">'+I('info')+' Último precio que has registrado por producto y tienda. Se comparan pesos, volúmenes o unidades por separado. En conservas, usa el peso escurrido.</div>'
}
function planner(){
 const start=weekStart(day),slots=s.plan.filter(x=>x.date===day)
 let total=[0,0,0],ok=true,active=0
 const rows=kinds.map((kind,i)=>{
 const id=day+':'+kind,p=slots.find(x=>x.id===id),r=s.recipes.find(x=>x.id===p?.recipeId),mac=r&&macros(r)
 if(r&&!p.skip){active++;if(mac)total=total.map((v,j)=>v+mac[j]*p.servings);else ok=false}
 const note=r&&!p.skip?[
 mac&&'<span>'+I('fire',14)+' '+Math.round(mac[0]*p.servings)+' kcal</span>',
 mac&&'<span>'+Math.round(mac[1]*p.servings)+' g proteína</span>',
 r.time&&'<span>'+I('clock',14)+' '+e(r.time)+' min</span>',
 p.servings!==1&&'<span>'+p.servings+' raciones</span>'
 ].filter(Boolean).join(''):''
 const symbol=['sunrise','cup','sun','leaf','moon'][i]
 const options=ib('change-slot',r?'edit':'plus','Cambiar '+labels[i],id)
 const eat=r&&!p.eaten&&!p.skip?ib('eat','check','Registrar '+labels[i],id,'meal-done'):''
 const toggle=r&&i===1&&!p.eaten?btn('toggle-slot',p.skip?'Incluir':'Omitir','meal-toggle',id):''
 return `<div class="meal ${p?.skip?'optional':p?.eaten?'taken':!r?'unplanned':''}">
 <div class="mealtext"><div class="meal-label">${I(symbol,17)} ${labels[i]}${p?.skip?' · opcional':p?.eaten?' · registrada':''}${toggle}</div>
 ${r?btn('view-recipe',e(r.name),'recipe-title',r.id):btn('change-slot','Elegir plato','recipe-title',id)}
 ${note?`<div class="meal-facts">${note}</div>`:''}</div>
 <div class="tools">${p?.eaten?'<span class="meal-saved">'+I('check',22)+'</span>':eat}${options}</div></div>`
 }).join('')
 return h('Menú semanal',btn('generate',I('cart',18)+' Crear lista','btn btn-primary','','aria-label="Crear lista"')+ib('guide','info','Guía nutricional','','outline'))+
 `<section class="week-card"><div class="weekline">${ib('prev','left','Semana anterior')}<b>${date(start)} – ${date(addDays(start,6))}</b>${ib('next','right','Semana siguiente')}<div class="spacer"></div>${btn('today','Hoy','btn')}</div><div class="days">${Array.from({length:7},(_,i)=>{let d=addDays(start,i);return btn('day',shortDate(d).slice(0,3)+'<b>'+Number(d.slice(8))+'</b>',day===d?'active':'',d,'aria-pressed="'+(day===d)+'"'+(d===today()?' aria-current="date"':''))}).join('')}</div>
 ${active?`<div class="nutri" aria-label="Estimación del menú del día">${ok?['kcal','g proteína','g fibra'].map((l,i)=>'<div><b>'+Math.round(total[i])+'</b><span>'+I(['fire','dumbbell','leaf'][i],14)+' '+l+'</span></div>').join(''):'Faltan datos para calcular los nutrientes.'}</div>`:btn('fill','Completar semana con el plan base','btn btn-primary')}</section>
 <div class="meal-list">${rows}</div><div class="tools meal-foot">${btn('fill','Rellenar huecos','btn')}${btn('guide','Cocina por tandas','btn')}</div>`
}
export function kitchen(a,t,fn,reset){
 s=a;api=fn
 if(tab!==t||reset){tab=t;filter=0;q='';store='';fold.clear()}
 return ({shop:shopping,pantry,prices:compare,planner})[t]?.()
}
export function restoreQuery(el){
 if(el.id==='query'){q=el.value;let pos=el.selectionStart;api.render();let f=document.getElementById('query');f.focus({preventScroll:true});f.setSelectionRange(pos,pos)}
 if(el.id==='shopfilter'){store=el.value;api.render()}
}
export const marketUndo=()=>{if(!undo)return;for(const k of Object.keys(s))if(!(k in undo))delete s[k];Object.assign(s,undo);undo=null;return api.commit('Cambio deshecho')}
function save(msg,canUndo=false){
 api.closeModal();return api.commit(msg,canUndo)
}
function remember(){undo=structuredClone(s)}
function get(id){return id?list(s).find(x=>x.id===id):null}
const rowBtn=(a,t,i,id='')=>btn(a,I(i)+e(t),'rowbtn',id)
const del=(a,id)=>btn(a,I('trash',17)+' Eliminar','btn btn-danger-outline',id)

function product(mode,x={},origin=''){
 let price=mode==='price',pantry=mode==='p',auto=x.auto,existing=x.id,force=auto?'readonly':''
 let a=[...catalog,...s.pantry,...s.market.prices,...s.groceries]
 let title=price?'Anotar precio':pantry?'Guardar en despensa':'Añadir a la compra'
 let t=existing?'Guardar cambios':title
 let opts=price?'required':''
 show(existing?'Editar producto':title,form(mode,
 field('Producto',text('name',x.name,'Ej. Yogur natural', 'list="products" required autocomplete="off"')+dl('products',a.map(v=>v.name)))+
 `<div class="form-pair">${field('Cantidad total',num('quantity',x.quantity??1))}${field('Unidad','<select name="unit">'+optUnits(x.unit||'ud')+'</select>')}</div>
 <div class="form-pair">${field('Tienda',text('store',x.store,'Ej. Mercadona','list="stores" '+opts)+dl('stores',[...stores(),'Mercadona','Lidl','Aldi','Carrefour','Bonpreu']))}
 ${field('Precio total (€)',num('price',x.price??'',0,opts+' step="0.01" placeholder="0,00"'))}</div>
 <div class="unitprice" id="preview"></div>
 <details class="market-group" ${price?'open':''}><summary>Comparar marcas</summary>
 ${field('Grupo para comparar y cocinar',text('group',x.group||x.name,'Ej. Yogur natural','list="groups" '+force)+dl('groups',a.map(group)))}
 <small>Usa el mismo grupo para distintas marcas del mismo producto.</small></details>
 <div class="form-pair">${field('Categoría','<select name="category">'+cats.map((v,i)=>opt(i,v,cat(x))).join('')+'</select>')}
 ${price?field('Fecha',`<input type="date" name="date" required max="${today()}" value="${x.date||today()}">`):field('Caducidad opcional',`<input type="date" name="expiry" value="${x.expiry||''}">`)}</div>`+
 (origin?text('source',origin,'','type="hidden"'):''),
 t,x.id,existing?del('del-'+mode,x.id):''),auto?'Ajusta el formato de compra. El grupo se mantiene vinculado al menú.':'')
 let f=document.querySelector('#market-form'),v=f.elements
 function refresh(){
 let pt=Number(v.price.value),qt=Number(v.quantity.value),u=v.unit.value
 let k=key({name:v.name.value,group:v.group.value,unit:u}),best=offers(s,k)[0]
 document.querySelector('#preview').textContent=(v.price.value&&qt>0?eur(rate({price:pt,quantity:qt,unit:u}))+'/'+basis({unit:u}):price?'Introduce el importe del envase.':'Puedes dejar el precio vacío.')+(best?' · Mejor registro en '+best.store+' a '+eur(rate(best))+'/'+basis(best):'')
 }
 let manual=false
 f.addEventListener('input',ev=>{
 if(ev.target===v.group)manual=true
 if(ev.target===v.name&&!existing&&!auto&&!manual){
 let i=[...s.market.prices,...s.pantry,...catalog].find(x=>norm(x.name)===norm(v.name.value))
 if(i){v.group.value=group(i);v.category.value=cat(i);if(v.quantity.value==1)v.unit.value=i.unit}
 else v.group.value=''
 }
 if(ev.target===v.group&&info(v.group.value)){let i=info(v.group.value);v.category.value=i.category;if(v.quantity.value==1)v.unit.value=i.unit}
 refresh()
 });refresh()
}
function configure(){

 let m=s.market,c=tab==='planner'?{start:weekStart(day),days:7}:m.config||{start:currentWeek(),days:7}
 show('Compra desde el menú',form('generate','<div class="presets">'+btn('weekday','L–V · Solo comidas','btn')+btn('allweek','Semana completa','btn')+'</div>'+field('Primer día',`<input type="date" name="start" value="${c.start}" required>`)+
 field('Días consecutivos',num('days',c.days,1,'required max="14"'))+
 field('Incluir','<select name="only">'+opt('all','Todas las tomas activas',c.only?'':'all')+opt('lunch','Solo comidas del mediodía',c.only?'lunch':'')+'</select>')+
 '<div class="tip" id="need"></div><small>Recalcular restaura los productos del menú quitados y sustituye los ajustes de sus cantidades. Conserva los productos manuales y tus precios registrados.</small>',
 'Actualizar lista','',btn('manual','Usar solo mi lista manual','btn')),'Restamos la despensa y los táperes de esas fechas.')
 let f=document.querySelector('#market-form')
 function calc(){if(f.start.value&&+f.days.value>0&&+f.days.value<=14)document.querySelector('#need').textContent=need(s,{start:f.start.value,days:+f.days.value,only:f.only.value==='lunch'}).length+' productos que faltan para el menú.'}
 f.oninput=calc;calc()
}
function resetList(config){
 let m=s.market
 if(list(s).some(x=>x.auto&&x.checked)&&!confirm('Se desmarcarán los productos del menú que tienes en el carrito. ¿Continuar?'))return
 remember();m.config=config;m.overrides={};m.exclude=[];filter=0;q='';store='';api.go('shop');return save('Lista actualizada',true)
}
const histLine=(x,price=false)=>`<div class="history-row"><div class="flexname"><b>${e(x.name)}</b><small>${e(x.store||'Sin tienda')} · ${amount(x)}${price?' · '+date(x.date):''}</small></div><b>${x.price==null?'Sin precio':(x.est?'≈ ':'')+eur(x.price)}</b>${price?ib('edit-price','edit','Editar',x.id):''}</div>`
export async function kitchenAction(a,el){
 let id=el.dataset.id,m=s.market,x=get(id),p=s.pantry.find(z=>z.id===id),v=m.prices.find(z=>z.id===id),slot=s.plan.find(z=>z.id===id)
 switch(a){
 case 'load-cart':return openFile()
 case 'home-check':return homeCheck()
 case 'undo':return marketUndo()
 case 'filter':filter=+id;fold.clear();break
 case 'fold':fold.has(+id)?fold.delete(+id):fold.add(+id);break
 case 'clear':q=store='';filter=0;fold.clear();break
 case 'actions':return show('Mi compra',rowBtn('home-check','Repasar básicos','check')+go('prices','Comparar precios')+rowBtn('generate','Configurar lista desde el menú','calendar')+rowBtn('budget','Presupuesto semanal','wallet')+rowBtn('bills','Historial de compras','clock')+rowBtn('copy','Copiar lista pendiente','copy')+rowBtn('clean','Vaciar la lista','trash'))
 case 'clean':if(confirm('¿Vaciar la lista y desconectarla del menú? Se conserva la despensa.')){remember();s.groceries=[];m.config=null;m.exclude=list(s).filter(x=>x.auto).map(x=>x.id);m.overrides={};return save('Lista vaciada',true)}return
 case 'copy':{let t=list(s).filter(x=>!x.checked).map(x=>x.name+' · '+amount(x)).join('\n')
 if(!t)return api.toast('Sin productos pendientes')
 try{await navigator.clipboard.writeText(t);api.closeModal();api.toast('Lista copiada')}catch{show('Copiar lista','<textarea rows="10" readonly>'+e(t)+'</textarea>')}return}
 case 'renew':{
 if(!confirm('¿Completar esta semana y recalcular la lista? Se guardarán tus productos manuales.'))return
 fillWeek(s,currentWeek());return resetList({...m.config,start:currentWeek()})
 }
 case 'generate':return configure()
 case 'allweek':case 'weekday':{
 let f=document.querySelector('#market-form')
 f.start.value=weekStart(f.start.value||today());f.days.value=a==='weekday'?5:7;f.only.value=a==='weekday'?'lunch':'all';f.oninput();return
 }
 case 'manual':return resetList(null)
 case 'budget':{let paid=spend(s,currentWeek()),upcoming=list(s).map(x=>quote(s,x))
 return show('Presupuesto semanal',form('budget',field('Límite orientativo (€)',num('budget',m.budget,.01))+`<div class="history-row">Compras de esta semana <b>≈ ${eur(sum(paid))}</b></div><div class="history-row">Lista actual <b>≈ ${eur(sum(upcoming))}</b></div><small>El total incluye importes introducidos y estimaciones del menú o del último precio por formato. Los productos sin precio ni referencia quedan fuera. El gasto semanal se reinicia los lunes.</small>`,'Guardar presupuesto','',btn('bills','Ver compras','btn')))}
 case 'bills':return show('Historial de compras',[...m.bills].reverse().map(b=>`<details><summary>${e(b.date)}${b.store?' · '+e(b.store):''} · ${b.items.length} productos · ${b.items.some(x=>x.est)?'≈ ':''}${eur(sum(b.items))}</summary>${b.items.map(x=>histLine(x)).join('')}</details>`).join('')||'<p>Aquí verás cada compra que finalices.</p>')
 case 'check':update(s,x,{checked:!x.checked});return api.commit('')
 case 'review':{
 let rows=list(s).filter(x=>x.checked).map(x=>({...x,...quote(s,x)}))
 return show('Finalizar compra',rows.map(x=>histLine(x)).join('')+`<h3>Total · ${rows.some(x=>x.est)?'≈ ':''}${eur(sum(rows))}</h3><p>Comprueba las cantidades antes de guardarlas. Los importes estimados no se registran como precios de tienda.</p>`+btn('finish',I('fridge')+' Pasar a la despensa','btn btn-primary btn-wide'),'Solo se moverán los productos marcados.')}
 case 'finish':remember();checkout(s);filter=0;q=store='';return save('Compra guardada en la despensa',true)
 case 'row-menu':return show(x.name,rowBtn('edit-g','Editar producto y precio','edit',id)+rowBtn('price-for','Anotar precio en otra tienda','tag',id)+rowBtn('history','Consultar precios','bar',key(x))+rowBtn('del-g','Quitar de la lista','trash',id))
 case 'new-g':return product('g')
 case 'edit-g':return product('g',x)
 case 'new-p':return product('p')
 case 'edit-p':return product('p',p)
 case 'new-price':return product('price')
 case 'price-for':return product('price',{...x,id:null,group:group(x),price:null,store:''})
 case 'edit-price':if(v.source)return show('Precio de una compra',field('Grupo para comparar',form('regroup',text('group',group(v),'Ej. Arroz','required list="choices"')+dl('choices',[...catalog,...m.prices].map(group)),'Guardar grupo',id))+go('expenses','Editar el gasto original'));return product('price',v)
 case 'history':return show('Historial de precios',prices(s,id).map(z=>histLine(z,true)).join('')||'<p>Sin precios anotados para este producto.</p>')
 case 'from-price':case 'repeat':{
 let z=v||p,found=list(s).find(t=>key(t)===key(z))
 return product('g',{...z,expiry:'',id:found?.id,auto:found?.auto,quantity:z.quantity||1,group:group(z)})}
 case 'del-g':remember();remove(s,x);return save('Producto quitado',true)
 case 'del-p':remember();s.pantry=s.pantry.filter(z=>z.id!==id);return save('Producto eliminado',true)
 case 'del-price':if(v.source)return api.go('expenses');remember();m.prices=m.prices.filter(z=>z.id!==id);return save('Precio eliminado',true)
 case 'consume':return show('Descontar de la despensa',form('consume',field('Cantidad usada ('+p.unit+')',num('used',p.quantity,0.001,'required max="'+p.quantity+'"'))+'<label><input type="checkbox" name="restock"> Añadir a la compra si se agota</label>','Descontar',id),p.name+' · '+amount(p))
 case 'day':day=id;break
 case 'prev':day=addDays(day,-7);break
 case 'next':day=addDays(day,7);break
 case 'today':day=today();break
 case 'fill':fillWeek(s,weekStart(day));api.markDone('plan');return save('Plan completado')
 case 'toggle-slot':slot.skip=!slot.skip;return save('Menú actualizado')
 case 'change-slot':return show('Ajustar toma',form('slot',field('Plato','<select name="recipe">'+opt('','Sin planificar',slot?.recipeId)+s.recipes.map(r=>opt(r.id,r.name,slot?.recipeId)).join('')+'</select>')+field('Raciones',num('servings',slot?.servings||1,1,'max="30" required'))+(slot?.eaten?'<small>Al editar, la toma vuelve a estar pendiente. El consumo previo se conserva en la despensa.</small>':''),'Guardar',id))
 case 'eat':{
 let r=s.recipes.find(t=>t.id===slot.recipeId),prepared=s.prepared.filter(t=>t.recipeId===r.id).reduce((n,t)=>n+t.servings,0),n=Math.max(0,slot.servings-prepared)
 let valid=!n||enoughForRecipe(r,stock(s),n).ok
 return show('Registrar toma',(valid?btn('deduct','Registrar y descontar','btn btn-primary btn-wide',id):'<p>Faltan productos en la despensa para descontar la receta completa.</p>')+btn('log','Registrar sin descontar','btn btn-wide',id),'Se quitará esta toma de la compra. Si descuentas, usaremos primero los táperes y después los ingredientes.')}
 case 'log':case 'deduct':{
 if(slot.eaten)return
 remember()
 if(a==='deduct'){
 let n=slot.servings
 for(let t of s.prepared.filter(t=>t.recipeId===slot.recipeId)){let sub=Math.min(t.servings,n);t.servings-=sub;n-=sub}
 s.prepared=s.prepared.filter(t=>t.servings>0)
 if(n&&!cook(s,s.recipes.find(r=>r.id===slot.recipeId),n,'nevera',today(),true)){Object.assign(s,undo);throw Error('Faltan productos')}
 }
 slot.eaten=true;return save('Toma registrada',true)}
 case 'guide':return show('Tu semana de alimentación',`<div class="guide"><h3>Cuatro comidas y una opción</h3><p>Si entre las 6 y las 16 te entra hambre, activa la media mañana o adelanta la merienda. El plan base se calcula sin el tentempié. Si la fibra te da molestias, sube las legumbres poco a poco y alterna cereales integrales y blancos.</p>
 <h3>Domingo y miércoles</h3><p>El domingo prepara pollo para el lunes y lentejas para el martes. Deja los pimientos cortados para las fajitas. El miércoles adelanta la pasta del jueves y el arroz con garbanzos del viernes. Añade las conservas al servir.</p>
 <p>Enfría el arroz en porciones pequeñas en una hora como máximo. En nevera, consúmelo en 24 horas. Congela enseguida el del martes y el viernes, descongela en nevera y recalienta una sola vez, bien caliente por dentro.</p>
 <h3>Para entrenar</h3><p>El menú ofrece una referencia orientativa para entrenar fuerza. Ajusta las raciones según tus necesidades. Valora tu peso medio y energía tras dos o tres semanas. Si no subes de peso, prueba con un poco más de arroz o pan y aceite.</p>
 <h3>Variedad semanal</h3><p>Legumbres y semillas aportan magnesio y zinc. Los lácteos y las sardinas con espina aportan calcio. Alterna pescado azul y blanco, usa poca sal yodada y elige fruta de temporada. La vitamina D puede quedar corta. El menú no diagnostica ni descarta carencias.</p>
 <p>Pesos en seco para arroz y pasta, en crudo para carnes y pescados y escurridos para legumbres y conservas. El ajo se cuenta por dientes. Los cálculos usan valores medios por ración y varían por marca. Los precios iniciales son supuestos del plan, no ofertas de tiendas.</p>
 <a href="https://www.aesan.gob.es/actualidad/actualidad-noticias/recomendaciones_dieteticas" target="_blank">AESAN</a> · <a href="https://pubmed.ncbi.nlm.nih.gov/28642676/" target="_blank">ISSN</a> · <a href="https://ods.od.nih.gov/factsheets/VitaminD-DatosEnEspanol/" target="_blank">NIH</a> · <a href="https://www.food.gov.uk/print/pdf/node/4286" target="_blank">Conservación</a></div>`)
 default:return false
 }
 api.render()
}
export async function handleMarket(f){
 let data=new FormData(f),str=n=>String(data.get(n)||'').trim(),n=k=>Number(str(k)),mode=f.dataset.mode,id=f.dataset.id,m=s.market
 if(mode==='import'){
 const t=uploads.get(f)
 if(!t)throw Error('Selecciona el archivo de nuevo.')
 const choices=t.items.map((x,i)=>({confirm:data.has('confirm'+i),skip:!data.has('take'+i),onlyCost:data.has('cost'+i),amount:str('amt'+i)?n('amt'+i):null}))
 const next=applyCart(s,t,choices,data.getAll('basic').map(Number))
 remember()
 Object.assign(s,next)
 filter=0;q=store='';fold.clear()
 api.go('shop')
 return save('Compra guardada · '+eur(next.market.bills.at(-1).items.reduce((a,x)=>a+x.price,0)),true)
 }
 if(mode==='stockcheck'){
 const chosen=list(s).filter(x=>x.auto&&data.getAll('enough').includes(x.id))
 if(!chosen.length){api.closeModal();return}
 remember()
 for(const x of chosen)covered(s,x)
 filter=0;q=store=''
 return save('Lista actualizada · '+chosen.length+' cubiertos',true)
 }
 if(mode==='generate'){
 if(!s.plan.some(p=>p.date>=str('start')&&p.date<addDays(str('start'),n('days')))){
 if(!confirm('Ese intervalo está vacío. ¿Rellenarlo con tu menú base?'))return
 for(let d=0;d<n('days');d++)fillWeek(s,weekStart(addDays(str('start'),d)))
 }
 if(!Number.isInteger(n('days')))throw Error('Selecciona días enteros')
 return resetList({start:str('start'),days:n('days'),only:str('only')==='lunch'})
 }
 if(mode==='regroup'){
 const v=m.prices.find(x=>x.id===id)
 if(!v||!str('group'))throw Error('Indica el grupo')
 v.group=str('group')
 return save('Grupo actualizado')
 }
 if(mode==='budget'){m.budget=n('budget');return save('Presupuesto guardado')}
 if(mode==='consume'){
 let p=s.pantry.find(t=>t.id===id),before=p.quantity
 remember();p.quantity=round(p.quantity-n('used'))
 if(str('restock')&&!p.quantity&&!list(s).some(x=>key(x)===key(p)))s.groceries.push({...p,id:uid(),quantity:before,expiry:''})
 return save('Despensa actualizada',true)
 }
 if(mode==='slot'){
 if(!Number.isInteger(n('servings')))throw Error('Introduce un número entero de raciones.')
 let [date,kind]=id.split(':');remember()
 s.plan=s.plan.filter(p=>p.id!==id)
 if(str('recipe'))s.plan.push({id,date,kind,servings:n('servings'),recipeId:str('recipe')})
 api.markDone('plan');return save('Toma actualizada',true)
 }
 let x={name:str('name'),quantity:n('quantity'),unit:str('unit'),store:str('store'),price:str('price')?n('price'):null,group:str('group')||str('name'),category:n('category'),expiry:str('expiry')}
 if(!x.name||!Number.isFinite(x.quantity)||x.quantity<=0||x.quantity>1e8||x.price>1e7)throw Error('Revisa el nombre, la cantidad y el precio.')
 if(x.price!=null&&(!Number.isFinite(x.price)||Math.abs(x.price*100-Math.round(x.price*100))>.00001))throw Error('Usa un máximo de dos decimales en el precio.')
 
 if(mode==='price'&&(!x.store||x.price==null))throw Error('Indica la tienda y el importe.')
 if(mode==='p'&&x.price!=null&&!x.store)throw Error('Indica la tienda para registrar el precio.')
 let old=get(id)
 if(!id&&mode==='g')old=list(s).find(t=>t.auto&&key(t)===key(x))
 if(old?.auto&&key(old)!==key(x))throw Error('Usa una unidad compatible con el menú.')
 remember()
 if(mode==='price'){
 let v={...x,id:id||uid(),date:str('date')}
 if(id)Object.assign(m.prices.find(z=>z.id===id),v)
 else m.prices.push(v)
 }else if(mode==='g'){
 if(old){if(!id&&old.auto&&!confirm('Este grupo ya está en la lista del menú. ¿Usar este formato para la compra?'))return;update(s,old,x)}
 else s.groceries.unshift({...x,id:uid()})
 }else{
 record(s,x);delete x.price;if(id)delete s.pantry.find(z=>z.id===id).stockStatus
 if(id)Object.assign(s.pantry.find(z=>z.id===id),x)
 else put(s,x)
 }
 filter=0;q=store='';fold.clear()
 return save(mode==='g'?'Lista actualizada':mode==='p'?'Despensa actualizada':'Precio registrado',true)
}


// El archivo se lee solo en el dispositivo y se descarta al cerrar el formulario.
const uploads=new WeakMap()
function openFile(){
 const chooser=document.createElement('input')
 chooser.type='file'
 chooser.accept='.json,application/json,text/plain'
 chooser.onchange=async()=>{
  const file=chooser.files?.[0];chooser.remove()
  if(!file)return
  try{
   if(file.size>250000)throw Error('Elige el archivo pequeño de compra, no una copia de seguridad.')
   const t=readCart(JSON.parse(await file.text()))
   if(imported(s,t))return show('Ya tienes esta compra','<p>La lista y los gastos siguen igual. No se ha duplicado el ticket.</p>'+go('expenses','Ver gastos'))
   const possible=t.items.some(x=>matches(s,t,x))
   const rows=t.items.map((x,i)=>{
    const repeat=matches(s,t,x)
    let extra=''
    if(x.confirmName)extra='<label class="cartcost"><input type="checkbox" name="confirm'+i+'"> Confirmo que son '+(x.suggestion||x.quantity)+' '+e(x.confirmName)+'</label>'
    if(x.ask){
      const what=x.ask==='ud'?'Piezas para la despensa':'Total en '+x.ask+' (opcional)'
      extra=field(what,num('amt'+i,'',x.ask==='ud'?1:.001,'placeholder="'+(x.suggestion?'Posible '+fmt(x.suggestion):'Sin confirmar')+'"'))
    }
    const have=s.pantry.filter(p=>norm(group(p))===norm(x.group)&&usable(p)&&p.quantity>0)
    return '<div class="cartcell"><label class="cartpick"><input type="checkbox" name="take'+i+'" '+(repeat?'':'checked')+'><span><b>'+e(x.name)+'</b><small>'+e(amount(x))+(x.pieces?' · '+x.pieces+' piezas':'')+'</small></span><b>'+eur(x.price)+'</b></label>'+
     (repeat?'<small class="red">Posible duplicado · excluido por defecto</small>':'')+
     (x.note?'<small>'+e(x.note)+'</small>':'')+extra+
     (have.length?'<label class="cartcost"><input type="checkbox" name="cost'+i+'"> Ya lo sumé a la despensa · solo gasto</label>':'')+'</div>'
   }).join('')
   const basics=t.basics.length?'<details><summary>Ya tengo en casa · '+t.basics.length+'</summary><p class="minor">Estos básicos quedan cubiertos para esta lista. No se añade gasto ni se inventan pesos. Desmarca los que te falten.</p>'+t.basics.map((b,i)=>'<label class="cartpick basic"><input type="checkbox" name="basic" value="'+i+'" checked>'+e(b.name)+'</label>').join('')+'</details>':''
   show('Revisar compra',form('import','<div class="cartintro"><b>'+e(t.store)+' · '+date(t.date)+'</b> · '+t.items.length+' artículos · '+eur(t.total)+'</div><p class="minor">Se sumarán a tu despensa y gastos. Desmarca lo que ya registraste. Puedes dejar los formatos dudosos por envase.'+(possible?' Hay posibles duplicados.':'')+'</p>'+basics+rows,'Guardar compra'), 'Solo en este dispositivo')
   const f=document.getElementById('market-form')
   uploads.set(f,t)
   const confirm=f.querySelector('button')
   confirm.classList.add('importconfirm')
   f.oninput=()=>{
     const picked=t.items.filter((x,i)=>f.elements.namedItem('take'+i).checked)
     confirm.disabled=!picked.length
     confirm.textContent='Guardar '+picked.length+' · '+eur(sum(picked))
   }
   f.oninput()
  }catch(err){api.toast(err instanceof SyntaxError?'No se reconoce el archivo de compra.':err.message,true)}
 }
 chooser.hidden=true;document.body.append(chooser);chooser.oncancel=()=>chooser.remove();chooser.click()
}
function homeCheck(){
 const missing=list(s).filter(x=>x.auto&&!x.checked)
 if(!missing.length)return show('Repasar básicos','<p>No hay más ingredientes automáticos pendientes. Puedes calcular la lista con el menú semanal.</p>'+btn('generate','Elegir menú','btn'))
 const groups=cats.map((c,i)=>{
  const items=missing.filter(x=>cat(x)===i)
  if(!items.length)return ''
  return '<section><h3>'+e(c)+'</h3>'+items.map(x=>'<label class="cartpick basic"><input type="checkbox" name="enough" value="'+e(x.id)+'"><span>'+e(group(x))+'</span><small>'+e(amount(x))+'</small></label>').join('')+'</section>'
 }).join('')
 show('Repasar básicos',form('stockcheck','<p class="minor">Marca solo lo que ya te alcanza en casa. Lo demás seguirá pendiente. Guardaremos tu respuesta para esta lista, sin inventar cantidades ni gastos. Al recalcular el menú podrás revisarlo de nuevo.</p>'+groups,'Actualizar lista'))
 document.querySelector('#market-form button').classList.add('importconfirm')
}
