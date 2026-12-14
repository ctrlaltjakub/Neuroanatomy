import {byId,collections,entries,plates,type Entry} from './atlas.ts'
import {aliases,areas} from './regions.ts'
import {landmarks,type Landmark} from './landmarks.ts'
import {noteMap,groupMap,relationshipMap,figureMap} from './lang.ts'
import {pathways} from './pathways.ts'
import {synonyms} from './terms.ts'

export type Target=Entry|Landmark|{path:number}|{figure:string}
export type SearchHit={target:Target,score:number,hint:string,field:string}
type Field={label:string,norm:string,compact:string,importance:number}
type Doc={target:Target,fields:Field[],body:Record<string,string>,tokens:string,priority:number}
const index:Doc[]=[]
const cn='olfactory optic oculomotor trochlear trigeminal abducens facial vestibulocochlear glossopharyngeal vagus accessory hypoglossal'.split(' ')
const roman='I II III IV V VI VII VIII IX X XI XII'.split(' ')

export const normalize=(text:string)=>text.toLowerCase().normalize('NFD')
 .replace(/[\u0300-\u036f]/g,'').replaceAll('ł','l').replaceAll('ß','ss')
 .replace(/['’]s\b/g,'').replace(/['’]/g,'').replaceAll('kortex','cortex')
 .replace(/[^a-z0-9]+/g,' ')
 .replace(/\b(?:brodmann(?:s)?(?: area| areal| feld)?|b a|area|areal|pole|ba) *(?=\d)/g,'ba ')
 .replace(/\b(?:cranial nerve|nervus cranialis|hirnnerv|nerw czaszkowy|cn) *(?=[0-9ivx])/g,'cn ')
 .replace(/\s+/g,' ').trim()
