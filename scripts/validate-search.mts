import assert from 'node:assert/strict'
import {entries,collections} from '../src/atlas.ts'
import {noteMap,groupMap} from '../src/lang.ts'
import {lookup} from '../src/search.ts'
import {landmarks} from '../src/landmarks.ts'

// Duplicate names can denote a group and its main article, or the same area
// in two different source atlases. Require all versions to be easy to find.
let count=0
for(const x of [...collections,...entries,...landmarks]){
 const names='names' in x?x.names:[x.name,...(x.members?groupMap[x.group]:noteMap[x.id]).slice(0,2)]
 for(const name of new Set(names)){
  assert(lookup(name).slice(0,3).some(h=>h.target===x),name+' missing in the first three results for '+('id' in x?x.id:x.key))
  count++
 }
}
console.log(count,'localized structure, group and landmark names verified')
