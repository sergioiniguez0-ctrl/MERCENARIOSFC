import test from 'node:test';
import assert from 'node:assert/strict';
import {NAVIGATION_GROUPS,groupedMenuEntries} from '../src/lib/navigationGroups.js';
import {sponsorsForPage,consolidatedSponsorsForPage} from '../src/lib/sponsors.js';
test('navigation groups contain every destination once, and a future destination stays discoverable',()=>{
 const ids=NAVIGATION_GROUPS.flatMap(g=>g.ids);assert.equal(ids.length,28);assert.equal(new Set(ids).size,28);
 const nav=[['inicio','Inicio'],...ids.map(id=>[id,id]),['nuevo','Una nueva sección']];
 const combined=NAVIGATION_GROUPS.flatMap(g=>groupedMenuEntries(nav,g.id,'',true));assert.equal(combined.length,29);assert.equal(new Set(combined.map(([id])=>id)).size,29);assert.ok(combined.some(([id])=>id==='nuevo'));assert.ok(!combined.some(([id])=>id==='inicio'));
});
test('search spans groups and restricted administration entries do not appear for members',()=>{
 const nav=[['diario','Diario'],['ranking','Ranking'],['admin','Administrar'],['cierre','Cierre de fecha']];
 assert.deepEqual(groupedMenuEntries(nav,'club','  RANK  ',true),[['ranking','Ranking']]);
 assert.deepEqual(groupedMenuEntries(nav,'gestion','',false),[]);
 assert.deepEqual(groupedMenuEntries(nav,'club','Administrar',false),[]);
 assert.equal(groupedMenuEntries(nav,'club','Administrar',true).length,1);
});
test('consolidated advertisements retain all placements once, including paired and secondary sponsors',()=>{
 for(const page of ['inicio','album','ranking','premios','reglas','admin','miclub']){const combined=consolidatedSponsorsForPage(page);const expected=['banner','inline','footer'].flatMap(slot=>sponsorsForPage(page,slot));assert.equal(combined.length,new Set(combined).size);assert.deepEqual([...combined].sort(),[...new Set(expected)].sort());}
 assert.ok(consolidatedSponsorsForPage('inicio').includes('SM Producciones'));assert.ok(consolidatedSponsorsForPage('reglas').includes('Neko Impresiones'));
});
