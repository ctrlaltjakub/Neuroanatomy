import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {entries,plates,references,missing} from '../src/atlas.ts'
import {corticalFamily} from '../src/cortex.ts'
import {unpack} from '../src/geometry.ts'
import sides from '../src/mapSides.json' with {type:'json'}
const all=new Set<number>(),sizes=new Map<number,number>()
const bounds=new Map<number,[number[],number[]]>()
function extents(p:Float32Array):[number[],number[]]{
 const low=[Infinity,Infinity,Infinity],high=low.map(x=>-x)
 for(let i=0;i<p.length;i++){
  low[i%3]=Math.min(low[i%3],p[i]);high[i%3]=Math.max(high[i%3],p[i])
 }
 return [low,high]
}
for(const kind of ['brain','systems','subcortex','maps']){
 const buf=gunzipSync(readFileSync('public/models/'+kind+'.gz'))
 const parts=unpack(Uint8Array.from(buf).buffer)
 const relief=gunzipSync(readFileSync('public/models/'+kind+'-relief.gz'))
 let at=0
 for(const {key,p} of parts){
  assert.equal(relief.readUInt32LE(at),key)
  assert.equal(relief.readUInt32LE(at+4),p.length/3)
  sizes.set(key,p.length/3)
  bounds.set(key,extents(p))
  at+=8+p.length/3
 }
 assert.equal(at,relief.length)
 console.log(kind,parts.length,'surfaces')
 for (const {key,p,indices} of parts){
  assert(p.length>0&&indices.length>0&&p.every(Number.isFinite)&&indices.every(i=>i<p.length/3),String(key))
  assert(!all.has(key));all.add(key)
  if(kind==='maps'){
   const side=(sides as Record<number,string>)[key]
   assert(side,key+' missing side')
   // The map converter rotates MNI x into negative world z.
   if(side!=='Both'){
    let z=0
    for(let i=2;i<p.length;i+=3)z+=p[i]
    assert.equal(side,z>0?'Left':'Right','side '+key)
   }
  }
 }
}
const illustrated=unpack(Uint8Array.from(gunzipSync(readFileSync('public/models/illustrations.gz'))).buffer)
const unique=new Set<number>()
for(const {key,p,indices} of illustrated){
 assert(!unique.has(key)&&all.has(key));unique.add(key)
 assert(p.length>0&&indices.length>0&&p.every(Number.isFinite)&&indices.every(i=>i<p.length/3),String(key))
 const original=bounds.get(key)!,drawn=extents(p)
 assert.equal(Math.sign(drawn[0][2]+drawn[1][2]),Math.sign(original[0][2]+original[1][2]))
 for(let i=0;i<2;i++)for(let j=0;j<3;j++)assert(Math.abs(original[i][j]-drawn[i][j])<4,'outline drift '+key)
}
assert.equal(unique.size,44)
const overlays=gunzipSync(readFileSync('public/models/cortex.gz'))
const painted=new Set<number>(),parcels=new Set<string>()
let offset=0
while(offset<overlays.length){
 const family=overlays.readUInt32LE(offset),gyrus=overlays.readUInt32LE(offset+4),count=overlays.readUInt32LE(offset+8)
 const parcel=family+'-'+gyrus
 assert(!parcels.has(parcel));parcels.add(parcel)
 assert(gyrus>=1000&&gyrus<=2035)
 assert.equal(count,sizes.get(gyrus))
 offset+=12
 for(let i=0;i<count;i++){
  const label=overlays[offset++],weight=overlays[offset++]
  assert(weight>0)
  if(!label)continue
  const key=family+label
  assert.equal((sides as Record<number,string>)[key],gyrus<2000?'Left':'Right','cortex side '+key)
  painted.add(key)
 }
}
assert.equal(offset,overlays.length)
assert.deepEqual(painted,new Set([...all].filter(k=>corticalFamily([k]))))
console.log(painted.size,'cortical fields by side,',unique.size,'lofted study models')
assert.deepEqual(new Set(entries.flatMap(e=>e.ids.filter(k=>k>=40000))),new Set([...all].filter(k=>k>=40000)),'Every map surface must be reachable')
const errors=[...missing]
for(const entry of entries){
 const {id,figs,refs,ids,links,damage}=entry
 for(const fid of figs)if(!plates[fid]||!existsSync('public'+plates[fid].file))errors.push(id+' plate '+fid)
 for(const ref of refs)if(!references[ref])errors.push(id+' ref '+ref)
 for(const num of ids)if(!all.has(num))errors.push(id+' mesh '+num)
 if(!links.length||!damage||links.some(link=>!link.detail||link.id===entry.id))errors.push(id+' text')
}
assert.equal(gunzipSync(readFileSync('public/models/slices.gz')).length,148*190*200*3)
assert.deepEqual(errors,[])
console.log(entries.length,'entries,',Object.keys(plates).length,'figures,',entries.reduce((a,x)=>a+x.links.length,0)/2,'relationships')
import {notes,captions,relationshipNotes} from '../src/mappedData.ts'
import {pathways} from '../src/pathways.ts'
function checkRows(data:string,count:number,expected:string[]){
 const rows=data.trim().split('\n').map(l=>l.split('|'))
 for(const row of rows)assert(row.length===count&&row.every(s=>s.trim().length),row[0])
 assert.deepEqual(rows.map(r=>r[0]).sort(),expected.sort())
}
checkRows(notes,9,entries.map(e=>e.id))
checkRows(captions,3,Object.keys(plates))
const pairs=entries.flatMap(e=>e.links.filter(link=>link.pair===e.id+'.'+link.id).map(link=>link.pair))
checkRows(relationshipNotes,3,pairs)
assert.equal(pairs.length,new Set(pairs).size)
for(const entry of entries){
 for(const link of entry.links){
  assert(entries.some(other=>other.id===link.id&&other.links.some(reverse=>
   reverse.id===entry.id&&reverse.pair===link.pair&&reverse.detail===link.detail)),link.pair)
 }
}
console.log(pairs.length,'relationships verified in both directions and all three languages')
for(const row of pathways){
 assert(plates[row[4]])
 for(const key of row[3].split(' '))assert(byId[key],key+' missing pathway step')
}
console.log('All languages and pathways are complete.')

