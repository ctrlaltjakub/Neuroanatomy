import { raw } from './entries.ts'
import figures from './figures.json' with {type:'json'}
import sources from './references.json' with {type:'json'}
export const plates:Record<string,{title:string,author:string,license:string,url:string,file:string}>=figures
export const references:Record<string,{title:string,author:string,url:string}>=sources
export interface Entry {
 members?:string[];overview?:string[];pins?:string[];extra?:number[]
 id:string; name:string; alt:string; group:string; ids:number[]; text:string; tasks:string[]; links:{id:string,pair:string,detail:string,source?:string}[]; damage:string; figs:string[]; refs:string[]; color:string
}
export interface Group { id:string;name:string;color:string;items:Entry[]; refs:string[] }
export const groups:Group[]=[], byId:Record<string,Entry>={}, byGroup:Record<string,Group>={}
export const palette:Record<string,string>={frontal:'#ef8277',parietal:'#efb954',temporal:'#55bcb1',occipital:'#a88ad6',insula:'#e89764',limbic:'#d984aa',cerebellum:'#729fda',stem:'#d2a473',cwm:'#eee3cd'}
export function ids(spec:string) {
 return spec.trim().split(/ +/).flatMap(word=>{
  const [,type,first,last]=word.match(/^([zcva]?)(\d+)(?:-(\d+))?$/)!
  const values=Array.from({length:Number(last??first)-Number(first)+1},(_,i)=>Number(first)+i)
  return values.flatMap(n=>type==='c'?[n+1000,n+2000]:[n+(type==='z'?10000:type==='v'?20000:0)])
 })
}
const order=['frontal','parietal','temporal','occipital','insula','limbic','stem','cerebellum','cwm']
const edges:[string,string,string][]=[]
for(const line of raw.trim().split('\n')){
 if(!line)continue
 const [id,name,alt,spec,text,fun,links,damage,figs,refs]=line.split('|')
 if(id.startsWith('#')){
  const group={id:id.slice(1),name,refs:alt.split(' '),color:spec,items:[]}
  groups.push(group)
  byGroup[group.id]=group
  continue
 }
 const group=groups.at(-1)!
 const entry:Entry={id,name,alt,group:group.id,ids:ids(spec),text,tasks:fun.split('/'),links:[],damage,figs:figs.split(' '),refs:[...new Set((refs+' '+group.refs.join(' ')).trim().split(/ +/))],color:palette[id]??group.color}
 if(byId[id])throw Error('Duplicate '+id)
 byId[id]=entry
 group.items.push(entry)
 for(const link of links.split('/')){
  const [target,...rest]=link.split(':')
  edges.push([id,target,rest.join(':')])
 }
}
export const missing:string[]=[]
for(const [a,b,detail] of edges){
 if(!byId[b]){missing.push(a+' to '+b);continue}
 const pair=a+'.'+b
 byId[a].links.push({id:b,pair,detail})
 byId[b].links.push({id:a,pair,detail})
}
export const entries=Object.values(byId)
export const meshEntry=new Map<number,Entry>()
for (const item of entries.slice().sort((a,b)=>b.ids.length-a.ids.length))for(const id of item.ids)meshEntry.set(id,item)
export const surface=new Map<number,Entry>()
for (const key of order)for(const id of byId[key].ids)if(!surface.has(id))surface.set(id,byId[key])
surface.set(1017,byId.paracentral)
surface.set(2017,byId.paracentral)
export const findEntries=(term:string)=>{
 const q=term.trim().toLowerCase()
 if(!q)return entries
 const score=(e:Entry)=>e.name.toLowerCase().startsWith(q)?1:(e.name+' '+e.alt).toLowerCase().includes(q)?2:byGroup[e.group].name.toLowerCase().includes(q)?3:[e.text,e.damage,...e.tasks].join(' ').toLowerCase().includes(q)?4:5
 return entries.filter(e=>score(e)<5).sort((a,b)=>score(a)-score(b))
}
export async function binary(file:string){
 const response=await fetch('/models/'+file+'.gz'+(file==='systems'?'?v=2':''))
 if(!response.ok||!response.body)throw Error('Could not load '+file)
 const bytes=await response.arrayBuffer()
 if(new Uint8Array(bytes)[0]!==31)return bytes
 return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}

