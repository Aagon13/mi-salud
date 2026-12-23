import { escapeHTML, pretty, normalizeName } from '../lib/helpers.js';
import { recipePantryStatus } from '../lib/planner.js';
import { stock } from '../lib/market.js';
import { macros } from '../data/menu.js';
import { icon, pill } from '../ui/icons.js';
import type { AppData, PantryItem, Recipe } from '../types.js';

function safePhoto(photo?:string):string|undefined {
 return photo && /^data:image\/(?:jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/.test(photo) ? photo : undefined;
}

function recipeType(recipe: Recipe): string {
  return recipe.habitual === true ? pill('Habitual', 'green') : pill('Puntual');
}

function pantryNotice(recipe: Recipe, pantry: PantryItem[]): string {


  const { missing, check } = recipePantryStatus(recipe, pantry);
  if (!missing.length && !check.length) {
    return `<div class="recipe-stock-notice recipe-stock-ready">${icon('check', 16)}<span>Ingredientes disponibles</span></div>`;
  }

  const ingredientList = (names: string[]) => names.map(escapeHTML).join(', ');
  const missingNames = missing.map(item => `${item.name} (${pretty(item.quantity)} ${item.unit})`);

  return `
    ${missing.length ? `<div class="recipe-stock-notice recipe-stock-missing">
      ${icon('warning', 16)}<div><strong>Faltan ingredientes</strong><span>${ingredientList(missingNames)}</span></div>
    </div>` : ''}
    ${check.length ? `<div class="recipe-stock-notice recipe-stock-check">
      ${icon('info', 16)}<div><strong>Revisa la cantidad</strong><span>${ingredientList(check)}</span></div>
    </div>` : ''}`;
}

function recipeArt(r:Recipe):string {
 const photo=safePhoto(r.photo);
 if(photo)return `<img class="dish-art" loading="lazy" src="${photo}" alt="">`;
 const title=normalizeName(r.name);
 const plates:[RegExp,string,string][]=[
  [/batido|leche|kefir|yogur/,'🥛','sky'],[/tostad|bocadillo|pan /,'🥪','sun'],
  [/salmon|merluza|atun|pescado|sardina/,'🐟','sky'],[/tortilla|huevo/,'🍳','sun'],
  [/pasta|macarron|espagueti/,'🍝','rose'],[/pollo|pavo|alitas/,'🍗','sun'],
  [/arroz/,'🍚','sky'],[/avena|cereal|crema/,'🥣','rose'],[/ensalada/,'🥗','mint'],
  [/fruta|platano|manzana/,'🍎','rose'],[/lenteja|garbanzo|sopa/,'🍲','sun']
 ];
 const [,symbol,tone]=plates.find(([test])=>test.test(title))??[null,'🍽️','mint'];
 return `<span class="dish-art ${tone}" aria-hidden="true">${symbol}</span>`;
}

export function filterRecipes(root:HTMLElement,choice?:string){
 const input=root.querySelector<HTMLInputElement>('#dish-search');
 if(!input)return;
 const chips=root.querySelectorAll<HTMLButtonElement>('[data-action="dish-filter"]');
 const mode=choice??root.querySelector<HTMLElement>('[data-action="dish-filter"][aria-pressed="true"]')?.dataset.id??'all';
 chips.forEach(chip=>chip.setAttribute('aria-pressed',String(chip.dataset.id===mode)));
 const words=normalizeName(input.value).split(' ');
 let count=0;
 root.querySelectorAll<HTMLElement>('[data-dish]').forEach(card=>{
   card.hidden=!(mode==='all'||card.dataset[mode]==='true')||!words.every(word=>card.dataset.dish?.includes(word));
   if(!card.hidden)count++;
 });
 const empty=root.querySelector<HTMLElement>('#dish-empty');
 if(empty)empty.hidden=count!==0;
}

export function recipes(s:AppData):string {
 const pantry=stock(s);
 return `<div class="topline"><h1>Recetas</h1><div class="tools"><button class="btn btn-primary" data-action="new-recipe">${icon('plus',17)} Nueva</button><button class="icon-btn outline" data-action="go" data-tab="planner" aria-label="Planificar menú">${icon('calendar',19)}</button></div></div>
 <div class="barline"><label class="finder">${icon('search',19)}<input type="search" aria-label="Buscar receta o ingrediente" id="dish-search" placeholder="Receta o ingrediente"></label>
 <div class="seg">${[['all','Todas'],['usual','Habituales'],['ready','Puedo cocinar']].map(([key,title])=>`<button data-action="dish-filter" data-id="${key}" aria-pressed="${key==='all'}">${title}</button>`).join('')}</div></div>
 <div class="dish-list">${s.recipes.map(r=>{
   const {missing,check}=recipePantryStatus(r,pantry);
   const ready=r.ingredients.length>0&&!missing.length&&!check.length;
   const terms=normalizeName([r.name,...r.ingredients.map(i=>i.name)].join(' '));
   const id=escapeHTML(r.id);
   const status=ready?'Todo listo':missing.length?(missing.length===1?'Falta 1 ingrediente':'Faltan '+missing.length+' ingredientes'):'Revisar cantidades';
   return `<article class="dish" data-dish="${escapeHTML(terms)}" data-usual="${!!r.habitual}" data-ready="${ready}">
    <button class="dish-open" data-action="view-recipe" data-id="${id}">${recipeArt(r)}<span><b>${escapeHTML(r.name)}</b><small>${r.servings} ${r.servings===1?'ración':'raciones'} · <span class="${ready?'green':''}">${status}</span></small></span></button>
    <button class="icon-btn" data-action="cook-recipe" data-id="${id}" aria-label="Cocinar ${escapeHTML(r.name)}">${icon('chef',21)}</button></article>`;
 }).join('')}</div>
 <div id="dish-empty" class="card blank" role="status" ${s.recipes.length?'hidden':''}>${icon('chef',26)}<h3>Sin recetas para esta selección</h3><button data-action="dish-reset" class="btn">Ver todas</button></div>`;
}
export function recipeDetail(s:AppData,id:string):string {
 const r=s.recipes.find(x=>x.id===id); if(!r) return '<p>Receta no encontrada.</p>';
 const nutri=macros(r);
 return `<div class="modal-head"><h2>${escapeHTML(r.name)}</h2><button class="icon-btn" data-action="close-modal" aria-label="Cerrar">${icon('close')}</button></div>
 ${safePhoto(r.photo)?`<img class="detail-photo" src="${safePhoto(r.photo)}" alt="${escapeHTML(r.name)}">`:''}
 <div class="minor recipe-meta">Para ${r.servings} ${r.servings===1?'ración':'raciones'} ${recipeType(r)} ${r.isExample?pill('Ejemplo editable','amber'):''}</div>
 ${nutri?`<p class="minor">Por ración (aprox.): ${Math.round(nutri[0])} kcal · ${Math.round(nutri[1])} g de proteína · ${Math.round(nutri[2])} g de fibra</p>`:''}
 <div class="section-heading"><h3>Ingredientes</h3></div>
 ${pantryNotice(r, stock(s))}
 <ul class="ingredient-list">${r.ingredients.map(i=>`<li><span>${escapeHTML(i.name)}</span><strong>${pretty(i.quantity)} ${escapeHTML(i.unit)}</strong></li>`).join('')}</ul>
 <div class="section-heading"><h3>Preparación</h3></div><p class="method">${escapeHTML(r.method || 'Sin instrucciones.').replace(/\n/g,'<br>')}</p>
 <div class="modal-actions"><button class="btn btn-primary" data-action="cook-recipe" data-id="${escapeHTML(r.id)}">${icon('chef',17)} Cocinar ahora</button><button class="btn" data-action="edit-recipe" data-id="${escapeHTML(r.id)}">${icon('edit',17)} Editar</button><button class="btn btn-danger-outline" data-action="delete-recipe" data-id="${escapeHTML(r.id)}" aria-label="Eliminar receta">${icon('trash',17)}</button></div>`;
}
