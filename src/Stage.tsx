import {useState,useRef,useEffect} from 'react'
import {Box,ChevronDown,Check,Maximize2,Minimize2,RotateCcw,Plus,Minus,Layers,Tags,Focus,Mouse,Move3d,ScanLine,Hand,PanelLeftOpen,Eye} from 'lucide-react'
import {byId,memberColor, type Entry} from './atlas'
import {Viewer,views,type Frame} from './renderer'
import {useLang} from './lang'
type Props={half:string;setHalf:(h:string)=>void;item:Entry;pick:(key:string)=>void;dark:boolean;full:boolean;setFull:()=>void;openMenu:()=>void;side:boolean;toMRI:()=>void}
export function Stage({half,setHalf,item,pick,dark,full,setFull,openMenu,side,toMRI}:Props){
 const {t,group,name}=useLang()
 const canvas=useRef<HTMLCanvasElement>(null),viewer=useRef<Viewer|null>(null)
 const [frame,setFrame]=useState<Frame>({points:[],axes:[],view:'Left lateral',zoom:1})
 const [state,setState]=useState('loading')
 const [opacity,setOpacity]=useState(1),[nuclei,setNuclei]=useState(true)
 const [raw,setRaw]=useState(false)
 const [detail,details]=useState(false)
 const [labels,setLabels]=useState(true),[isolate,setIsolate]=useState(false)
 const [layer,setLayer]=useState('auto')
 const [menu,setMenu]=useState(''),[retry,setRetry]=useState(0)
 const callback=useRef(pick);callback.current=pick
 useEffect(()=>{
  try{viewer.current=new Viewer(canvas.current!,id=>callback.current(id),setFrame,setState)}
  catch{setState('error')}
  return ()=>viewer.current?.dispose()
 },[retry])
 useEffect(()=>{details(false);setNuclei(true);setIsolate(false);setLayer('auto');setMenu('')},[item])
 useEffect(()=>{viewer.current?.set({item,isolate,labels,half,layer,dark,detail,opacity,nuclei,raw})},[item,isolate,labels,half,layer,dark,retry,detail,opacity,nuclei,raw])
 useEffect(()=>{
  const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')setMenu('')}
  window.addEventListener('keydown',escape);return ()=>window.removeEventListener('keydown',escape)
 },[])
 const levels=[['auto',t('Follow selection','Według wyboru','Auswahl folgen')],['surface',t('Brain surface','Powierzchnia','Oberfläche')],['deep',t('Deep structures','Struktury głębokie','Tiefe Strukturen')],['csf',group('csf')]]
 const tag=t('Labels','Etykiety','Namen'),alone=t('Isolate','Izoluj','Isolieren'),layers=t('Layers','Warstwy','Ebenen')
 const reset=t('Reset view','Resetuj widok','Ansicht zurücksetzen')
 const illustrated=t('Illustrated','Ilustracja','Illustration'),source=t('Source','Źródło','Original')
 const modeNote=t('Illustrations simplify shapes and approximate field boundaries. Switch to Source for the atlas meshes.','Ilustracje upraszczają kształty i pokazują przybliżone granice pól. Wybierz Źródło, aby zobaczyć siatki atlasu.','Illustrationen vereinfachen Formen und Feldgrenzen. Unter Original siehst du die Atlasmodelle.')
 const expand=full?t('Exit fullscreen','Zamknij pełny ekran','Vollbild beenden'):t('Fullscreen','Pełny ekran','Vollbild')
 const toggle=(s:string)=>setMenu(menu===s?'':s)
 return <div className="stage">
  <div className="ground" style={{opacity:item.ids[0]<10000&&frame.zoom===1&&!isolate?.68:0}}/>
  <canvas data-zoom={frame.zoom} tabIndex={0} key={retry} ref={canvas} aria-label={t('Rotate the 3D model with arrow keys','Obracaj model 3D strzałkami','3D-Modell mit Pfeiltasten drehen')} onKeyDown={e=>{
    if(e.key.startsWith('Arrow')){e.preventDefault();viewer.current?.rotate(e.key==='ArrowRight'?.2:e.key==='ArrowLeft'?-.2:0,e.key==='ArrowUp'?.2:e.key==='ArrowDown'?-.2:0)}
    if(e.key==='+'||e.key==='=')viewer.current?.scaleBy(1.2)
    if(e.key==='0')viewer.current?.fitContext()
    if(e.key==='-')viewer.current?.scaleBy(1/1.2)
  }}/>
  {state==='ready'&&labels&&<div className="markers">
   <svg width="100%" height="100%" aria-hidden="true">{frame.points.flatMap(p=>p.leaders.map(({x,y,hidden,opacity},i)=><g key={p.id+i} opacity={opacity*p.visibility} strokeWidth={1.2}>
    <path d={`M${x},${y} L${p.endX},${p.endY}`} stroke="var(--guide)" strokeDasharray={hidden?"4 3":undefined}/>
    <circle cx={x} cy={y} r={4.2} stroke={hidden?'var(--guide)':'white'} fill={hidden?'var(--surface)':p.id===item.id?'var(--accent)':'#47545c'} strokeWidth={1.8}/>
   </g>))}</svg>
   {frame.points.map(p=><button key={p.id} style={{left:p.endX,top:p.endY,opacity:p.visibility,visibility:p.visibility?'visible':'hidden',pointerEvents:p.visibility<.25?'none':undefined}} className={'tag '+(item.id===p.id?'active':'')} onClick={()=>pick(p.id)} onMouseEnter={()=>viewer.current?.highlight(p.id)} onMouseLeave={()=>viewer.current?.highlight('')}><i style={{background:p.color??(item.members?memberColor(item,p.id):byId[p.id].color)}}/>{name(p.id)}</button>)}
  </div>}
  {state!=='ready'&&<div className="loading">{state==='error'?<><p>{t('The 3D model needs WebGL 2 and a working connection.','Model 3D wymaga WebGL 2 i połączenia z siecią.','Das 3D-Modell benötigt WebGL 2 und eine Verbindung.')}</p><button onClick={()=>setRetry(retry+1)}>{t('Retry','Ponów','Erneut versuchen')}</button><button onClick={toMRI}><ScanLine/> MRI</button></>:<><div className="loader"/>{t('Preparing 3D anatomy…','Wczytywanie anatomii 3D…','3D-Anatomie wird geladen…')}</>}</div>}
  {menu&&<div className="dismiss" onClick={()=>setMenu('')}/>}
  <div className="upper">
   {(!side||full)&&<button className="float desk" title={t('Structures','Struktury','Strukturen')} onClick={openMenu}><PanelLeftOpen/></button>}
   <button className="float viewSelect" onClick={()=>toggle('view')} aria-expanded={menu==='view'}><Box/>{group(frame.view)}<ChevronDown size={15}/></button>
   {item.id==='thalamus'&&layer==='auto'&&<button className="float viewSelect nucleusSwitch" aria-pressed={nuclei} onClick={()=>setNuclei(!nuclei)}><Eye/>{t('Nuclei','Jądra','Kerne')}</button>}
   {item.extra&&<button className="float viewSelect" onClick={()=>{details(!detail);setLayer('auto')}}>{detail?t('Main model','Model główny','Hauptmodell'):t('Detail model','Detale','Detailmodell')}</button>}
   {!item.extra&&item.id!=='thalamus'&&<button className="float renderMode" title={modeNote} aria-pressed={!raw} onClick={()=>setRaw(!raw)}>{raw?source:illustrated}</button>}
   {menu==='view'&&<div className="popup viewMenu">{Object.keys(views).map(key=><button key={key} onClick={()=>{viewer.current?.setView(key);setMenu('')}}>{group(key)}{key===frame.view&&<Check/>}</button>)}</div>}
   <button className="float" style={{marginLeft:'auto'}} title={expand} aria-label={expand} onClick={setFull}>{full?<Minimize2/>:<Maximize2/>}</button>
  </div>
  <div className="axes" aria-hidden="true">
   <svg viewBox="-35 -35 70 70">{frame.axes.map(({x,y,z,label},i)=><g key={i} style={{opacity:Math.max(.42,1-z*.55)}} stroke={['#dd795f','#42a58b','#618aca'][i]}><line x1={0} y1={0} x2={x*21} y2={y*21} strokeWidth={2}/><circle cx={x*21} cy={y*21} r={3} fill="currentColor"/><text x={x*29+(z>.9?-11:0)} y={y*29+3+(z>.9?9:0)} stroke="none" fill="var(--ink)" textAnchor="middle">{label}</text></g>)}</svg>
  </div>
  <div className="zoom float"><button title={t('Zoom in','Powiększ','Vergrößern')} onClick={()=>viewer.current?.scaleBy(1.25)}><Plus/></button><button title={t('Zoom out','Pomniejsz','Verkleinern')} onClick={()=>viewer.current?.scaleBy(.8)}><Minus/></button></div>
  <div className="dock float">
   <button aria-pressed={labels} onClick={()=>setLabels(!labels)} title={tag}><Tags/>{tag}</button>
   <button aria-pressed={isolate} onClick={()=>{setLayer('auto');setIsolate(!isolate)}} title={alone}><Focus/>{alone}</button>
   <button aria-expanded={menu==='layers'} aria-pressed={layer!=='auto'||half!=='Both'} onClick={()=>toggle('layers')} title={layers}><Layers/>{layers}</button>
   <span/><button title={reset} aria-label={reset} onClick={()=>{setIsolate(false);setLayer('auto');setHalf('Both');setLabels(true);setOpacity(1);setNuclei(true);setRaw(false);viewer.current?.reset()}}><RotateCcw/></button>
   {menu==='layers'&&<div className="popup layerMenu">
    <strong><Eye/>{layers}</strong>
    <div className="segment rendering">
     <button className={!raw?'on':''} onClick={()=>{setRaw(false);setMenu('')}}>{illustrated}</button>
     <button className={raw?'on':''} onClick={()=>{setRaw(true);setMenu('')}}>{source}</button>
    </div>
    <p className="fine">{modeNote}</p>
    <div className="segment contextZoom">
     <button title={t('Zoom out','Pomniejsz','Verkleinern')} onClick={()=>viewer.current?.scaleBy(.72)}><Minus/></button>
     <button onClick={()=>{viewer.current?.fitContext();setMenu('')}}>{t('Fit visible','Pokaż całość','Einpassen')}</button>
     <button title={t('Zoom in','Powiększ','Vergrößern')} onClick={()=>viewer.current?.scaleBy(1/.72)}><Plus/></button>
    </div>
    {levels.map(([k,text])=><button key={k} onClick={()=>{setIsolate(false);setLayer(k);setMenu('')}}>{text}{layer===k&&<Check/>}</button>)}
    <div className="segment">{['Left','Both','Right'].map((k,i)=><button key={k} className={half===k?'on':''} onClick={()=>{setHalf(k);if(k!=='Both')viewer.current?.setView(k+' lateral')}}>{[t('Left','Lewa','Links'),t('Both','Obie','Beide'),t('Right','Prawa','Rechts')][i]}</button>)}</div>
    <label className="contextRange">{t('Context opacity','Widoczność otoczenia','Deckkraft der Umgebung')}<input type="range" min="0.05" max="1.6" step=".05" value={opacity} onChange={e=>{setIsolate(false);setOpacity(+e.target.value)}} /></label>
    <p className="fine">{t('Anatomy behind the selection is more opaque. Dashed lines mark hidden points.','Struktury za wybranym obszarem są bardziej widoczne. Linie przerywane prowadzą do ukrytych punktów.','Strukturen hinter der Auswahl sind deutlicher sichtbar. Gestrichelte Linien markieren verdeckte Punkte.')}</p>
    <button onClick={toMRI}><ScanLine/>{t('MRI sections','Przekroje MR','MRT-Schnitte')}</button>
   </div>}
  </div>
  <div className="hints"><span><Move3d/>{t('Drag to rotate','Przeciągnij, aby obrócić','Ziehen zum Drehen')}</span><span><Mouse/>{t('Scroll to zoom','Przewiń, aby powiększyć','Scrollen zum Zoomen')}</span><span><Hand/>{t('Shift + drag to pan','Shift + przeciągnij','Umschalt + Ziehen')}</span></div>
 </div>
}