import {byId,collections,groups,regionViews,membersByMesh,memberColor} from '../src/atlas.ts'
assert.deepEqual(collections.map(e=>e.group).sort(),groups.map(g=>g.id).sort())
let branches=0
for(const entry of [...collections,...Object.values(regionViews)]){
 const members=entry.members!
 assert.equal(members.length,new Set(members).size, entry.id+' repeated member')
 const map=membersByMesh(entry)
 const meshIds=[...entry.ids,...(entry.extra??[])]
 assert.deepEqual(new Set(meshIds),new Set(map.keys()),entry.id+' meshes')
 for(const id of meshIds){
  assert(all.has(id),entry.id+' missing mesh '+id)
  assert(members.includes(map.get(id)!.id),entry.id+' invalid pick target '+id)
 }
 for(const id of members)assert(byId[id]&&memberColor(entry,id),entry.id+' label '+id)
 for(const fig of entry.figs)assert(plates[fig],entry.id+' missing figure '+fig)
 for(const ref of entry.refs)assert(references[ref],entry.id+' missing ref '+ref)
 for(const id of entry.pins??[])assert(members.includes(id)&&entry.ids.some(k=>map.get(k)?.id===id),entry.id+' misplaced pin '+id)
 if(entry.id.startsWith('regions-')){
  const parentId=entry.id.slice(8)
  const ids=members.flatMap(id=>byId[id].ids)
  assert.equal(new Set(ids).size,ids.length,parentId+' regions overlap')
  assert.deepEqual(new Set(ids),new Set(byId[parentId].ids),parentId+' incomplete regional partition')
  branches+=members.length
 }else assert.equal(entry.overview?.length,3,entry.id+' translations')
}
console.log(collections.length,'collections,',Object.keys(regionViews).length,'regional views,',branches,'mapped subdivisions')
import {landmarks,byPart} from '../src/landmarks.ts'
assert.equal(landmarks.length,byPart.size)
for(const part of landmarks){
 assert(byId[part.parent]&&references[part.ref],part.key)
 assert(part.notes.length===3&&part.names.every(Boolean)&&part.notes.every(Boolean),part.key)
}
console.log(landmarks.length,'searchable landmarks with regional boundaries')

