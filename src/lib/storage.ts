import {validateFit} from './strength.js';
import { initialData } from '../data/seed.js';
import type { AppData } from '../types.js';
const DB='mi-salud-data', STORE='documents', KEY='app-state';
const PHOTOS='receipt-photos';
const SNAPSHOT='before-gym-1.2', REVISION='state-revision';
let loaded=false,revision=0;
export function previousData():Promise<AppData|undefined>{
 return dbAction('readonly',(store,done)=>{
   const r=store.get(SNAPSHOT);r.onsuccess=()=>done(r.result);
 });
}
let saveQueue:Promise<unknown>=Promise.resolve();

function dbOpen():Promise<IDBDatabase> {
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(DB,2);
    req.onupgradeneeded=()=>{
      if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE);
      if(!req.result.objectStoreNames.contains(PHOTOS))req.result.createObjectStore(PHOTOS);
    };
    // Si otra pestaña conserva abierta la versión anterior, IndexedDB puede
    // bloquear una actualización y dejar la pantalla en "Cargando..." indefinidamente.
    let wasBlocked=false;
    req.onblocked=()=>{wasBlocked=true;reject(Error('La base de datos está bloqueada por otra ventana de Mi Salud. Cierra las otras pestañas o la app abierta en segundo plano y vuelve a intentarlo. No borres los datos.'));};
    req.onsuccess=()=>{if(wasBlocked)req.result.close();else resolve(req.result);};
    req.onerror=()=>reject(req.error??Error('No se pudo abrir el almacenamiento local.'));
  });
}
async function dbAction<T>(mode:IDBTransactionMode,task:(store:IDBObjectStore,finish:(value:T)=>void)=>void):Promise<T>{
  const db=await dbOpen();
  return new Promise<T>((resolve,reject)=>{
    let result:T; const tx=db.transaction(STORE,mode); const store=tx.objectStore(STORE);
    try{task(store,v=>{result=v;});}catch(e){db.close();reject(e);return;}
    tx.oncomplete=()=>{db.close();resolve(result);};
    tx.onerror=()=>{db.close();reject(tx.error);};
    tx.onabort=()=>{db.close();reject(tx.error);};
  });
}
export async function loadData():Promise<AppData> {
  const data=await dbAction<AppData|undefined>('readonly',(store,done)=>{
    const rev=store.get(REVISION);
    rev.onsuccess=()=>{revision=rev.result||0;};
    const req=store.get(KEY); req.onsuccess=()=>done(req.result as AppData|undefined);
  });
  if(data!==undefined && data?.version!==1)throw Error('Formato diferente. No se modificarán los datos.');
  loaded=true;
  return data??initialData();
}
export async function saveData(data:AppData):Promise<void> {
  if(!loaded)throw Error('Primero se deben leer los datos.');
  const snapshot=structuredClone(data);
  saveQueue=saveQueue.catch(()=>undefined).then(()=>dbAction<void>('readwrite',(store,done)=>{
    const rev=store.get(REVISION);
    rev.onsuccess=()=>{
      if((rev.result||0)!==revision){store.transaction.abort();return;}
      if(!revision){
        const prev=store.get(KEY);
        prev.onsuccess=()=>{if(prev.result)store.put(prev.result,SNAPSHOT);};
      }
      store.put(snapshot,KEY);
      store.put(revision+1,REVISION);
      done(undefined);
    };
  })).then(()=>{revision++;});
  await saveQueue;
}
export function isValidBackup(data:unknown): data is AppData {
  if(!data || typeof data!=='object') return false;
  const x=data as Partial<AppData>;
  if(!Array.isArray(x.plan)||!x.plan.every(p=>p&&typeof p.id==='string'&&typeof p.recipeId==='string'&&
    /^\d{4}-\d{2}-\d{2}$/.test(p.date)&&Number.isFinite(p.servings)&&p.servings>0))return false;
  try{if(!Array.isArray(x.workouts)||!validateFit(x))return false;}catch{return false;}
  if(x.market){
    const m=x.market;
    if(!Number.isFinite(m.budget)||m.budget<=0||!Array.isArray(m.exclude)||!m.overrides||
      !Array.isArray(m.prices)||!Array.isArray(m.bills)||!m.bills.every(b=>b&&Array.isArray(b.items))||
      !m.prices.every(i=>i&&typeof i.name==='string'&&typeof i.store==='string'&&Number.isFinite(i.quantity)&&i.quantity>0&&Number.isFinite(i.price)))return false;
  }
  return x.version===1 && ['pantry','recipes','prepared','plan','groceries','weights','sleep','workouts'].every(k=>Array.isArray(x[k as keyof AppData]))
    && typeof x.completions==='object' && x.completions!==null && typeof x.settings==='object' && x.settings!==null;
}


