import { raw } from './entries.ts'
import figures from './figures.json' with {type:'json'}
import sources from './references.json' with {type:'json'}
export const plates:Record<string,{title:string,author:string,license:string,url:string,file:string}>=figures
export const references:Record<string,{title:string,author:string,url:string}>=sources
export interface Entry {
 id:string; name:string; alt:string; group:string; ids:number[]; text:string; tasks:string[]; links:{id:string,detail:string}[]; damage:string; figs:string[]; refs:string[]; color:string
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
 byId[a].links.push({id:b,detail})
 byId[b].links.push({id:a,detail})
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
 const response=await fetch('/models/'+file+'.gz')
 if(!response.ok||!response.body)throw Error('Could not load '+file)
 const bytes=await response.arrayBuffer()
 if(new Uint8Array(bytes)[0]!==31)return bytes
 return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
