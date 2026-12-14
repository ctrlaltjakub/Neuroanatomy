import {useEffect,useState,useRef} from 'react'
import {ChevronLeft, ChevronRight, Crosshair, LocateFixed} from 'lucide-react'
import {binary,meshEntry, type Entry} from './atlas'
import {useLang} from './lang'
import landmarks from './landmarks.json' with {type:'json'}
const points:Record<string,number[]>=landmarks
const planes=[
 {key:'Axial',w:148,h:200,u:0,v:2,s:1,dirs:['R','A','L','P']},
 {key:'Coronal',w:148,h:190,u:0,v:1,s:2,dirs:['R','S','L','I']},
 {key:'Sagittal',w:200,h:190,u:2,v:1,s:0,dirs:['A','S','P','I']}
]
let store:Promise<{mr:Uint8Array,mask:Uint16Array}>|null=null
const size=148*190*200
export const hasMRI=(item:Entry)=>item.ids.some(id=>points[id])
function locate(item:Entry){
 const first=item.ids.find(id=>points[id])
 return (first?points[first]:[128,125,141]).map((v,i)=>v-[54,42,37][i])
}
export function Mri({item,pick}:{item:Entry,pick:(id:string)=>void}){
 const {t,name}=useLang()
 const [data,setData]=useState<Awaited<NonNullable<typeof store>>>()
 const [error,setError]=useState(false)
 const [plane,setPlane]=useState(0),[pos,setPos]=useState(()=>locate(item)),[labels,setLabels]=useState(true)
 const [hover,setHover]=useState('')
 const canvas=useRef<HTMLCanvasElement>(null)
 const prevPick=useRef('')
 const {u,v,s,w,h,dirs}=planes[plane]
 const total=[148,190,200][s]
 const addr=(x:number,y:number)=>{
  const p=pos.slice()
  p[u]=x;p[v]=y
  return (p[0]*190+p[1])*200+p[2]
 }
 useEffect(()=>{
  store??=binary('slices').then(b=>({mr:new Uint8Array(b,0,size),mask:new Uint16Array(b,size)}))
  store.then(setData).catch(()=>{setError(true);store=null})
 },[])
 useEffect(()=>{
  if(prevPick.current!==item.id)setPos(locate(item))
  prevPick.current=''
 },[item])
 useEffect(()=>{
  if(!data)return
  const ctx=canvas.current!.getContext('2d')!
  const image=ctx.createImageData(w,h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const k=addr(x,y),selected=labels&&item.ids.includes(data.mask[k])
   const gray=data.mr[k],i=(y*w+x)*4
   image.data[i]=gray*(selected?.43:1)+(selected?148:0)
   image.data[i+1]=gray*(selected?.48:1)+(selected?48:0)
   image.data[i+2]=gray*(selected?.48:1)+(selected?24:0)
   image.data[i+3]=255
  }
  ctx.putImageData(image,0,0)
 },[pos,plane,data,labels,item])
 function inspect(event:React.MouseEvent<HTMLCanvasElement>,select:boolean){
  if(!data)return
  const r=event.currentTarget.getBoundingClientRect()
  const x=Math.floor((event.clientX-r.left)*w/r.width),y=Math.floor((event.clientY-r.top)*h/r.height)
  const region=meshEntry.get(data.mask[addr(x,y)])
  setHover(region?.id||'')
  if(select&&region){const p=pos.slice();p[u]=x;p[v]=y;setPos(p);prevPick.current=region.id;pick(region.id)}
 }
 function slide(val:number){const p=pos.slice();p[s]=Math.max(0,Math.min(total-1,val));setPos(p);setHover('')}
 return <div className="mri">
  <div className="segment">{[t('Axial','Osiowy','Axial'),t('Coronal','Czołowy','Koronar'),t('Sagittal','Strzałkowy','Sagittal')].map((x,i)=><button key={x} className={plane===i?'on':''} onClick={()=>setPlane(i)}>{x}</button>)}</div>
  <div className="scan"><canvas ref={canvas} width={w} height={h} style={{aspectRatio:w+'/'+h,width:'min(90cqw, '+93*w/h+'cqh)',height:'auto'}} onMouseMove={e=>inspect(e,false)} onMouseLeave={()=>setHover('')} onClick={e=>inspect(e,true)} aria-label={t('Interactive T1 MRI','Interaktywny MR T1','Interaktives T1-MRT')}/>{dirs.map((d,i)=><span className={'dir d'+i} key={d}>{d}</span>)}</div>
  <div className="scanTitle">{error?t('MRI unavailable','Brak obrazu MR','MRT nicht verfügbar'):!data?t('Loading MRI…','Wczytywanie MR…','MRT wird geladen…'):hover?name(hover):hasMRI(item)?name(item.id):t('No MRI mask for this structure','Brak maski MR dla tej struktury','Keine MRT-Maske für diese Struktur')}</div>
  <div className="sliceControls">
   <div><button aria-label={t('Previous slice','Poprzedni przekrój','Voriger Schnitt')} onClick={()=>slide(pos[s]-1)}><ChevronLeft/></button>
   <input type="range" min={0} max={total-1} aria-label={t('Slice','Przekrój','Schnitt')} value={pos[s]} onChange={e=>slide(+e.target.value)}/>
   <button aria-label={t('Next slice','Następny przekrój','Nächster Schnitt')} onClick={()=>slide(pos[s]+1)}><ChevronRight/></button><small>{pos[s]+1} / {total}</small></div>
   <div><span>T1 · 1 mm</span><button aria-pressed={labels} onClick={()=>setLabels(!labels)}><Crosshair/>{t('Highlight','Zaznacz','Markieren')}</button><button onClick={()=>setPos(locate(item))}><LocateFixed/>{t('Locate','Zlokalizuj','Orten')}</button></div>
  </div>
 </div>
}