import {groupNotes} from './groups.ts'
export const collections:Entry[]=[]
export const groupColors=['#ed8278','#e7b052','#599fd8','#42b9a2','#ac8cda','#cf7ba8','#65b8d5','#b8ba67','#d18951','#8b8cdc','#65946a','#bb7771','#aa9976']
export const collectionId=(g:string)=>'group-'+g
export const collectionOf=(e:Entry)=>byId[collectionId(e.group)]
export const isCollection=(e:Entry)=>Boolean(e.members)
export const memberColor=(item:Entry,id:string)=>{
 if(item.id==='group-thal'){
  const colors:Record<string,string>={thalamus:'#ed8278',hypothalamus:'#a889d7',pituitary:'#58bcd7',stn:'#389d8c',mammillary:'#dca746',pineal:'#cf6e9d',stalk:'#778cd0'}
  return colors[id]??colors[parents[id]?.[0]]??'#9a9bb7'
 }
 return palette[id]??groupColors[Math.max(0,item.members?.indexOf(id)??0)%groupColors.length]
}
export const citKeys='putamen caudate accumbens exa gpe gpi snc red snr pbp vta vpall habenula hypothalamus mammillary stn'.split(' ')
export const citIds=(id:string)=>{const index=citKeys.indexOf(id);return index<0?[]:[30002+2*index,30003+2*index]}
export function membersByMesh(item:Entry) {
 const result=new Map<number,Entry>()
 if(item.group==='subcortex'){
  for(const id of citKeys)for(const k of citIds(id))result.set(k,byId[id])
  return result
 }
 for(const m of (item.members??[]).map(id=>byId[id]).sort((a,b)=>b.ids.length-a.ids.length)){
   for(const k of m.ids)result.set(k,m)
 }
 if(item.group==='arteries'){
  for(const id of ['ica','aca','mca','pcom','acom','pca','basilar','ophthalmic'])
   for(const k of byId[id].ids)result.set(k,byId[id])
 }
 if(item.group==='cerebellar'){
  for(const id of ['cbant','cbpost','vermis','nodulus'])for(const k of byId[id].ids)result.set(k,byId[id])
 }
 if(item.group==='cn'){result.delete(77);result.delete(215);result.set(10389,byId.optic);result.set(10415,byId.optic)}
 if(item.group==='thal'){
  // Keep the thalamus and hypothalamus recognizable as units in the overview.
  for(const id of ['thalamus','hypothalamus','mammillary'])for(const key of byId[id].ids)result.set(key,byId[id])
  for(const key of byId.pituitary.ids)result.set(key,byId.pituitary)
 }
 if(item.id==='group-lobes')for(const [k,e] of surface)if(e.group==='lobes')result.set(k,e)
 return result
}
for(const row of groupNotes.trim().split('\n')){
 const [g,alt,pins,plates,en,pl,de]=row.split('|')
 const grp=byGroup[g]
 const members=g==='subcortex'?citKeys:grp.items.map(e=>e.id)
 if(g==='thal')members.push('stn','mammillary')
 const links=members.flatMap(id=>byId[id].links.filter(l=>!members.includes(l.id)).map(l=>({...l,source:id})))
 const entry:Entry={id:collectionId(g),name:grp.name,group:g,color:grp.color,alt,overview:[en,pl,de],text:en,tasks:[],links,damage:'',figs:plates.split(' '),refs:[...grp.refs,...(g==='thal'?['tha','s401']:[])],members,pins:pins.split(' '),ids:[]}
 const keys=[...membersByMesh(entry).keys()]
 const primary=keys.filter(k=>k<10000)
 entry.ids=primary.length?primary:keys
 if(primary.length&&keys.length!==primary.length)entry.extra=keys.filter(k=>k>=10000)
 collections.push(entry)
 byId[entry.id]=entry
}

import {regionRows,regionPins,areas} from './regions.ts'
export const regionViews:Record<string,Entry>={}
export const parents:Record<string,string[]>={}
for(const [id,row] of Object.entries(regionRows)){
 const base=byId[id]
 const members=row.split(' ')
 regionViews[id]={...base,id:'regions-'+id,group:'regions',members,pins:(regionPins[id]??row).split(' ')}
 for(const key of members)(parents[key]??=[]).push(id)
 if(members.some(key=>areas[key]))base.refs=[...new Set([...base.refs,'brodmann-areas'])]
}