const joined=(s:string)=>s.replaceAll(' ','')
const meaningful=(s:string)=>s.split(' ').filter(x=>!['the','of','a','an','and','der','des','die','und','for','to','in','im','von','w','z','i','area','areas','show','find','where','is'].includes(x))
const fields=(list:[string|undefined,number][])=>{
 const used=new Set<string>()
 return list.flatMap(([str,importance])=>(str??'').split(/[·|]/).flatMap(term=>{
  const label=term.trim(),norm=normalize(label),compact=joined(norm)
  if(!compact||used.has(compact))return []
  used.add(compact)
  return [{label,norm,compact,importance}]
 }))
}
function register(target:Target,keys:[string|undefined,number][],body:Record<string,string[]>,priority=0){
 const f=fields(keys)
 const text=Object.fromEntries(Object.entries(body).map(([k,arr])=>[k,normalize(arr.join(' '))]))
 index.push({target,fields:f,body:text,priority,tokens:f.map(x=>x.norm).join(' ')})
}
const build=()=>{
 for(const item of [...collections,...entries]){
  const {name,id,alt,members,group,tasks,links,damage}=item
  const local=members?groupMap[group]:noteMap[id]
  const n=cn.indexOf(id)
  const nerves=n>=0?['CN '+(n+1),'CN '+roman[n],roman[n]+' cranial nerve','cranial nerve '+(n+1),(n+1)+'. Hirnnerv',roman[n]+' nerw czaszkowy'].join('|'):''
  const brodmann=areas[id]?.match(/BA [0-9, ]+/)?.[0].match(/\d+/g)?.map(a=>'BA '+a).join('|')
  const core:[string|undefined,number][]=[[name,0],[local[0],0],[local[1],0],[synonyms[id],1],[alt,2],[nerves,2],[areas[id],3],[brodmann,3],[aliases[id],5]]
  // Keep the search vocabulary independent of the current UI language.
  register(item,core,members?{overview:item.overview!}:{
   function:[...tasks,local[3],local[6]],overview:[item.text,local[2],local[5]],
   clinical:[damage,local[4],local[7]],
   links:links.flatMap(l=>[l.detail,...relationshipMap[l.pair]]),
   parent:[byId['group-'+group].name,...groupMap[group]]
  },members?-.02:0)
 }
 for(const p of landmarks){
  const acronyms=p.aliases.split(' ').filter(x=>/^[A-Z]{2,6}\d?$/.test(x)).join('|')
  register(p,[[p.names.join('|'),0],[synonyms['part-'+p.key],1],[acronyms,2],[p.aliases,5]],{overview:p.notes},.08)
 }
 pathways.forEach((p,path)=>register({path},[[p.slice(0,3).join('|'),0],[synonyms['path-'+path],1]],{overview:p.slice(5)},.18))
 for(const [figure,p] of Object.entries(plates))register({figure},[[p.title,0],[figureMap[figure].join('|'),0],['Gray '+figure,3]],{overview:[p.author]},.4)
}
// A bounded edit distance with adjacent transpositions. Keep short medical
// abbreviations and numbered fields exact to avoid changing their meaning.
function close(a:string,b:string,n:number){
 if(Math.abs(a.length-b.length)>n||a.length<5||/\d/.test(a+b))return false
 let prev=Array.from({length:b.length+1},(_,i)=>i),older=prev
 for(let i=1;i<=a.length;i++){
  const row=[i]
  let best=i
  for(let j=1;j<=b.length;j++){
   let x=Math.min(prev[j]+1,row[j-1]+1,prev[j-1]+Number(a[i-1]!==b[j-1]))
   if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])x=Math.min(x,older[j-2]+1)
   best=Math.min(x,best);row.push(x)
  }
  if(best>n)return false
  older=prev;prev=row
 }
 return prev[b.length]<=n
}
export function lookup(query:string):SearchHit[]{
 const q=normalize(query).replace(/\b(?:left|right|bilateral|lewy|lewa|lewe|links|rechts|linker|rechter|linke|rechte)\b/g,' ').trim().replace(/ +/g,' ')
 if(!q)return []
 if(!index.length)build()
 const compact=joined(q)
 const words=meaningful(q)
 const parts=words.length?words:q.split(' ')
 const wordMatch=(text:string)=>parts.every(w=>w.length<=2?(' '+text+' ').includes(' '+w+' '):text.includes(w))
 const hits:SearchHit[]=[]
 const groups=new Set<string>()
 for(const doc of index){
  let score=Infinity,hint='',field='name'
  for(const f of doc.fields){
   const {norm,compact:s,importance:r}=f
   const gap=(s.length-compact.length)/Math.max(s.length,1)
   let rank=Infinity
   if(s===compact)rank=r*.4
   else if(norm.startsWith(q+' ')||s.startsWith(compact)&&compact.length>1)rank=3+gap+r*.22
   else if(compact.length>=2&&(' '+norm+' ').includes(' '+q+' '))rank=4+gap+r*.19
   else if(compact.length>=3&&s.includes(compact))rank=6+gap+r*.2
   else if(parts.length>1&&wordMatch(norm))rank=7+r*.1
   if(rank<score){score=rank;hint=f.label}
  }
  if(score===Infinity&&words.length>1&&wordMatch(doc.tokens))score=8
  if(score===Infinity&&compact.length>=3){
   for(const [name,text] of Object.entries(doc.body)){
    if(text.includes(q)||wordMatch(text)||compact.length>5&&joined(text).includes(compact)){
     score=({function:12,clinical:13,overview:14,links:16,parent:17} as Record<string,number>)[name]
     field=name;break
    }
    if(words.length>1&&wordMatch(doc.tokens+' '+text)){score=18;field=name;break}
   }
  }
  if(!Number.isFinite(score))continue
  if('members' in doc.target&&doc.target.members&&score<6)for(const m of doc.target.members)groups.add(m)
  hits.push({target:doc.target,score:score+doc.priority,hint,field})
 }
 if(compact.length>=5&&!hits.some(h=>h.score<3)){
  for(const doc of index){
   const near=doc.fields.find(f=>f.importance<5&&close(compact,f.compact,compact.length>8?2:1))
   if(near)hits.push({target:doc.target,score:9+doc.priority,field:'similar',hint:near.label})
  }
 }
 for(const id of groups)hits.push({target:byId[id],score:15,field:'parent',hint:''})
 const seen=new Set<Target>()
 return hits.sort((a,b)=>a.score-b.score).filter(h=>{if(seen.has(h.target))return false;seen.add(h.target);return true})
}
