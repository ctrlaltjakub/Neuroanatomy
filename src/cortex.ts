import * as T from 'three'
import {computeBoundsTree} from 'three-mesh-bvh'
import {binary} from './atlas.ts'

export function corticalFamily(ids:number[]){
 const bank=Math.floor(ids[0]/1000)*1000
 if(!ids.every(n=>n>bank&&n<bank+1000))return 0
 if(bank===46000||bank===45000||bank===43000)return bank
 if(bank===40000&&ids.every(n=>n<=40006||n>=40013&&n<=40016||n>=40027&&n<=40092||n>=40116&&n<=40121))return bank
 return 0
}
type Bank=Map<number,T.BufferGeometry>
type Sample=number[]
class Patch {
 positions:number[]=[]
 normals:number[]=[]
 shades:number[]=[]
 edge:number[]=[]
 index:number[]=[]
 parents=new Set<number>()
 lookup=new Map<number,number>()
 vertex(v:Sample){
  const [id,x,y,z,nx,ny,nz,ao,edge]=v
  const known=this.lookup.get(id)
  if(known!==undefined)return known
  const i=this.shades.length
  this.positions.push(x,y,z);this.normals.push(nx,ny,nz);this.shades.push(ao);this.edge.push(edge)
  this.lookup.set(id,i)
  return i
 }
 face(a:Sample,b:Sample,c:Sample){
  this.index.push(this.vertex(a),this.vertex(b),this.vertex(c))
 }
 build(){
  const g=new T.BufferGeometry()
  g.setIndex(this.index)
  g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(this.normals,3))
  g.setAttribute('ao',new T.Float32BufferAttribute(this.shades,1))
  g.setAttribute('border',new T.Float32BufferAttribute(this.edge,1))
  g.userData.parents=[...this.parents]
  g.computeBoundingBox()
  computeBoundsTree.call(g)
  return g
 }
}
// Partition the same triangles that form the gyri. Preserve the normals and
// cavity shading of the complete lobe right up to a drawn field boundary.
function paint(g:T.BufferGeometry,labels:Uint8Array,patches:Map<number,Patch>,parent:number){
 const pos=g.getAttribute('position'),normal=g.getAttribute('normal'),ao=g.getAttribute('ao')
 if(labels.length!==pos.count*2)throw Error('Mismatched cortical surface')
 const tris=g.index!.array
 const get=(i:number)=>labels[i*2]
 const samples=Array.from({length:pos.count},(_,i)=>[i,pos.getX(i),pos.getY(i),pos.getZ(i),normal.getX(i),normal.getY(i),normal.getZ(i),ao.getX(i),1])
 let serial=samples.length
 const edges=new Map<number,Sample>()
 const split=(a:number,b:number)=>{
  const id=Math.min(a,b)*pos.count+Math.max(a,b)
  let v=edges.get(id)
  if(!v){
   const t=labels[2*a+1]/(labels[2*a+1]+labels[2*b+1])
   v=samples[a].map((x,i)=>x+(samples[b][i]-x)*t)
   v[0]=serial++;v[8]=0
   edges.set(id,v)
  }
  return v
 }
 for(const k of new Set(samples.map((_,i)=>get(i)))){
  if(!k)continue
  if(!patches.has(k))patches.set(k,new Patch())
  const p=patches.get(k)!
  p.parents.add(parent)
  p.lookup.clear()
 }
 const patch=(i:number)=>patches.get(get(i))
 for(let i=0;i<tris.length;i+=3){
  let a=tris[i],b=tris[i+1],c=tris[i+2]
  if(get(a)===get(b)&&get(b)===get(c)){
   patch(a)?.face(samples[a],samples[b],samples[c]);continue
  }
  if(get(a)===get(b))[a,b,c]=[c,a,b]
  else if(get(a)===get(c))[a,b,c]=[b,c,a]
  const u=split(a,b),v=split(a,c)
  if(get(b)===get(c)){
   patch(a)?.face(samples[a],u,v)
   patch(b)?.face(u,samples[b],samples[c])
   patch(b)?.face(u,samples[c],v)
  }else{
   const w=split(b,c),m=u.map((x,j)=>(x+v[j]+w[j])/3)
   m[0]=serial++
   for(const [j,l,r] of [[a,u,v],[b,w,u],[c,v,w]] as const){
    patch(j)?.face(samples[j],l,m);patch(j)?.face(samples[j],m,r)
   }
  }
 }
}
const families=new Map<number,Bank>()
let data:Promise<ArrayBuffer>|undefined
export async function paintedCortex(brain:Bank,bank:number){
 const cached=families.get(bank)
 if(cached)return cached
 const buffer=await (data??=binary('cortex').catch(error=>{data=undefined;throw error}))
 const view=new DataView(buffer), patches=new Map<number,Patch>(), models:Bank=new Map()
 let i=0
 while(i<buffer.byteLength){
  const family=view.getUint32(i,true),key=view.getUint32(i+4,true),n=view.getUint32(i+8,true)
  i+=12
  if(family===bank){
   const g=brain.get(key)!
   paint(g,new Uint8Array(buffer,i,n*2),patches,key)
   models.set(key,g)
  }
  i+=n*2
 }
 for(const [code,patch] of patches)models.set(bank+code,patch.build())
 families.set(bank,models)
 return models
}
