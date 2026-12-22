// The installed page and the remote version file carry the same build stamp.
const build = document.querySelector<HTMLMetaElement>('meta[name="mi-salud-build"]')?.content;
let running:Promise<void>|undefined;
let lastCheck=0;
let ready=false;
export function installUpdates(notify:(text:string,error?:boolean)=>void,isBusy:()=>boolean){
  const sw = 'serviceWorker' in navigator && (location.protocol==='https:' || location.hostname==='localhost')
    ? navigator.serviceWorker.register('./service-worker.js',{updateViaCache:'none'}).catch(()=>undefined) : undefined;
  const banner=document.createElement('div');
  banner.className='version-banner';
  banner.setAttribute('role','status');
  banner.hidden=true;
  document.body.append(banner);
  function show(){
    banner.hidden=false;
    banner.innerHTML='<span>Nueva versión disponible</span><button type="button" class="btn btn-primary" data-action="apply-update">Actualizar</button><button type="button" class="text-link" data-action="later-update">Luego</button>';
  }
  async function check(manual:boolean){
    if(ready){show();return;}
    if(!manual&&Date.now()-lastCheck<300000)return;
    if(running){if(manual)notify('Buscando actualizaciones…');return running;}
    lastCheck=Date.now();
    if(manual)notify('Buscando actualizaciones…');
    running=(async()=>{
      try{
        const res=await fetch('./version.json?t='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(9000)});
        if(!res.ok)throw Error();
        const latest=(await res.json()).build;
        if(!build||typeof latest!=='string'||!Number.isFinite(parseInt(latest,36))||!/^[a-z0-9]+$/.test(latest))throw Error();
        ready=parseInt(latest,36)>parseInt(build,36);
        if(ready){show();if(manual)notify('Hay una actualización disponible.');}
        else if(manual)notify('Ya tienes la última versión.');
      }catch{if(manual)notify('No se pudo comprobar la versión. Revisa la conexión.',true);}
      finally{running=undefined;}
    })();
    return running;
  }
  async function apply(){
    if(!ready||isBusy()){notify('Espera a que termine el guardado.');return;}
    if(!navigator.onLine){notify('Conéctate antes de actualizar.',true);return;}
    if(!confirm('La aplicación se volverá a abrir. Se conservan los datos guardados. Los campos que no hayas guardado se perderán. ¿Actualizar ahora?'))return;
    if(isBusy())return;
    banner.hidden=true;
    const url=new URL(location.href);
    url.searchParams.set('actualizar',String(Date.now()));
    location.replace(url.href);
  }
  const clean=new URL(location.href);
  if(clean.searchParams.has('actualizar')){
    clean.searchParams.delete('actualizar');
    history.replaceState(null,'',clean);
  }
  void check(false);
  const onReturn=()=>{if(!document.hidden){void check(false);}};
  document.addEventListener('visibilitychange',onReturn);
  window.addEventListener('online',()=>{lastCheck=0;onReturn();});
  window.setInterval(onReturn,30*60*1000);
  return async (action:string)=>{
    if(action==='apply-update')return apply();
    if(action==='later-update'){banner.hidden=true;return;}
    if(action==='check-update'){
      void sw?.then(reg=>reg?.update()).catch(()=>undefined);
      return check(true);
    }
  };
}
