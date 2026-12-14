import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {entries,plates,references,missing} from '../src/atlas.ts'
import {unpack} from '../src/geometry.ts'
const all=new Set<number>()
for(const kind of ['brain','systems','subcortex','maps']){
 const buf=gunzipSync(readFileSync('public/models/'+kind+'.gz'))
 const parts=unpack(Uint8Array.from(buf).buffer)
 console.log(kind,parts.length,'surfaces')
 for (const {key,p,indices} of parts){
  assert(p.length>0&&indices.length>0&&p.every(Number.isFinite)&&indices.every(i=>i<p.length/3),String(key))
  assert(!all.has(key));all.add(key)
 }
}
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
import {notes,captions,relationshipNotes} from '../src/locales.ts'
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
 for(const key of row[3].split(' '))assert(entries.some(e=>e.id===key))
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