import {lookup,sideRequested,intent} from '../src/search.ts'
import {synonyms} from '../src/terms.ts'
import {otherMaps,landmarkMaps} from '../src/discovery.ts'
import {upgraded} from '../src/landmarks.ts'
for(const item of [...entries,...collections]){
 for(const id of otherMaps(item.id))assert(byId[id]&&id!==item.id,id+' invalid alternative map')
}
for(const [part,map] of Object.entries(landmarkMaps))assert(byPart.has(part)&&byId[map],part)
for(const [part,id] of upgraded)assert(!byPart.has(part)&&byId[id],id)
for(const id of Object.keys(synonyms))assert(byId[id]||id.startsWith('part-')&&byPart.has(id.slice(5))||id.startsWith('path-')&&pathways[+id.slice(5)],id)
const queries:Record<string,string>={
 'direct pathway':'path-8','indirect pathway':'path-6','hyperdirect pathway':'path-9','CNS':'path-10',
 'motorcortex whole':'motor','primary and secondary motor cortex':'motor','brain areas':'group-gyri',
 'sleep wake cycle':'hypothalamus','baroreflex':'solitary','deep cerebellar nuclei':'cbnuclei',
 'association areas':'associationcortex','facial nerve nuclei':'facn','reticular formation':'reticular','pons nuclei':'pontinefields',
 motorcortex:'motor',Motorkortex:'motor','motro cortex':'motor','kora ruchowa':'motor',
 'primary motor cortex':'primarymotor','secondary motor cortex':'secondarymotor','right dorsal premotor cortex':'pmd',SMA:'smaproper',
 M1:'primarymotor','MCA M1':'m1',S1:'s1c',A1:'a1c',V1:'jv1',VPL:'vpl','CN VII':'facial','cranial nerve 10':'vagus',
 'motor cortex damage':'motor','uszkodzenie wzgórza':'thalamus','parts of the thalamus':'thalamus',Zwischenhirn:'group-thal',
 'somatosensorycortex':'sensory',sensorimotor:'sensorimotor','sensory cortex':'sensory',Hörkortex:'auditory',Sehrinde:'visual',
 'Pole Brodmanna 44':'ba44','Brodmann area 4':'ba4','BA4a':'ba4a',PFC:'prefrontal',DLPFC:'dorsolateral',
 'Broca area':'speech','speech':'language',memory:'memorycircuit','amygdala nuclei':'amygfields',
 'basal ganglia':'group-basal','dorsal striatum':'dorsalstriatum','blood vessels':'group-arteries','hippocampal formation':'hipfields',
 'Miejsce sinawe':'lc','CA1':'ca1','pętla Meyera':'opticradiation','capsula interna':'internalcapsule','visual system':'visualprojection',
 'auditory system':'auditoryprojection','olfactory cortex':'piriform','gustatory cortex':'taste','motor pathway':'path-0'
}
for(const [q,expected] of Object.entries(queries)){
 const hit=lookup(q)[0]?.target
 assert(hit,q)
 assert.equal('id' in hit?hit.id:'key' in hit?hit.key:'path' in hit?'path-'+hit.path:hit.figure,expected,q)
}
assert.equal(sideRequested('rechte Sehrinde'),'Right')
assert.equal(sideRequested('lewy hipokamp'),'Left')
assert.equal(intent('motor cortex damage'),'clinical')
assert.equal(intent('thalamus connections'),'links')
assert.equal(intent('subdivisions of the cerebellum'),'regions')
assert(!lookup('CN VII').some(h=>h.target===byId.vestibulocochlear))
assert(!lookup('BA 4').some(h=>h.target===byId.ba44))
console.log(Object.keys(queries).length,'search rankings verified plus side, tab and number handling')
