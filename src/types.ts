export type Unit = 'g' | 'kg' | 'ud' | 'ml' | 'l';
export type Category = 'fuerza' | 'nutricion' | 'movilidad' | 'descanso';
export type MealKind = 'comida' | 'cena' | 'desayuno' | 'media' | 'merienda';

export interface Ingredient { name: string; quantity: number; unit: Unit }
/** Los campos opcionales conservan la compatibilidad con los registros de la versión 0.1. */
export interface PantryItem {
  expiry?:string; store?:string; group?:string; category?:number;
  id: string; name: string; quantity: number; unit: Unit; updatedAt: string;
  habitual?: boolean; minStock?: number; restockQuantity?: number;
  stockStatus?: 'available' | 'low';
}
export interface Recipe {
  id: string; name: string; servings: number; ingredients: Ingredient[];
  method: string; photo?: string; isExample?: boolean; habitual?: boolean;
}
export interface PreparedMeal { id: string; recipeId: string; servings: number; location: 'nevera'|'congelador'; date: string }
export interface PlannedMeal { skip?: boolean; eaten?: boolean; id: string; date: string; kind: MealKind; recipeId: string; servings: number }
export interface GroceryItem {checked?:boolean; group?:string; price?:number|null; expiry?:string; store?:string; category?:number;  id: string; name: string; quantity: number; unit: Unit }
export interface PurchaseRecord {group?:string;id:string;date:string;product:string;store:string;quantity?:number;unit:Unit;label?:string;totalPrice?:number;quality?:number;note?:string;receiptId?:string}
export interface ReceiptRecord {
  id:string; capturedAt:string; date:string; store:string; status:'pending'|'imported';
  ocrText:string; reviewedText:string; purchaseIds:string[]; photoBytes:number;
}
export interface WeightEntry { date: string; weight: number }
export interface SleepEntry { date: string; hours: number }
export interface WorkoutEntry { date: string; routineId: string; note: string }
export interface MarketState {
  budget:number; config:{start:string; days:number; only:boolean}|null;
  prices:(GroceryItem & {date:string;price:number;source?:string})[];
  bills:{id:string;date:string;items:(GroceryItem & {purchaseId?:string;est?:boolean})[]}[];
  exclude:string[]; overrides:Record<string,Partial<GroceryItem>>;
}
export interface AppData {
  /** Colección incorporada una vez; se conservan ediciones y eliminaciones. */
  habitualRecipePack?: 1;
  fit?: {active?:unknown};
  market?: MarketState;
  version: 1; pantry: PantryItem[]; recipes: Recipe[];
  /** Opcional para conservar los datos anteriores. */
  purchases?:PurchaseRecord[];
  /** Supermercado recordado mientras se registran compras por voz. */
  shoppingStore?:string;
  /** Fotos en IndexedDB, metadatos en el mismo estado local de siempre. */
  receipts?:ReceiptRecord[];
  prepared: PreparedMeal[]; plan: PlannedMeal[]; groceries: GroceryItem[];
  weights: WeightEntry[]; sleep: SleepEntry[]; workouts: WorkoutEntry[];
  completions: Record<string, string[]>;
  settings: { goalWeight: number; name: string };
}
export interface Mission { id: string; name: string; xp: number; category: Category; icon: string }
export interface WorkoutRoutine { id: string; title: string; subtitle: string; exercises: {name:string; sets:number; reps:string}[] }
