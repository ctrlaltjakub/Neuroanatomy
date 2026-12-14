import {raw as baseEntries} from './entries.ts'
import {notes as baseNotes,relationshipNotes as baseLinks} from './locales.ts'
export {captions} from './locales.ts'
import {mapGroups} from './maps.ts'
// Adapt the multilingual records to the same entry schema as the original atlas.
export const mappedEntries=mapGroups.map(g=>[
 ['#'+g.key,g.name[0],g.refs,g.color].join('|'),
 ...g.items.map(a=>[a.id,a.name[0],a.alt,a.spec,a.text[0],a.tasks[0],a.links.map(([id,text])=>id+':'+text[0]).join('/'),a.damage[0],a.figs,a.refs].join('|'))
].join('\n')).join('\n')
const items=mapGroups.flatMap(g=>g.items)
export const mappedNotes=items.map(e=>[e.id,e.name[1],e.name[2],e.text[1],e.tasks[1],e.damage[1],e.text[2],e.tasks[2],e.damage[2]].join('|')).join('\n')
export const mappedLinks=items.flatMap(e=>e.links.map(([id,d])=>[e.id+'.'+id,d[1],d[2]].join('|'))).join('\n')
export const mappedCollections=mapGroups.map(g=>[g.key,g.alt,g.pins,g.figs,...g.summary].join('|')).join('\n')
export const mappedLabels=mapGroups.map(g=>[g.key,g.name[1],g.name[2]].join('|')).join('\n')
export const raw=baseEntries+mappedEntries
export const notes=baseNotes+mappedNotes
export const relationshipNotes=baseLinks+mappedLinks
