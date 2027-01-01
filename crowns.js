// Crowns y SOLQUIEBRA guardan en IndexedDB (archivos de Godot). Aquí se leen para el ranking.
function MKLeerGodot(bytes){
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),txt=new TextDecoder();let p=4; // 4 bytes: tamaño
  const u32=()=>{const x=v.getUint32(p,true);p+=4;return x};
  const str=()=>{const n=u32(),s=txt.decode(bytes.subarray(p,p+n)).replace(/\0+$/,'');p+=n+(4-n%4)%4;return s};
  const tipo=k=>{if(k===1)p+=4;else if(k>1)str()}; // contenedores con tipo declarado
  const fijo={5:8,6:8,7:16,8:16,9:12,10:12,11:24,12:16,13:16,14:16,15:16,16:24,17:24,18:36,19:48,20:16};
  function val(){
    const h=u32(),t=h&255,f=h>>>16;
    if(t===0)return null;
    if(t===1)return !!u32();
    if(t===2){if(f&1){const x=Number(v.getBigInt64(p,true));p+=8;return x}const x=v.getInt32(p,true);p+=4;return x}
    if(t===3){if(f&1){const x=v.getFloat64(p,true);p+=8;return x}const x=v.getFloat32(p,true);p+=4;return x}
    if(t===4||t===21)return str();
    if(t===27){tipo(f&3);tipo((f>>2)&3);let n=u32()&0x7fffffff;const o={};while(n--){const k=val();o[k]=val()}return o}
    if(t===28){tipo(f&3);let n=u32()&0x7fffffff;const a=[];while(n--)a.push(val());return a}
    if(fijo[t]){p+=fijo[t]*(f&1&&t!==20?2:1);return null}
    if(t>=29&&t<=33){const n=u32(),b=n*[1,4,8,4,8][t-29];p+=b+(4-b%4)%4;return {length:n}}
    if(t===34){let n=u32();const a=[];while(n--)a.push(str());return a}
    if(t>=35&&t<=38){const n=u32();p+=n*({35:8,36:12,37:16,38:16}[t])*(f&1&&t!==37?2:1);return {length:n}}
    throw Error('tipo '+t);
  }
  return val();
}
function MKResumenCrowns(s){
  const lista=x=>Array.isArray(x)?x:Object.values(x||{});
  return {regiones:lista(s.regions).filter(r=>r&&r.owner==='player').length,
    poblacion:s.citizens?.length??Object.keys(s.citizens||{}).length,dia:Math.floor(s.day)||0};
}
// Solo cuenta lo guardado durante esta visita, para no apuntar a una cuenta la partida de otra persona
function MKArchivo(patron,clave,resumen){
  const desde=Date.now();let visto=0;
  const mirar=()=>{const r=indexedDB.open('/userfs');
    r.onupgradeneeded=()=>r.transaction.abort(); // aún no existe: la crea el juego
    r.onerror=e=>e.preventDefault();
    r.onsuccess=()=>{const db=r.result;
      try{const c=db.transaction('FILE_DATA').objectStore('FILE_DATA').openCursor();
        c.onsuccess=()=>{const x=c.result;if(!x)return db.close();
          const t=+x.value.timestamp;
          if(patron.test(x.key)&&t>=desde&&t>visto)try{
            const v=resumen(x.value.contents);
            if(v){visto=t;localStorage.setItem(clave,JSON.stringify(v))}
          }catch(e){console.warn(clave,e.message)}
          x.continue()};
      }catch(e){db.close()}
    };
  };
  setInterval(mirar,8000);addEventListener('visibilitychange',mirar);
}
const MKCrowns=()=>MKArchivo(/Crowns of Eternity\/(autosave|partida\d)\.dat$/,'crowns.ranking',b=>{const s=MKLeerGodot(b);return s&&s.regions&&MKResumenCrowns(s)});
const MKSolquiebra=()=>MKArchivo(/\/solquiebra_save\.json$/,'solquiebra.ranking',b=>{const s=JSON.parse(new TextDecoder().decode(b));return{sala:s.best_room||0,victorias:s.wins||0,bajas:s.kills||0}});
