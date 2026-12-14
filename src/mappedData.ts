import {raw as baseEntries} from './entries.ts'
import {notes as baseNotes,relationshipNotes as baseLinks} from './locales.ts'
export {captions} from './locales.ts'
import {mapGroups,localStudies} from './maps.ts'
// Adapt the multilingual records to the same entry schema as the original atlas.
const entryRow=(a:typeof mapGroups[number]['items'][number])=>[a.id,a.name[0],a.alt,a.spec,a.text[0],a.tasks[0],a.links.map(([id,text])=>id+':'+text[0]).join('/'),a.damage[0],a.figs,a.refs].join('|')
export const mappedEntries=mapGroups.map(g=>[
 ['#'+g.key,g.name[0],g.refs,g.color].join('|'),
 ...g.items.map(entryRow)
].join('\n')).join('\n')
const extra=Object.values(localStudies).flat()
export const localViews=new Set(extra.map(e=>e.id))
const items=[...mapGroups.flatMap(g=>g.items),...extra]
export const mappedNotes=items.map(e=>[e.id,e.name[1],e.name[2],e.text[1],e.tasks[1],e.damage[1],e.text[2],e.tasks[2],e.damage[2]].join('|')).join('\n')
export const mappedLinks=items.flatMap(e=>e.links.map(([id,d])=>[e.id+'.'+id,d[1],d[2]].join('|'))).join('\n')
export const mappedCollections=mapGroups.map(g=>[g.key,g.alt,g.pins,g.figs,...g.summary].join('|')).join('\n')
export const mappedLabels=mapGroups.map(g=>[g.key,g.name[1],g.name[2]].join('|')).join('\n')
const extended=baseEntries.trim().split(/\n(?=#)/).map(block=>{
 const section=block.slice(1,block.indexOf('|'))
 return [block,...(localStudies[section]??[]).map(entryRow)].join('\n')
})
export const raw=[...extended,mappedEntries].join('\n')
export const notes=baseNotes+mappedNotes
export const relationshipNotes=baseLinks+mappedLinks
