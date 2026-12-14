export function unpack(buffer:ArrayBuffer){
 const view=new DataView(buffer)
 let at=0
 const uint=()=>{const v=view.getUint32(at,true); at+=4; return v}
 const data=[]
 while(at<buffer.byteLength){
  const key=uint(),n=uint(),t=uint()
  const src=new Int16Array(buffer,at,n*4);at+=n*8
  const p=new Float32Array(n*3),ao=new Float32Array(n)
  for(let i=0;i<n;i++){
   for(let j=0;j<3;j++)p[i*3+j]=src[i*4+j]/128
   ao[i]=src[i*4+3]/1000
  }
  const indices=new Uint16Array(buffer,at,t*3);at+=t*6
  data.push({key,p,ao,indices})
 }
 return data
}
