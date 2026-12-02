const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {JwtService}=require('@nestjs/jwt');
const jwt=new JwtService({secret:process.env.JWT_SECRET});
const actor=rol=>jwt.sign({sub:randomUUID(),rol},{expiresIn:'10m'});
const admin=actor('ADMIN'), org=actor('ORGANIZADOR'), cliente=actor('CLIENTE'), otro=actor('CLIENTE');
const base = process.env.TICKETGO_URL || 'http://127.0.0.1:3000';
const replica = process.env.TICKETGO_REPLICA_URL || base;
const auditoria = process.env.AUDIT_SERVICE_URL;
assert.ok(process.env.JWT_SECRET, 'Configura JWT_SECRET con el mismo valor que usan los servicios');
async function req(method,path,token,body,origin=base){
 const r=await fetch(origin+'/api/ticketgo'+path,{method,headers:{...(token?{authorization:'Bearer '+token}:{}),'content-type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
 return {status:r.status,data:await r.json()};
}
async function ok(status,...args){const r=await req(...args);assert.equal(r.status,status,JSON.stringify(r.data));return r.data;}
(async()=>{
 const docs=await (await fetch(base+'/docs-json')).json();
 for(const r of ['compras','boletas/mias','validaciones']) assert.ok(docs.paths['/api/ticketgo/'+r]);
 const e=await ok(201,'POST','/escenarios',admin,{nombre:'ZIP '+randomUUID(),direccion:'Calle 1',ciudad:'Bogota',capacidad:20});
 const l=[];
 for(const nombre of ['General','VIP']) l.push(await ok(201,'POST','/escenarios/'+e.id+'/localidades',admin,{nombre,capacidad:5}));
 const ev=await ok(201,'POST','/eventos',org,{nombre:'Prueba',escenarioId:e.id,fechaHora:new Date(Date.now()+86400000).toISOString()});
 const ruta='/eventos/'+ev.id;
 await ok(200,'PUT',ruta+'/precios',org,{precios:l.map(({id:localidadId})=>({localidadId,precio:123.45}))});
 await ok(200,'PATCH',ruta+'/publicar',org);
 const compra=(localidadId,cantidad)=>({eventoId:ev.id,items:[{localidadId,cantidad}]});
 await ok(401,'POST','/compras',null,compra(l[0].id,1));
 await ok(403,'POST','/compras',org,compra(l[0].id,1));
 const carrera=await Promise.all([req('POST','/compras',cliente,compra(l[0].id,4)),req('POST','/compras',cliente,compra(l[1].id,4),replica)]);
 assert.deepEqual(carrera.map(r=>r.status).sort(),[201,409],JSON.stringify(carrera));
 const venta=carrera.find(r=>r.status===201).data, {id,codigo,localidadId}=venta.boletas[0];
 assert.equal(venta.totalCentavos,49380);
 const precios=await ok(200,'GET',ruta+'/precios',cliente);
 assert.equal(precios.find(p=>p.localidadId===localidadId).vendidas,4);
 await ok(409,'PATCH','/localidades/'+localidadId,admin,{capacidad:3});
 await ok(403,'GET','/compras/'+venta.id,otro);
 const otraLocalidad = l.find(local => local.id !== localidadId);
 await ok(409,'POST','/compras',otro,{eventoId:ev.id,items:[
  {localidadId:otraLocalidad.id,cantidad:1},{localidadId,cantidad:5},
 ]});
 assert.deepEqual(await ok(200,'GET','/compras/mias',otro),[]);
 const competencia=await Promise.all([
  req('POST','/compras',actor('CLIENTE'),compra(localidadId,1)),
  req('POST','/compras',actor('CLIENTE'),compra(localidadId,1),replica),
 ]);
 assert.deepEqual(competencia.map(r=>r.status).sort(),[201,409],JSON.stringify(competencia));
 const scans=await Promise.all([req('POST','/validaciones',org,{codigo}),req('POST','/validaciones',org,{codigo},replica)]);
 assert.deepEqual(scans.map(r=>r.status).sort(),[201,409],JSON.stringify(scans));
 const cancel=await Promise.all([req('POST','/compras',otro,compra(otraLocalidad.id,1)),req('PATCH',ruta+'/cancelar',org,undefined,replica)]);
 assert.equal(cancel[1].status,200,JSON.stringify(cancel));
 assert.ok([201,409].includes(cancel[0].status),JSON.stringify(cancel));
 const boletas=await ok(200,'GET',ruta+'/boletas',org);
 assert.ok(boletas.length>=4 && boletas.every(b=>b.estado==='ANULADA'));
 assert.equal((await ok(200,'GET',ruta+'/validaciones',org)).length,1);
 await ok(409,'POST','/compras',cliente,compra(l[1].id,1));
 if (!auditoria) {
  console.log('Flujo de TicketGo verificado. Configura AUDIT_SERVICE_URL para comprobar Auditoría.');
  return;
 }
 for(let i=0;i<20;i++){
  const res=await fetch(new URL('/api/audit/events?entidad=Boleta', auditoria),{headers:{authorization:'Bearer '+admin}});
  const data=await res.json();
  assert.equal(res.status,200,JSON.stringify(data));
  if(data.items.some(a=>a.entidadId===id&&a.estadoAnterior?.estado==='USADA'&&a.estadoNuevo?.estado==='ANULADA')){
   console.log('Swagger, permisos, límite concurrente, precios, capacidad, doble escaneo, cancelación concurrente y registro en Auditoría: OK');
   return;
  }
  await new Promise(resolve=>setTimeout(resolve,150));
 }
 throw new Error('No se recibió el evento de anulación');
})().catch(e=>{console.error(e); process.exitCode=1;});
