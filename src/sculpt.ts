import {binary} from './atlas.ts'

export async function occlusion(name:string){
 const buf=await binary(name+'-relief')
 const view=new DataView(buf),values=new Map<number,Uint8Array>()
 for(let i=0;i<buf.byteLength;){
  const key=view.getUint32(i,true),n=view.getUint32(i+4,true)
  values.set(key,new Uint8Array(buf,i+8,n));i+=8+n
 }
 return values
}

// Round the control net, preserving its centroid and constraining each
// displacement in anatomical units. Never connect distinct mesh components.
export function refine(key:number,p:Float32Array,indices:Uint16Array){
 const cortex=key>=1000&&key<=2035
 const systems=key>=10000&&key<30000
 if(p.length<90||key>=5001&&key<10000)return
 const lengths=new Float32Array(p.length/3),sum=new Float32Array(p.length)
 const origin=p.slice()
 const blend=(k:number)=>{
  sum.fill(0)
  for(let i=0;i<indices.length;i+=3){
   const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3
   for(let j=0;j<3;j++){
    sum[a+j]+=p[b+j]+p[c+j];sum[b+j]+=p[c+j]+p[a+j];sum[c+j]+=p[a+j]+p[b+j]
   }
  }
  for(let i=0;i<p.length;i++)p[i]+=k*(sum[i]*lengths[(i/3)|0]-p[i])
 }
 for(const i of indices)lengths[i]+=2
 for(let i=0;i<lengths.length;i++)lengths[i]=lengths[i]?1/lengths[i]:0
 const iterations=systems?2:cortex?3:key>=40000?14:key>=30000?6:key>=300&&key<380?2:5
 for(let it=0;it<iterations;it++){
  blend(.55)
  blend(systems?-.53:cortex?-.5:key>=40000?-.414:-.45)
 }
 const limit=systems?(key>=20000?.07:.16):cortex?.45:key>=40000?1.35:key>=30000?.36:.52
 for(let i=0;i<p.length;i+=3){
  const x=p[i]-origin[i],y=p[i+1]-origin[i+1],z=p[i+2]-origin[i+2]
  const factor=Math.min(1,limit/Math.sqrt(x*x+y*y+z*z))
  if(factor<1)for(let j=i;j<i+3;j++)p[j]=origin[j]+(p[j]-origin[j])*factor
 }
}
