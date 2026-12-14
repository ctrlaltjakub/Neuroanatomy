import {FBXLoader} from 'three/examples/jsm/loaders/FBXLoader.js'
import {Box3} from 'three'
import fs from 'node:fs'
const f=process.argv[2]
const data=fs.readFileSync(f)
const scene= new FBXLoader().parse(data.buffer.slice(data.byteOffset, data.byteOffset+data.byteLength),'')
scene.updateMatrixWorld()
let i=0
fs.mkdirSync(f+'.meshes',{recursive:true})
scene.traverse(o=>{
 if(!o.isMesh)return
 o.geometry=o.geometry.clone().applyMatrix4(o.matrixWorld)
 const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry
 geo.computeBoundingBox()
 const coords=geo.getAttribute('position').array
 const b=geo.boundingBox
 console.log([i,o.name,o.parent.name,coords.length/9,...b.min,...b.max].join('\t'))
 fs.writeFileSync(f+'.meshes/'+(i++)+'.bin',coords)
})