/** La tabla de fotografías se guarda junto a app-state en la misma base IndexedDB. */
export async function saveReceiptPhoto(id:string,photo:Blob):Promise<void>{
  if(!id||photo.type!=='image/jpeg'||photo.size>1_200_000||photo.size<1)
    throw Error('La fotografía comprimida no es válida.');
  const db=await dbOpen();
  try {
    await new Promise<void>((resolve,reject)=>{
      const tx=db.transaction(PHOTOS,'readwrite');
      tx.objectStore(PHOTOS).put(photo,id);
      tx.oncomplete=()=>resolve();
      tx.onerror=()=>reject(tx.error);
      tx.onabort=()=>reject(tx.error);
    });
  }finally{db.close();}
}
export async function readReceiptPhoto(id:string):Promise<Blob|undefined>{
  const db=await dbOpen();
  try{
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction(PHOTOS,'readonly');
      const req=tx.objectStore(PHOTOS).get(id);
      req.onsuccess=()=>resolve(req.result as Blob|undefined);
      req.onerror=()=>reject(req.error);
    });
  }finally{db.close();}
}
export async function deleteReceiptPhoto(id:string):Promise<void>{
  const db=await dbOpen();
  try{
    await new Promise<void>((resolve,reject)=>{
      const tx=db.transaction(PHOTOS,'readwrite');
      tx.objectStore(PHOTOS).delete(id);
      tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
    });
  }finally{db.close();}
}
export interface BackupWithPhotos extends AppData { receiptPhotos?:Record<string,string> }
function blobToDataURL(blob:Blob):Promise<string>{
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>typeof reader.result==='string'?resolve(reader.result):reject(Error('No se pudo exportar una foto.'));
    reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob);
  });
}
export async function downloadFullBackup(data:AppData,kind='copia'):Promise<void>{
  const photos:Record<string,string>={};
  for(const receipt of data.receipts??[]){
    const blob=await readReceiptPhoto(receipt.id);
    if(blob)photos[receipt.id]=await blobToDataURL(blob);
  }
  const backup:BackupWithPhotos={...data,receiptPhotos:photos};
  const payload=new Blob([JSON.stringify(backup)],{type:'application/json'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(payload);
  a.download='mi-salud-'+kind+'-'+new Date().toISOString().slice(0,10)+'.json';
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
export async function restoreBackupPhotos(data:BackupWithPhotos):Promise<void>{
  const photos=data.receiptPhotos??{};
  if(!photos||typeof photos!=='object'||Array.isArray(photos))throw Error('Las fotos de la copia no son válidas.');
  const entries=Object.entries(photos);
  if(entries.length>200)throw Error('La copia incluye demasiadas fotografías.');
  for(const [id,encoded] of entries){
    if(!(data.receipts??[]).some(x=>x.id===id))continue;
    if(typeof encoded!=='string'||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(encoded)||encoded.length>2_000_000)
      throw Error('Foto de copia inválida: '+id);
  }
  const images:Record<string,Blob>={};
  for(const [id,encoded] of entries){
    if(!(data.receipts??[]).some(x=>x.id===id))continue;
    const blob=await (await fetch(encoded)).blob();
    if(blob.type!=='image/jpeg'||blob.size>1_200_000)throw Error('La foto restaurada excede el tamaño permitido.');
    images[id]=blob;
  }
  // Solo copiar fotografías tras validar el conjunto; los datos se aplican fuera.
  for(const [id,blob] of Object.entries(images))await saveReceiptPhoto(id,blob);
}
