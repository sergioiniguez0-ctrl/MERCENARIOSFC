// Merge only locally edited matches into the latest shared collection.
export async function persistMatchChanges(storage,before,after){
 const changed=after.filter(m=>JSON.stringify(m)!==JSON.stringify(before.find(old=>old.id===m.id)));
 const removed=before.filter(m=>!after.some(n=>n.id===m.id));
 if(removed.length)throw new Error('No se eliminan partidos desde esta pantalla.');
 if(!changed.length)return;
 const snapshot=await storage.get('matches',true),latest=snapshot.value?JSON.parse(snapshot.value):[];
 for(const match of changed){const previous=before.find(m=>m.id===match.id),current=latest.find(m=>m.id===match.id);if(JSON.stringify(previous)!==JSON.stringify(current))throw new Error('El partido cambió mientras lo editabas. Actualizá y volvé a intentarlo.');}
 const ids=new Set(changed.map(m=>m.id));
 return storage.set('matches',JSON.stringify([...latest.filter(m=>!ids.has(m.id)),...changed]),true);
}
