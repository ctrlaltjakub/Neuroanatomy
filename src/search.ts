import {byId,collections,entries,parents,regionViews,plates,type Entry} from './atlas.ts'
import {aliases,areas} from './regions.ts'
import {landmarks,type Landmark} from './landmarks.ts'
import {noteMap,groupMap,relationshipMap,figureMap} from './lang.ts'
import {pathways} from './pathways.ts'
import {synonyms} from './terms.ts'

export type Target=Entry|Landmark|{path:number}|{figure:string}
export type SearchHit={target:Target,score:number,hint:string,field:string}
type Field={label:string,norm:string,compact:string,importance:number}
type Doc={target:Target,fields:Field[],body:{name:string,text:string,compact:string}[],tokens:string,priority:number}
const index:Doc[]=[]
const cn='olfactory optic oculomotor trochlear trigeminal abducens facial vestibulocochlear glossopharyngeal vagus accessory hypoglossal'.split(' ')
const roman='I II III IV V VI VII VIII IX X XI XII'.split(' ')

export const normalize=(text:string)=>text.toLowerCase().normalize('NFD')
 .replace(/[\u0300-\u036f]/g,'').replaceAll('ł','l').replaceAll('ß','ss')
 .replace(/['’]s\b/g,'').replace(/['’]/g,'').replaceAll('kortex','cortex')
 .replace(/[^a-z0-9]+/g,' ')
 .replace(/\b(?:(?:pole *)?brodmann(?:s|a)? *(?:area|areal|feld)?|b a|area|areal|pole|ba) *(?=\d)/g,'ba ')
 .replace(/\b(?:cranial *nerve|nervus cranialis|hirnnerv|nerw czaszkowy|cn) *(?=\d+\b|[ivx]+\b)/g,'cn ')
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
 const text=Object.entries(body).map(([name,arr])=>{
  const text=normalize(arr.join(' '))
  return {name,text,compact:joined(text)}
 })
 index.push({target,fields:f,body:text,priority,tokens:f.map(x=>x.norm).join(' ')})
}
function* build(){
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
  yield
 }
 for(const p of landmarks){
  const acronyms=p.aliases.split(' ').filter(x=>/^[A-Z]{2,6}\d?$/.test(x)).join('|')
  register(p,[[p.names.join('|'),0],[synonyms['part-'+p.key],1],[acronyms,2],[p.aliases,5]],{overview:p.notes},.52)
 }
 pathways.forEach((p,path)=>register({path},[[p.slice(0,3).join('|'),0],[synonyms['path-'+path],1]],{overview:p.slice(5)},.18))
 for(const [figure,p] of Object.entries(plates))register({figure},[[p.title,0],[figureMap[figure].join('|'),0],['Gray '+figure,3]],{overview:[p.author]},.4)
}
// Prepare articles incrementally without forcing a large indexing pass during
// the first keystroke. A search can finish the same iterator synchronously.
const pending=build()
let ready=false
export function prepareSearch(){
 const until=performance.now()+5
 while(!ready&&performance.now()<until)ready=Boolean(pending.next().done)
 if(!ready){
  const timer=setTimeout(prepareSearch,16)
  return ()=>clearTimeout(timer)
 }
}
export function sideRequested(query:string){
 const q=normalize(query)
 const left=/\b(?:left|lewy|lewa|lewe|lewego|lewej|links|linke[rns]?)\b/.test(q)
 const right=/\b(?:right|prawy|prawa|prawe|prawego|prawej|rechts|rechte[rns]?)\b/.test(q)
 return left===right?'Both':left?'Left':'Right'
}
// Recognize study questions independently of the vocabulary of each entry.
export function intent(query:string){
 const q=normalize(query)
 if(/\b(?:damage|damaged|clinical|lesion|lesions|symptoms|injury|uszkodzeni[aeu]|objawy|lasion|schadigung|symptome)\b/.test(q))return 'clinical'
 if(/\b(?:connections|connected to|polaczenia|verbindungen)\b/.test(q))return 'links'
 if(/\b(?:subdivisions|subregions|parts?|divisions|teile|unterteilung|podzial|czesci)\b/.test(q))return 'regions'
 return 'overview'
}
const topic=(q:string)=>q
 .replace(/\b(?:left|right|bilateral|lewy|lewa|lewe|lewego|lewej|prawy|prawa|prawe|prawego|prawej|links|rechts|linke[rns]?|rechte[rns]?)\b/g,' ')
 .replace(/\b(?:show me|show|find|view|how does|what does|what is|where is|how to|in 3d|3d|anatomy of|the|as a whole|whole|entire|all of|primary and secondary|primary secondary|pokaz|zeige)\b/g,' ')
 .replace(/\b(?:damage to|damage|damaged|clinical|lesions?|symptoms|injury|uszkodzeni[aeu]|objawy|lasion|schadigung|symptome|connections|connected to|polaczenia|verbindungen|subdivisions|subregions|parts?|divisions|teile|unterteilung|podzial|czesci|functions?|funkcj[ae]|funktionen|funktion)\b/g,' ')
 .trim().replace(/ +/g,' ').replace(/^(?:of|von|des|der|in|after|to) | (?:of|do|does)$/g,'')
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
 const raw=normalize(query)
 const q=topic(raw)||raw
 const requested=joined(raw)
 if(!q)return []
 while(!ready)ready=Boolean(pending.next().done)
 const compact=joined(q)
 const isCode=/^(?:cn(?:[ivx]+|[0-9]+)|ba[0-9]+[a-z]?)$/.test(compact)
 const words=meaningful(q)
 const parts=words.length?words:q.split(' ')
 const wordMatch=(text:string)=>parts.every(w=>w.length<=3||/\d/.test(w)?(' '+text+' ').includes(' '+w+' '):text.includes(w))
 const hits:SearchHit[]=[]
 const relatives=new Map<string,number>()
 const include=(id:string,score:number)=>relatives.set(id,Math.min(relatives.get(id)??Infinity,score))
 for(const doc of index){
  let score=Infinity,hint='',field='name'
  for(const f of doc.fields){
   const {norm,compact:s,importance:r}=f
   const gap=(s.length-compact.length)/Math.max(s.length,1)
   let rank=Infinity
   if(s===requested)rank=r*.4+(raw===norm?0:.01)-(q!==raw?1:0)
   else if(s===compact)rank=r*.4+.04
   else if(isCode){
    if((' '+norm+' ').includes(' '+q+' '))rank=4+gap+r*.19
    else if(compact.startsWith('ba')&&s.startsWith(compact)&&/^[a-z]$/.test(s.slice(compact.length)))rank=3+gap+r*.22
   }
   else if(norm.startsWith(q+' ')||s.startsWith(compact))rank=3+gap+r*.22
   else if(compact.length>=2&&(' '+norm+' ').includes(' '+q+' '))rank=4+gap+r*.19
   else if(compact.length>=3&&s.includes(compact))rank=6+gap+r*.2
   else if(parts.length>1&&wordMatch(norm))rank=7+r*.1
   if(rank<score){score=rank;hint=f.label}
  }
  if(!isCode&&score===Infinity&&words.length>1&&wordMatch(doc.tokens))score=8
  if(!isCode&&score===Infinity&&compact.length>=3){
   for(const {name,text,compact:body} of doc.body){
    if(wordMatch(text)||compact.length>5&&body.includes(compact)){
     score=({function:12,clinical:13,overview:14,links:16,parent:17} as Record<string,number>)[name]
     field=name;break
    }
    if(words.length>1&&wordMatch(doc.tokens+' '+text)){score=18;field=name;break}
   }
  }
  if(!Number.isFinite(score))continue
  if('id' in doc.target){
   const {id,members}=doc.target
   if(members&&score<6)for(const m of members)include(m,score<2?10:15)
   if(score<2&&!members){
    for(const child of regionViews[id]?.members??[])include(child,2.4)
    for(const parent of parents[id]??[])include(parent,5.8)
   }
   if(id===compact&&isCode&&compact.startsWith('ba'))score-=.05
  }
  hits.push({target:doc.target,score:score+doc.priority,hint,field})
 }
 if(compact.length>=5&&!hits.some(h=>h.score<3)){
  for(const doc of index){
   const near=doc.fields.find(f=>f.importance<5&&close(compact,f.compact,compact.length>6?2:1))
   if(near)hits.push({target:doc.target,score:9+doc.priority,field:'similar',hint:near.label})
  }
 }
 for(const [id,score] of relatives)hits.push({target:byId[id],score,field:'parent',hint:''})
 const seen=new Set<Target>()
 return hits.sort((a,b)=>a.score-b.score).filter(h=>{if(seen.has(h.target))return false;seen.add(h.target);return true})
}
