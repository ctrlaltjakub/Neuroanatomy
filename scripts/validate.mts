import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {entries,plates,references,missing} from '../src/atlas.ts'
import {unpack} from '../src/geometry.ts'
const all=new Set<number>()
for(const kind of ['brain','systems']){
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
import {notes,captions} from '../src/locales.ts'
import {pathways} from '../src/pathways.ts'
function checkRows(data:string,count:number,expected:string[]){
 const rows=data.trim().split('\n').map(l=>l.split('|'))
 for(const row of rows)assert(row.length===count&&row.every(s=>s.trim().length),row[0])
 assert.deepEqual(rows.map(r=>r[0]).sort(),expected.sort())
}
checkRows(notes,9,entries.map(e=>e.id))
checkRows(captions,3,Object.keys(plates))
for(const row of pathways){
 assert(plates[row[4]])
 for(const key of row[3].split(' '))assert(entries.some(e=>e.id===key))
}
console.log('All languages and pathways are complete.')
