// Recetas editables de una ración. Los pesos se refieren al alimento en crudo
// (arroz y pan rallado en seco; aceitunas escurridas; alitas con hueso).
const g=(name,quantity)=>({name,quantity,unit:'g'})
const ml=(name,quantity)=>({name,quantity,unit:'ml'})
const ud=(name,quantity)=>({name,quantity,unit:'ud'})
const oil=(quantity)=>ml('Aceite de oliva virgen extra',quantity)
const rice=(quantity)=>g('Arroz',quantity)
const habitual=(id,name,time,ingredients,method)=>({id,name,time,servings:1,habitual:true,ingredients,method})

export const everydayRecipes=[
 habitual('habitual-batido-kefir-lino','Batido de kéfir, frutos rojos, cacao y lino',5,[
   g('Kéfir natural',200),ml('Leche',200),g('Frutos secos naturales',20),
   g('Cacao puro en polvo',7),g('Frutos rojos',120),ud('Plátano',1),g('Lino molido',7)
 ],'Pon el kéfir natural y la leche fresca semidesnatada en la batidora. Añade 20 g de nueces, 60 g de frambuesas, 60 g de arándanos, un plátano, una cucharada rasa de cacao puro (99 % aprox.) y 7 g de lino molido. Usa fruta apta para consumo directo. Tritura hasta que quede homogéneo. Si necesitas más proteína, puedes acompañarlo de huevos o añadir una porción de proteína de suero y editar la receta. No hace falta añadir avena.'),
 habitual('habitual-salmon-patata-brocoli','Salmón a la plancha con patata y brócoli',18,[
   g('Salmón',180),g('Patata',250),g('Brócoli',200),oil(10)
 ],'Lava y corta la patata en dados pequeños. Ablándala en el Lékué con un poco de agua, siguiendo las instrucciones de tu modelo de microondas. Añade el brócoli cuando la patata esté casi tierna (también puedes hacerlo por separado). Cocina el salmón a la plancha con parte del aceite hasta que alcance unos 63 °C en el centro. Aliña las verduras con el resto del aceite. Los 180 g son de pescado; si compras rodajas con espina, ajusta el peso al formato que utilices.'),
 habitual('habitual-arroz-huevos','Arroz con dos huevos a la plancha',20,[
   rice(90),ud('Huevos',2),oil(5)
 ],'Cuece los 90 g de arroz en seco según el envase. Cocina dos huevos a la plancha con el aceite y sirve sobre el arroz. Para una comida más completa y rica en proteína, añade 150 g de garbanzos cocidos o 100 g de pechuga de pollo y unos 150 g de verduras. Si usas ese complemento, puedes incorporarlo a los ingredientes de la receta.'),
 habitual('habitual-alitas-ensalada','Alitas de pollo con ensalada de lechuga, zanahoria y aceitunas',25,[
   g('Alitas de pollo partidas',300),g('Lechuga',120),g('Zanahoria',80),g('Aceitunas rellenas de anchoa',25),oil(5)
 ],'Seca las alitas, sazona a tu gusto y hazlas en la airfryer, en una capa, a unos 190 °C durante 18-25 minutos. Dales la vuelta a mitad y comprueba que la parte más gruesa llegue a 74 °C, sin tocar el hueso con el termómetro. Lava la lechuga, ralla la zanahoria y añade las aceitunas escurridas y el aceite. El peso de las alitas incluye el hueso y su aporte nutricional es orientativo. Si necesitas más energía, acompaña con patata o pan integral.'),
 habitual('habitual-pollo-rebozado-arroz','Pollo rebozado con arroz',25,[
   g('Pechuga de pollo',170),rice(85),g('Pan rallado',25),ud('Huevos',1),oil(10)
 ],'Cuece los 85 g de arroz en seco. Pasa los filetes de pollo por huevo batido y pan rallado. Cocina con un poco de aceite en la airfryer o en una sartén hasta que el centro del pollo alcance 74 °C; los tiempos dependen del grosor. Desecha el huevo y el pan rallado sobrantes que hayan estado en contacto con el pollo crudo. Sirve con el arroz. Si la comida es de táper, puedes añadir una ración de verduras para completarla.')
]

// Una sola aplicación por almacenamiento. Nunca sustituye recetas propias,
// ni vuelve a introducir una de esta colección que el usuario haya borrado.
export function addEverydayRecipes(s,norm){
 if(s.habitualRecipePack===1)return s
 const added=everydayRecipes.filter(r=>!s.recipes.some(x=>x.id===r.id||norm(x.name)===norm(r.name)))
 s.recipes.unshift(...structuredClone(added))
 s.habitualRecipePack=1
 return s
}
