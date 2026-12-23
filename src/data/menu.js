// Costes de referencia del plan, normalizados por kilo, litro o unidad.
// Composición aproximada por 100 g/ml o por pieza, en crudo salvo indicación.
import {addDays,localDate,currentWeek} from '../lib/dates.js'
import {addEverydayRecipes} from './habitual.js'
import {normalizeName as norm,unitGroup,toBase,joinKey} from '../lib/helpers.js'
export const cats=['Frutas y verduras','Carne y pescado','Lácteos y huevos','Pan y cereales','Legumbres','Despensa y otros']
const db=[
['🍌','Plátano',0,'ud',.26,105,1.3,3],
['🫐','Frutos rojos',0,'g',6.2,50,.8,4],
['🍎','Manzana',0,'ud',.32,85,.5,4],
['🥝','Kiwi',0,'ud',.32,52,.9,2.4],
['🍊','Naranja',0,'ud',.34,75,1.4,3.8],
['🥦','Brócoli',0,'g',2.3,34,2.8,2.6],
['🍅','Tomate',0,'g',2.2,20,.9,1.2],
['🌶️','Pimiento',0,'g',2.5,29,1,1.9],
['🧅','Cebolla',0,'g',1.3,40,1.1,1.7],
['🥬','Espinacas',0,'g',2.1,25,2.9,2.5],
['🥔','Patata',0,'g',1.4,77,2,1.8],
['🥗','Ensalada',0,'g',3.5,22,1.3,1.5],
['🥕','Verduras variadas',0,'g',2.1,35,2,2.4],
['🌱','Espárragos',0,'g',6.8,22,2.2,2],
['🧄','Ajo',0,'ud',.06,5,.2,.1],
['🍗','Pechuga de pollo',1,'g',7.6,110,23,0],
['🦃','Pechuga de pavo',1,'g',8.2,108,24,0],
['🐟','Merluza',1,'g',8.2,82,17.8,0],
['🍣','Salmón',1,'g',15.6,208,20,0],
['🐟','Sardinas en conserva',1,'g',12.2,202,24,0],
['🐟','Caballa en conserva',1,'g',11.2,193,22,0],
['🦐','Langostinos pelados',1,'g',11.5,100,21,0],
['🐟','Atún al natural',1,'g',12,116,25,0],
['🥛','Kéfir natural',2,'ml',1.8,62,3.5,0],
['🥣','Yogur alto en proteína',2,'g',3,65,10,0],
['🧀','Queso fresco',2,'g',6,105,12,0],
['🥚','Huevos',2,'ud',.28,78,6.8,0],
['🥛','Leche',2,'ml',1.2,48,3.4,0],
['🍞','Pan integral',3,'g',2.7,250,9,6.5],
['🍚','Arroz',3,'g',1.8,360,7.5,1],
['🍝','Pasta integral',3,'g',1.8,355,12,7],
['🫓','Tortillas de trigo',3,'g',4.7,295,8,3],
['🫘','Lentejas cocidas',4,'g',2.4,116,9,7.9],
['🫘','Garbanzos cocidos',4,'g',2.4,155,8,7.6],
['🫘','Alubias cocidas',4,'g',2.4,110,7.5,6.5],
['🫒','Aceite de oliva virgen extra',5,'ml',8,820,0,0],
['🥜','Frutos secos naturales',5,'g',11,620,18,8],
['🌻','Pipas de calabaza',5,'g',10,560,30,6],
// Formato de kéfir vendido por peso. Conserva el formato en ml del menú base.
['🥛','Kéfir natural',2,'g',null,62,3.5,0],
// Valores de composición orientativos por 100 g; sin precio de tienda inventado.
['🍫','Cacao puro en polvo',5,'g',null,228,19.6,37],
['🌱','Lino molido',5,'g',null,534,18.3,27.3],
['🍗','Alitas de pollo partidas',1,'g',null,124,11.4,0], // peso con hueso; aprox. 65 % comestible
['🥬','Lechuga',0,'g',null,15,1.4,1.3],
['🥕','Zanahoria',0,'g',null,41,.9,2.8],
['🫒','Aceitunas rellenas de anchoa',5,'g',null,145,1,3.3],
['🍞','Pan rallado',3,'g',null,395,13,4.5]
]
export const catalog=db.map(([emoji,name,category,unit,rate,k,p,f])=>({emoji,name,category,unit,rate,k,p,f}))
export const info=(n,u)=>catalog.find(i=>norm(i.name)===norm(n||'')&&(!u||unitGroup(u)===i.unit))
export function macros(r){
 const a=[0,0,0];for(let i of r.ingredients){let x=info(i.name,i.unit);if(!x)return null
 ;[x.k,x.p,x.f].forEach((num,j)=>a[j]+=num*toBase(i.quantity,i.unit)/(x.unit==='ud'?1:100)/r.servings)}
 return a
}
const data=[]
function plate(name,time,items,method){
 let id='base-'+data.length
 data.push({id,name,time,servings:1,ingredients:items.map(([i,quantity])=>({name:catalog[i].name,unit:catalog[i].unit,quantity})),method})
}
plate('Batido de kéfir y frutos rojos',5,[[23,250],[0,1],[1,100],[36,25],[28,80],[25,40]],'Tritura el kéfir con el plátano y los frutos rojos aptos para consumo directo. Acompaña con tostadas de queso fresco y frutos secos.')
plate('Yogur con kiwi y tostadas',5,[[24,180],[3,1],[1,80],[28,90],[36,25]],'Mezcla el yogur natural con la fruta y los frutos secos. Tuesta el pan aparte.')
plate('Tostadas con tomate y queso fresco',5,[[28,100],[25,120],[6,100],[35,10],[4,1],[27,250]],'Tuesta el pan, añade el tomate, el aceite y el queso. Toma la naranja entera y un vaso de leche.')
plate('Huevos con pan y kiwi',10,[[26,2],[28,90],[3,1],[27,250],[35,10],[6,100]],'Cuaja bien los huevos en la sartén. Sirve con tomate aliñado, pan, kiwi y leche.')
plate('Manzana y frutos secos',1,[[2,1],[36,20]],'Lleva la fruta lavada y una porción de frutos secos sin sal.')
plate('Plátano y pipas de calabaza',1,[[0,1],[37,20]],'Lleva las semillas.eladas y sin sal en un recipiente pequeño.')
plate('Yogur con plátano y semillas',2,[[24,180],[0,1],[37,20],],'Corta el plátano sobre el yogur, reparte las semillas.')
plate('Kéfir con fruta y frutos secos',3,[[23,250],[2,1],[36,30],[27,150]],'Corta la manzana y añade el kéfir y los frutos secos. Si lo prefieres, bátelo con la leche.')
plate('Yogur con naranja y nueces',3,[[24,180],[4,1],[36,30],],'Pela y trocea la naranja. Sírvela junto al yogur y los frutos secos.')
plate('Pollo con arroz y brócoli',30,[[15,130],[29,95],[5,200],[35,15]],'Cuece el arroz. Aliña la pechuga con pimentón y parte del aceite y cocínala en la airfryer hasta que esté bien hecha por dentro. Haz el brócoli al vapor en el Lékué y reparte el resto del aceite.')
plate('Sardinas con patata y ensalada',15,[[19,100],[10,320],[11,150],[35,15],[28,40]],'Corta la patata en dados y cuécela al vapor hasta que esté tierna. Combina con las sardinas escurridas, ensalada, aceite y pan.')
plate('Lentejas con arroz y pimiento',25,[[32,150],[29,90],[7,100],[8,60],[35,15],[37,20]],'Cuece el arroz. Sofríe el pimiento y la cebolla con el aceite, añade las lentejas escurridas y el arroz. Termina con pipas. Para el táper del martes, congela en porciones tras enfriar rápidamente.')
plate('Merluza al Lékué con verduras',18,[[17,190],[10,300],[12,180],[35,15],],'Haz la patata en láminas en el Lékué con un poco de agua. Cuando esté casi tierna, incorpora verduras y merluza. Cocina hasta que el centro esté bien hecho. Aliña al final.')
plate('Fajitas de pavo y pimientos',15,[[16,130],[7,140],[8,70],[31,120],[35,15]],'Saltea las tiras de pavo fresco con las verduras, aceite y comino. Cuando el pavo esté hecho, calienta las tortillas y rellénalas.')
plate('Garbanzos con espinacas y yogur',15,[[33,150],[9,150],[6,120],[24,125],[28,45],[35,15]],'Saltea los garbanzos escurridos con espinacas y aceite. Sirve con pan, tomate y yogur natural con pimienta.')
plate('Pasta con caballa y espinacas',15,[[30,105],[20,110],[6,150],[9,100],[35,12]],'Cuece la pasta al dente. Saltea el tomate y las espinacas. Mezcla y añade la caballa escurrida al servir.')
plate('Tortilla de patata y espinacas',20,[[26,2],[10,300],[9,100],[25,90],[35,15]],'Ablanda la patata al vapor y saltéala con aceite y espinacas. Añade el huevo batido y cuaja bien por ambos lados. Acompaña con queso.')
plate('Arroz con atún y garbanzos',25,[[33,140],[29,80],[22,80],[12,160],[35,12]],'Cuece el arroz y saltea las verduras. Mezcla con los garbanzos. Congela esta base si la haces el miércoles. Incorpora el atún escurrido el viernes.')
plate('Salmón con patatas y espárragos',20,[[18,150],[10,300],[13,180],[35,12]],'Empieza con las patatas en dados en el Lékué. Cocina el salmón en la airfryer hasta que esté hecho por dentro. Dora los espárragos en la sartén con aceite.')
plate('Arroz con alubias y verduras',18,[[34,150],[29,95],[12,180],[35,15],[37,15]],'Saltea las verduras, mezcla con las alubias escurridas y el arroz cocido. Agrega pipas de calabaza para que quede crujiente.')
plate('Langostinos al ajillo con espárragos',15,[[21,170],[13,180],[28,95],[14,2],[35,18]],'Dora los espárragos y reserva. Sofríe los dientes de ajo laminados en aceite. Añade los langostinos siguiendo el envase hasta que estén bien hechos. Incorpora los espárragos y sirve con pan.')
plate('Pollo asado con patatas',30,[[15,135],[10,350],[12,200],[35,15]],'Asa primero la patata troceada con aceite. Añade el pollo en una capa y cocina hasta que esté bien hecho por dentro. Acompaña con verdura al vapor.')
plate('Lentejas templadas con queso fresco',25,[[32,150],[12,150],[29,60],[25,90],[35,15]],'Saltea las verduras en el aceite, añade las lentejas escurridas y sirve con queso en dados y arroz recién cocido.')
export const recipesBase=data
export const week=[[0,4,9,6,10],[1,5,11,7,12],[0,4,13,8,14],[2,5,15,7,16],[0,4,17,6,18],[1,4,19,7,20],[3,5,21,8,22]]
export const kinds=['desayuno','media','comida','merienda','cena']
export const labels=['Desayuno','Media mañana','Comida','Merienda','Cena']
export function fillWeek(s,start){
 week.forEach((v,i)=>v.forEach((n,j)=>{
 const kind=kinds[j],date=addDays(start,i),id=date+':'+kind,recipeId=data[n].id
 if(!s.plan.some(p=>p.id===id)&&s.recipes.some(r=>r.id===recipeId))s.plan.push({date,id,kind,servings:1,recipeId,skip:j===1})
 }))
}
export function upgrade(s){
 if(!s.market){
 s.market={budget:60,prices:[],bills:[],config:null,exclude:[],overrides:{}}
 s.recipes.push(...structuredClone(data))
 if(!s.plan.length)fillWeek(s,currentWeek())
 if(!s.groceries.length)s.market.config={start:currentWeek(),days:7,only:false}
 }
 return addEverydayRecipes(s,norm)
}
