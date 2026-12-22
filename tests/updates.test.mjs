import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
test('La versión publicada corresponde a la pantalla y el aviso solo se muestra para una compilación nueva',async()=>{
 const build=JSON.parse(readFileSync('dist/version.json','utf8')).build
 assert.ok(readFileSync('dist/index.html','utf8').includes('name="mi-salud-build" content="'+build+'"'))
 const banner={setAttribute(){},hidden:true}
 const events={},messages=[]
 globalThis.document={querySelector:()=>({content:build}),createElement:()=>banner,body:{append(){}},addEventListener:(k,fn)=>{events[k]=fn}}
 globalThis.window={addEventListener:(k,fn)=>{events[k]=fn},setInterval(){}}
 globalThis.location=new URL('https://example.org/mi-salud/')
 let latest=build
 globalThis.fetch=async()=>({ok:true,json:async()=>({build:latest})})
 const {installUpdates}=await import('../dist/assets/lib/updates.js')
 const act=installUpdates(m=>messages.push(m),()=>false)
 await new Promise(resolve=>setImmediate(resolve))
 await act('check-update')
 assert.ok(messages.at(-1).includes('última versión'))
 assert.ok(banner.hidden)
 latest=(parseInt(build,36)+1).toString(36)
 await act('check-update')
 assert.equal(banner.hidden,false)
 assert.match(banner.innerHTML,/Actualizar/)
 await act('later-update')
 assert.equal(banner.hidden,true)
})
