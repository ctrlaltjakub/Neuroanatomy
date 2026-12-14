import React,{useEffect,useRef,useState,useMemo} from 'react'
import {createRoot} from 'react-dom/client'
import {Box,Layers3,Waypoints,BookOpen,Bookmark,Sun,Moon,ChevronDown,ChevronRight,ChevronLeft,Search,PanelLeftClose,Share2,Check,Info,ArrowUpRight,Expand,X,Menu,Library,Globe2,ScanLine,Brain,Activity,Stethoscope,MoveRight,ArrowDown,Link2,ZoomIn,ZoomOut,RotateCcw,ExternalLink,ArrowRight,Languages} from 'lucide-react'
import {otherMaps,landmarkMaps} from './discovery'
import {landmarks,byPart,upgraded} from './landmarks'
import {localViews} from './mappedData'
import {areas} from './regions'
import {parents,regionViews,collections,collectionOf,memberColor,entries,byId,byGroup,groups,plates,references,type Entry} from './atlas'
import {LangContext,useLang,noteMap,relationshipMap,type Lang} from './lang'
import {lookup,prepareSearch,intent,sideRequested,type Target,type SearchHit} from './search'
import {Stage} from './Stage'
import {Mri} from './Mri'
import {Illustration} from './Illustration'
import {pathways} from './pathways'
import '@fontsource-variable/inter/index.css'
import '@fontsource-variable/inter/wght-italic.css'
import '@fontsource-variable/manrope/index.css'
import './styles.css'
type Modal='saved'|'gallery'|'about'|'pathways'|'figure'|'menu'|'share'|''
const languages={en:'English',pl:'Polski',de:'Deutsch'}
const get=(key:string,initial:string)=>{try{return localStorage.getItem('neuro-'+key)??initial}catch{return initial}}
function save(key:string,value:string){try{localStorage.setItem('neuro-'+key,value)}catch{}}
const initial=new URLSearchParams(location.search)
const initialPart=initial.get('part')??''
const requested=upgraded.get(initialPart)??byPart.get(initialPart)?.parent??initial.get('id')??''
function Root(){
 const [lang,change]=useState<Lang>(()=>{const key=initial.get('lang')||get('lang','en');return key==='pl'||key==='de'?key:'en'})
 useEffect(()=>{document.documentElement.lang=lang;save('lang',lang)},[lang])
 return <LangContext.Provider value={lang}><App setLang={change}/></LangContext.Provider>
}
function App({setLang}:{setLang:(l:Lang)=>void}){
 const {lang,index,t,name,group,fig}=useLang()
 const [dark,setDark]=useState(()=>get('theme','light')==='dark')
 const [saved,setSaved]=useState<string[]>(()=>{try{return JSON.parse(get('saved','[]')).filter((id:string)=>byId[id])}catch{return []}})
 const [item,setItem]=useState<Entry>(()=>Object.hasOwn(byId,requested)?byId[requested]:byId.frontal)
 const [partKey,setPart]=useState(initialPart)
 const [half,setHalf]=useState(initial.get('side')==='Right'?'Right':initial.get('side')==='Left'?'Left':'Both')
 const part=byPart.get(partKey)?.parent===item.id?byPart.get(partKey):undefined
 const inside=landmarks.filter(entry=>entry.parent===item.id)
 const ln=lang==='pl'?1:lang==='de'?2:0
 const locator=t('3D region','Obszar 3D','3D-Region')
 const [panel,setPanel]=useState<'overview'|'regions'|'links'|'clinical'>(()=>initial.get('view')==='regions'&&regionViews[item.id]?'regions':initial.get('view')==='clinical'?'clinical':initial.get('view')==='links'?'links':'overview')
 const [from,setFrom]=useState('')
 const regionView=regionViews[item.id]
 const viaGroup=from&&byId[from]?.members?.includes(item.id)?from:''
 const parent=parents[item.id]?.includes(from)?from:parents[item.id]?.[0]
 const inRegions=!!regionView&&panel==='regions'
 const showMap=!!regionView&&(item.ids[0]>=40000||localViews.has(item.id))
 const [modal,open]=useState<Modal>(''),[language,setLanguage]=useState(false)
 const [side,setSide]=useState(true),[drawer,setDrawer]=useState(false),[full,setFull]=useState(false)
 const [mode,setMode]=useState(initial.get('view')==='mri'?'mri':'atlas')
 const [search,query]=useState(''),[expanded,expand]=useState([item.group])
 const [sheet,setSheet]=useState(1),[copied,setCopied]=useState(false)
 const [figure,setFigure]=useState('728'),[gallery,setGallery]=useState('')
 const [path,setPath]=useState(-1),[step,setStep]=useState(0),[figureScale,zoom]=useState(1)
 const [origin,setOrigin]=useState<Modal>('')
 const [allText,setAllText]=useState(false)
 const scroller=useRef<HTMLDivElement>(null),input=useRef<HTMLInputElement>(null),dialog=useRef<HTMLDialogElement>(null)
 const drawerBox=useRef<HTMLElement>(null)
 const dragging=useRef(0)
 const touch=useRef(0)
 const isSaved=saved.includes(item.id)
 const pages=item.members?collections:entries
 const at=pages.indexOf(item)
 const isGroup=!!item.members
 const groupTitle=t('Group','Grupa','Gruppe')
 const groupSummary=item.overview?.[lang==='pl'?1:lang==='de'?2:0]
 const front=t('3D Atlas','Atlas 3D','3D-Atlas')
 const structures=t('Structures','Struktury','Strukturen')
 const bookmarks=t('Saved','Zapisane','Gespeichert')
 const help=t('About & sources','O atlasie i źródłach','Über den Atlas & Quellen')
 const titleMRI=t('MRI slices','Przekroje MR','MRT-Schnitte'),routes=t('Pathways','Drogi','Bahnen'),library=t('Figures','Ryciny','Abbildungen')
 const back=t('Back','Wstecz','Zurück'),close=t('Close','Zamknij','Schließen')
 const theme=dark?t('Light mode','Tryb jasny','Heller Modus'):t('Dark mode','Tryb ciemny','Dunkler Modus')
 const mark=isSaved?t('Remove bookmark','Usuń zakładkę','Lesezeichen entfernen'):t('Save structure','Zapisz strukturę','Struktur speichern')
 const share=t('Share','Udostępnij','Teilen')
 const tabs=[['overview',t('Overview','Opis','Überblick')],['regions',item.id==='thalamus'?t('Nuclei','Jądra','Kerne'):t('Regions','Obszary','Areale')],['links',t('Connections','Połączenia','Verbindungen')],['clinical',t('Clinical','Klinika','Klinik')]] as const
 const slots=path>=0?pathways[path][3].split(' '):[]
 const nav=<> <button className={mode==='atlas'?'current':''} onClick={()=>switchMode('atlas')}><Box/>{front}</button><button className={mode==='mri'?'current':''} onClick={()=>switchMode('mri')}><Layers3/>{titleMRI}</button><button onClick={()=>open('pathways')}><Waypoints/>{routes}</button><button onClick={()=>{setGallery('');open('gallery')}}><BookOpen/>{library}</button></>
 const buttons=<><button className="saveLink" title={bookmarks} aria-label={bookmarks} onClick={()=>open('saved')}><Bookmark/>{bookmarks}{saved.length>0&&<b>{saved.length}</b>}</button></>
 const local=lang==='en'||allText?null:noteMap[item.id]
 const offset=lang==='pl'?2:5
 useEffect(prepareSearch,[])
 const searchHits=useMemo(()=>lookup(search),[search])
 const [highlighted,setHighlighted]=useState(0)
 const results=useRef<HTMLDivElement>(null)
 useEffect(()=>{setHighlighted(0);results.current?.parentElement?.scrollTo(0,0)},[search])
 function moveResult(e:React.KeyboardEvent<HTMLInputElement>){
  if(e.nativeEvent.isComposing||!searchHits.length)return
  if(e.key==='Enter'){e.preventDefault();const hit=searchHits[highlighted]??searchHits[0];openHit(hit.target,hit.field);return}
  if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return
  e.preventDefault()
  const i=(highlighted+(e.key==='ArrowDown'?1:-1)+searchHits.length)%searchHits.length
  setHighlighted(i)
  results.current?.children[i]?.scrollIntoView({block:'nearest'})
 }
 const link=new URL(location.href)
 link.search='';link.searchParams.set('id',item.id);if(part)link.searchParams.set('part',part.key);if(lang!=='en')link.searchParams.set('lang',lang);if(mode==='mri')link.searchParams.set('view','mri');else if(panel!=='overview')link.searchParams.set('view',panel);if(half!=='Both')link.searchParams.set('side',half)
 const plate=plates[figure]
 const figs=Object.keys(plates).filter(k=>(fig(k)+' '+plates[k].author+' '+plates[k].title).toLowerCase().includes(gallery.trim().toLowerCase()))
 const stepName=path>=0?t(pathways[path][0],pathways[path][1],pathways[path][2]):''
 const [pathname,setPathname]=useState('')
 useEffect(()=>{save('theme',dark?'dark':'light');document.documentElement.style.colorScheme=dark?'dark':'light';document.querySelector('meta[name=theme-color]')?.setAttribute('content',dark?'#10181f':'#ffffff')},[dark])
 useEffect(()=>{save('saved',JSON.stringify(saved))},[saved])
 useEffect(()=>{scroller.current?.scrollTo(0,0)},[panel,item,lang,allText,partKey])
 useEffect(()=>{setAllText(false)},[lang,item])
 useEffect(()=>{
  document.title=name(item.id)+' · NeuroAtlas'
  if(location.search||item.id!=='frontal'||lang!=='en'||mode!=='atlas'||panel!=='overview'||half!=='Both')history.replaceState(null,'',link.href)
  setPathname(link.href)
 },[item,mode,lang,panel,partKey,half])
 useEffect(()=>{if(modal){dialog.current?.showModal();dialog.current?.querySelector('.modalBody')?.scrollTo(0,0)}else dialog.current?.close()},[modal,figure])
 useEffect(()=>{
  if(search){const tree=drawerBox.current?.querySelector('.tree');if(tree)tree.scrollTop=0}else drawerBox.current?.querySelector('.selected,.chosen')?.scrollIntoView({block:'nearest'})
 },[item,drawer,search,side])
 useEffect(()=>{
  const key=(e:KeyboardEvent)=>{
   if(e.key==='Escape'){
    if(modal)return
    if(language)setLanguage(false)
    else if(drawer)setDrawer(false)
    else if(full)setFull(false)
    else if(search)query('')
   }
   if((e.key==='/'||(e.key==='k'&&(e.ctrlKey||e.metaKey)))&&!modal&&!(e.target instanceof HTMLInputElement)){
    e.preventDefault();searchFocus()
   }
  }
  window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key)
 })
 function searchFocus(){setDrawer(true);setSide(true);setFull(false);setTimeout(()=>input.current?.focus(),50)}
 function switchMode(m:string){if(m==='mri'&&inRegions)setPanel('overview');setMode(m);open('');setFull(false);setDrawer(false);setSheet(1);setPath(-1)}
 function pick(id:string,preserve=false){
  if(!byId[id])return
  const e=byId[id]
  if(!regionView?.members?.includes(id))setHalf('Both')
  setPart('');setFrom(inRegions||showMap||item.members?.includes(id)?item.id:'');setItem(e);setPanel('overview');query('');setDrawer(false);open('');setSheet(1)
  expand([e.group])
  if(!preserve)setPath(-1)
  if(mode==='mri'&&(e.ids[0]>=5000||e.members))setMode('atlas')
 }
 function explore(id:string){
  if(item.id!==id)pick(id)
  setPart('');setMode('atlas');setPanel('regions');setSheet(1);setFull(false)
 }
 function openHit(hit:Target,field?:string){
  if('path' in hit){walk(hit.path,0);return}
  if('figure' in hit){setDrawer(false);show(hit.figure);return}
  if('key' in hit){
   visit(hit.parent);setPart(hit.key);setMode('atlas')
   scroller.current?.scrollTo(0,0)
  }else{
   visit(hit.id)
   if(!field)return
   const goal=intent(search)
   if(goal==='regions'&&regionViews[hit.id])explore(hit.id)
   else if(goal==='clinical'||goal==='links')setPanel(goal)
   else if(field==='clinical'||field==='links')setPanel(field)
   const side=sideRequested(search)
   setHalf(side)
   if(side!=='Both')setMode('atlas')
  }
 }
 function visit(id:string){pick(id);setFull(false)}
 function show(key:string){setFigure(key);zoom(1);setOrigin(modal);open('figure')}
 function walk(p:number,i:number){
  setPath(p);setStep(i);setMode('atlas');setFull(false)
  pick(pathways[p][3].split(' ')[i],true)
 }
 async function shareLink(){
  try{await navigator.clipboard.writeText(link.href);setCopied(true);setTimeout(()=>setCopied(false),2200)}
  catch{open('share')}
 }
 const maps=otherMaps(item.id)
 const relatedViews=maps.length>0&&<div className="relatedViews">
  <h3><Box/>{t('Related 3D maps','Powiązane mapy 3D','Verwandte 3D-Karten')}</h3>
  <div>{maps.map(id=><button key={id} onClick={()=>{visit(id);setMode('atlas')}}>{name(id)}<ChevronRight size={13}/></button>)}</div>
 </div>
 const iconPanel=(name:string,icon:React.ReactNode,fn:()=>void)=><button className="icon" title={name} aria-label={name} onClick={fn}>{icon}</button>
 const row=(e:Entry)=>e.members?<button className="groupRow" key={e.id} onClick={()=>visit(e.id)}><Illustration id={e.group}/><span><strong>{name(e.id)}</strong><small>{groupTitle} · {e.members.length} {structures.toLowerCase()}</small></span><ChevronRight size={15}/></button>:<button key={e.id} className={'row '+(item===e?'selected':'')} aria-current={item===e?'true':undefined} onClick={()=>visit(e.id)}><i style={{background:e.color}}/><span>{name(e.id)}</span>{saved.includes(e.id)&&<Bookmark size={13} fill="currentColor"/>}</button>
 const searchHit=({target:hit,hint,field}:SearchHit,i:number)=>{
  const props={className:'searchRow '+(i===highlighted?'matchKey ':''),id:'match-'+i,onClick:()=>openHit(hit,field)}
  if('path' in hit)return <button {...props} key={'path-'+hit.path}><Waypoints/><span>{pathways[hit.path][ln]}<small>{routes}</small></span><ChevronRight/></button>
  if('figure' in hit)return <button {...props} key={'figure-'+hit.figure}><BookOpen/><span>{fig(hit.figure)}<small>{library}</small></span><ChevronRight/></button>
  if('key' in hit)return <button {...props} key={'find-'+hit.key} className={props.className+' partRow'}><Layers3/><span>{hit.names[ln]}<small>{locator} · {name(hit.parent)}</small></span><ChevronRight/></button>
  const count=regionViews[hit.id]?.members?.length
  const category=hit.members?groupTitle+' · '+hit.members.length+' '+structures.toLowerCase():count?'3D · '+count+' '+tabs[1][1].toLowerCase():group(hit.group)
  const why=field==='similar'?t('Similar spelling','Podobna pisownia','Ähnliche Schreibweise'):field==='clinical'?tabs[3][1]:field==='links'?tabs[2][1]:field==='function'?t('Function','Funkcja','Funktion'):''
  const extra=hint&&hint!==name(hit.id)&&hint.length<44?hint:''
  return <button {...props} key={hit.id} className={props.className+(hit.members?' groupRow':' row')}>
   {hit.members?<Illustration id={hit.group}/>:<i style={{background:hit.color}}/>}
   <span>{name(hit.id)}<small>{why||extra||category}{(why||extra)&&!hit.members?' · '+category:''}</small></span><ChevronRight/>
  </button>
 }
 const thumb=(k:string)=><button key={k} className="plate" onClick={()=>show(k)} title={fig(k)}><img loading="lazy" src={plates[k].file} alt={fig(k)}/><span><Expand size={14}/></span></button>
 const languagePicker=<div className="lang">
   <button aria-label={t('Language','Język','Sprache')+' '+lang.toUpperCase()} onClick={()=>setLanguage(!language)} aria-expanded={language}><Globe2/><strong>{lang.toUpperCase()}</strong><ChevronDown size={14}/></button>
   {language&&<><div className="dismiss fixed" onClick={()=>setLanguage(false)}/><div className="popup langMenu">{Object.entries(languages).map(([k,label])=><button key={k} lang={k} onClick={()=>{setLang(k as Lang);setLanguage(false)}}>{label}{lang===k&&<Check/>}</button>)}</div></>}
  </div>
 return <div className={'app '+(dark?'dark ':'')+(full?'full ':'')+(side?'':'folded ')+'sheet'+sheet}>
  <header>
   <button className="mobile icon" title={t('Menu','Menu','Menü')} onClick={()=>open('menu')}><Menu/></button>
   <button className="brand" onClick={()=>{switchMode('atlas');visit('frontal')}}><img src="/mark.svg" alt=""/>NeuroAtlas</button>
   <nav>{nav}</nav>
   <div className="tools"><button className="mobile icon" aria-label={structures} onClick={searchFocus}><Search/></button>{buttons}<span/>{languagePicker}{iconPanel(theme,dark?<Sun/>:<Moon/>,()=>setDark(!dark))}</div>
  </header>
  <div className="workspace">
   {drawer&&<div className="shade" onClick={()=>setDrawer(false)}/>}
   <aside ref={drawerBox} className={'index '+(drawer?'open':'')} aria-label={structures}>
    <div className="indexTitle"><h2>{structures}</h2>{iconPanel(t('Hide structures','Ukryj struktury','Strukturen ausblenden'),<PanelLeftClose/>,()=>{setDrawer(false);setSide(false)})}</div>
    <div className="finder"><Search/><input ref={input} placeholder={t('Search the atlas…','Szukaj w atlasie…','Atlas durchsuchen…')} aria-label={structures} value={search} onKeyDown={moveResult} aria-controls={searchHits.length?'matches':undefined} aria-activedescendant={searchHits.length?'match-'+highlighted:undefined} onChange={e=>query(e.target.value)}/>{search?<button aria-label={close} onClick={()=>query('')}><X/></button>:<kbd>/</kbd>}</div>
    <div className="tree">
     {search.trim()?<div className="found" ref={results} id="matches">{searchHits.length?searchHits.map(searchHit):<p>{t('No matching structures','Nie znaleziono struktur','Keine passenden Strukturen')}</p>}</div>:groups.map(g=><div key={g.id} className="branch">
      <div className={'parent '+(isGroup&&item.group===g.id?'chosen':'')}>
       <button className="openGroup" onClick={()=>visit(collectionOf(g.items[0]).id)} title={t('View whole group','Pokaż całą grupę','Ganze Gruppe anzeigen')+' · '+group(g.id)}>
        <Illustration id={g.id}/><span>{group(g.id)}</span><small>{collectionOf(g.items[0]).members?.length}</small>
       </button>
       <button className="disclose" aria-label={(expanded.includes(g.id)?t('Collapse','Zwiń','Einklappen'):t('Expand','Rozwiń','Ausklappen'))+' '+group(g.id)} aria-expanded={expanded.includes(g.id)} onClick={()=>expand(expanded.includes(g.id)?expanded.filter(x=>x!==g.id):[g.id,...expanded])}><ChevronRight size={15}/></button>
      </div>
      {expanded.includes(g.id)&&<div className="children">{collectionOf(g.items[0]).members!.map(key=>row(byId[key]))}</div>}
     </div>)}
    </div>
    <button className="about" onClick={()=>open('about')}><Info/>{help}</button>
   </aside>
   <main className={path!==-1?'walking':''}>
    {mode==='atlas'?<Stage half={half} setHalf={setHalf} item={(showMap||inRegions)?regionView:item} pick={pick} side={side} dark={dark} full={full} setFull={()=>setFull(!full)} openMenu={()=>{setFull(false);setSide(true)}} toMRI={()=>switchMode('mri')}/>:<>
    <Mri item={item} pick={pick}/><button className="return float" onClick={()=>switchMode('atlas')}><Box/>{front}</button></>}
    {path!==-1&&<div className="walkingBar"><button aria-label={back} disabled={!step} onClick={()=>walk(path,step-1)}><ChevronLeft/></button><button onClick={()=>open('pathways')}><Waypoints/>{stepName} <small>{step+1}/{slots.length}</small></button><button aria-label={t('Next','Dalej','Weiter')} disabled={step===slots.length-1} onClick={()=>walk(path,step+1)}><ChevronRight/></button><button aria-label={close} onClick={()=>setPath(-1)}><X/></button></div>}
   </main>
   <section aria-label={name(item.id)} className="detail">
    <button className="grip" aria-label={t('Resize panel','Zmień rozmiar','Größe ändern')} onPointerDown={e=>{dragging.current=e.clientY;e.currentTarget.setPointerCapture(e.pointerId)}} onPointerUp={e=>{const d=e.clientY-dragging.current;setSheet(Math.abs(d)<12?(sheet===1?2:1):d>0?Math.max(0,sheet-1):Math.min(2,sheet+1))}} onKeyDown={e=>{if(e.key==='Enter')setSheet(sheet===1?2:1)}}><span/></button>
    <div className="detailHead" onPointerDown={e=>{touch.current=e.clientY}} onPointerUp={e=>{if(Math.abs(touch.current-e.clientY)>28)setSheet(touch.current<e.clientY?0:2)}}>
     <div className="crumb"><button onClick={()=>{if(viaGroup){visit(viaGroup);return}if(parent){explore(parent);return}if(!isGroup){visit(collectionOf(item).id);return}expand([item.group]);setSide(true);setDrawer(true)}}><i style={{background:item.color}}/>{isGroup?groupTitle+' · '+item.members!.length:viaGroup?name(viaGroup):parent?name(parent):group(item.group)}{!isGroup&&<ChevronRight size={14}/>}</button>
     <div>{iconPanel(mark,<Bookmark className={isSaved?'saved':''} fill={isSaved?'currentColor':'none'}/>,()=>setSaved(isSaved?saved.filter(x=>x!==item.id):[...saved,item.id]))}
     {iconPanel(share,copied?<Check className="saved"/>:<Share2/>,shareLink)}</div></div>
     <h1 onClick={()=>{if(sheet===0)setSheet(1)}}>{name(item.id)}</h1>
     <p className="latin">{lang==='en'||item.alt===item.name?item.alt:item.name+' · '+item.alt}</p>
    </div>
    <div className={'tabs '+(regionView?'four':'')}>{tabs.filter(([k])=>k!=='regions'||regionView).map(([k,label])=><button key={k} aria-pressed={panel===k} data-panel={k} className={panel===k?'current':''} onClick={()=>{if(k==='regions'){explore(item.id);return}setPanel(k);if(sheet===0)setSheet(1)}}>{label}</button>)}</div>
    <div className="detailsScroll" ref={scroller}>
     {path>=0&&<div className="pathNote"><Waypoints/>{t(pathways[path][5],pathways[path][6],pathways[path][7])}<button onClick={()=>show(pathways[path][4])}>{fig(pathways[path][4])}<ArrowUpRight/></button></div>}
     {part&&panel==='overview'&&<div className="partCard">
      <div><h3>{part.names[ln]}</h3><button aria-label={close} onClick={()=>setPart('')}><X/></button></div>
      <p>{part.notes[ln]}</p>
      <small><Layers3/>{t('The model shows the larger region. This structure has no separate 3D boundary.','Model pokazuje większy obszar. Ta struktura nie ma osobno wyznaczonych granic 3D.','Das Modell zeigt die übergeordnete Region. Für diese Struktur gibt es keine eigene 3D-Grenze.')}</small>
      {landmarkMaps[part.key]&&<button className="textLink" onClick={()=>visit(landmarkMaps[part.key])}><Box size={15}/>{name(landmarkMaps[part.key])}<ChevronRight size={14}/></button>}
     </div>}
     {inRegions&&<>
      <h3><Layers3/>{t('Regions & functions','Obszary i funkcje','Areale und Funktionen')}</h3>
      <p className="fine">{regionView.members!.some(id=>areas[id])?
       t('Colors mark anatomical regions. Brodmann areas (BA) are approximate landmarks. Functions often cross these borders.','Kolory oznaczają podział anatomiczny. Pola Brodmanna (BA) wskazano orientacyjnie. Funkcje często przekraczają te granice.','Die Farben zeigen anatomische Regionen. Brodmann-Areale (BA) dienen der Orientierung. Funktionen können sich über mehrere Regionen erstrecken.'):
       t('Select a colored region to study its anatomy, connections and possible effects of damage.','Wybierz obszar, aby sprawdzić jego budowę, połączenia i skutki uszkodzenia.','Wähle ein Gebiet für Anatomie, Verbindungen und mögliche Ausfälle.')}
      </p>
      {regionView.members!.map(id=><button className="relation region" key={id} onClick={()=>visit(id)}>
       <span><i style={{background:memberColor(regionView,id)}}/>{name(id)}<ChevronRight/></span>
       <p>{areas[id]&&<b>{areas[id]}</b>}{(lang==='en'?byId[id].tasks:noteMap[id][offset+1].split('/')).join(' · ')}</p>
       {regionViews[id]&&<small>{regionViews[id].members!.length} {t('subdivisions','części','Teilgebiete')}</small>}
      </button>)}
     </>}
     {(inRegions||isGroup&&panel==='overview')&&relatedViews}
     {panel==='overview'&&isGroup&&<>
      <p className="intro">{groupSummary}</p>
      <h3><Layers3/>{structures} <small>{item.members!.length}</small></h3>
      <div className="memberList">{item.members!.map(id=><button key={id} onClick={()=>visit(id)}><i style={{background:memberColor(item,id)}}/>{name(id)}<ChevronRight size={14}/></button>)}</div>
     </>}
     {panel==='overview'&&!isGroup&&<>
      {showMap&&<div className="mapKey">{regionView.members!.map(id=><button key={id} onClick={()=>visit(id)}><i style={{background:memberColor(regionView,id)}}/>{name(id)}<ChevronRight/></button>)}</div>}
      {(local?local[offset]:item.text).split(/¶+/).map((p,i)=><p key={i} className="intro">{p}</p>)}
      {regionView&&!showMap&&<button className="explore" onClick={()=>explore(item.id)}><Layers3/>{item.id==='thalamus'?t('Explore thalamic regions','Podział wzgórza','Thalamusgebiete'):t('Explore regions','Zobacz obszary','Areale ansehen')}<small>{regionView.members!.length}</small><ChevronRight size={15}/></button>}
      <h3><Activity/>{t('Key functions','Główne funkcje','Funktionen')}</h3>
      <ul className="functions">{(local?local[offset+1].split('/'):item.tasks).map((text:string)=><li key={text}>{text}</li>)}</ul>
      {relatedViews}
      {inside.length>0&&<div className="inside">
       <h3><Layers3/>{t('Within this region','W tej okolicy','In dieser Region')}</h3>
       <p className="fine">{t('Select a name for its location and role. These features share the larger 3D outline.','Wybierz nazwę, aby poznać położenie i rolę. W modelu pokazano wspólny obrys większego obszaru.','Wähle einen Namen für Lage und Funktion. Das 3D-Modell zeigt die gemeinsame größere Region.')}</p>
       <div className="memberList">{inside.map(e=><button key={e.key} className={part===e?'current':''} onClick={()=>openHit(e)}>{e.names[ln]}<ChevronRight size={14}/></button>)}</div>
      </div>}
      {!showMap&&item.links.length>0&&<div className="overviewRelations">
       <h3><Waypoints/>{t('Anatomical relationships','Relacje anatomiczne','Anatomische Beziehungen')}</h3>
       {item.links.slice(0,2).map(({id,pair,detail})=><button key={pair} onClick={()=>visit(id)}>
        <strong>{name(id)}<ChevronRight size={14}/></strong>
        <span lang={allText?'en':lang}>{lang==='en'||allText?detail:relationshipMap[pair][index]}</span>
       </button>)}
       {item.links.length>2&&<button className="textLink" onClick={()=>setPanel('links')}>{tabs[2][1]} ({item.links.length})<ChevronRight size={15}/></button>}
      </div>}
     </>}
     {panel==='links'&&<><h3><Waypoints/>{t('Connections & relations','Połączenia i relacje','Verbindungen & Lage')}</h3>
      <p className="fine">{t('Selected pathways and nearby structures. Some links are indirect.','Wybrane drogi i struktury sąsiednie. Część połączeń jest pośrednia.','Ausgewählte Bahnen und Nachbarstrukturen. Einige Verbindungen sind indirekt.')}</p>
      {item.links.map(({id,pair,detail,source})=><button className="relation" key={pair} onClick={()=>visit(id)}><span><i style={{background:byId[id].color}}/>{source?name(source)+' · ':''}{name(id)}<ChevronRight/></span><p lang={allText?'en':lang}>{lang==='en'||allText?detail:relationshipMap[pair][index]}</p></button>)}
     </>}
     {panel==='clinical'&&<>
      <h3><Stethoscope/>{t('Possible effects of damage','Możliwe skutki uszkodzenia','Mögliche Ausfälle')}</h3> {item.members?item.members.map(id=><button className="relation" key={id} onClick={()=>visit(id)}><span><i style={{background:memberColor(item,id)}}/>{name(id)}<ChevronRight/></span><p>{lang==='en'||allText?byId[id].damage:noteMap[id][offset+2]}</p></button>):<p className="intro">{local?local[offset+2]:item.damage}</p>}
      <div className="notice">{t('Effects depend on the side, extent and cause of injury. This atlas is for study only. Sudden neurological symptoms require emergency care.','Objawy zależą od strony, zakresu i przyczyny uszkodzenia. Atlas służy wyłącznie do nauki. Nagłe objawy neurologiczne wymagają pilnej pomocy medycznej.','Die Folgen hängen von Seite, Ausmaß und Ursache der Schädigung ab. Nur für Lernzwecke. Plötzliche neurologische Symptome erfordern sofortige medizinische Hilfe.')}</div>
     </>}
     {lang!=='en'&&!inRegions&&(!isGroup||panel!=='overview')&&<button className="textLink" onClick={()=>setAllText(!allText)}><Languages/>{allText?t('Summary','Wróć do wersji polskiej','Zur deutschen Fassung'):t('English','Pełny opis po angielsku','Englischer Volltext')}</button>}
     <div className="subhead"><h3><BookOpen/>{t('Reference figures','Ryciny','Abbildungen')}</h3><button onClick={()=>{setGallery('');open('gallery')}}>{t('View all','Wszystkie','Alle')}<ChevronRight size={14}/></button></div>
     <div className="thumbs">{item.figs.slice(0,2).map(thumb)}</div>
     <button className="sources" onClick={()=>open('about')}><Library/>{t('Sources & further reading','Źródła i literatura','Quellen & Literatur')}<ChevronRight/></button>
    </div>
    <div className="pager">
     <button onClick={()=>visit(pages[(at+pages.length-1)%pages.length].id)}><ChevronLeft/>{t('Previous','Wstecz','Zurück')}</button>
     <small>{at+1} / {pages.length}</small>
     <button onClick={()=>visit(pages[(at+1)%pages.length].id)}>{t('Next','Dalej','Weiter')}<ChevronRight/></button>
    </div>
   </section>
   {!full&&<button className="mobile listMobile float" onClick={()=>{setDrawer(true);setSide(true)}} title={structures}><Library/></button>}
  </div>
  {copied&&<div className="toast" role="status"><Check/>{t('Link copied','Skopiowano link','Link kopiert')}</div>}
  <dialog ref={dialog} onCancel={()=>open('')} onClick={e=>{if(e.target===dialog.current)open('')}} className={'modal '+modal} aria-labelledby="modalHeading">
   <div className="modalInside"><div className="modalTop">{modal==='figure'&&origin&&iconPanel(back,<ChevronLeft/>,()=>open(origin))}<h2 id="modalHeading">{{saved:bookmarks,gallery:library,about:help,pathways:routes,menu:'NeuroAtlas',share,figure:fig(figure),'':''}[modal]}</h2>{iconPanel(close,<X/>,()=>open(''))}</div>
   <div className="modalBody">
    {modal==='menu'&&<div className="navList">{nav}<button onClick={()=>{open('');setDrawer(true);setSide(true)}}><Library/>{structures}</button>{buttons}<button onClick={()=>open('about')}><Info/>{help}</button></div>}
    {modal==='share'&&<input className="share" value={pathname} onFocus={e=>e.target.select()} readOnly/>}
    {modal==='saved'&&(saved.length?<div className="found">{saved.map(id=>row(byId[id]))}</div>:<div className="empty"><Bookmark/><h3>{t('No saved structures yet','Brak zapisanych struktur','Noch keine Lesezeichen')}</h3><p>{t('Use the bookmark by a structure’s name to save it on this device.','Użyj zakładki obok nazwy struktury, aby zapisać ją na tym urządzeniu.','Mit dem Lesezeichen neben dem Namen speicherst du eine Struktur auf diesem Gerät.')}</p></div>)}
    {modal==='pathways'&&<><p>{t('Follow a sequence of selected landmarks. Intermediate relays may be omitted.','Prześledź wybrane punkty drogi. Niektóre stacje pośrednie pominięto.','Folge ausgewählten Stationen. Zwischenschritte können ausgelassen sein.')}</p>{pathways.map(([a,b,c,ids],i)=><button className="route" key={a} onClick={()=>walk(i,0)}><Waypoints/><div><strong>{t(a,b,c)}</strong><small>{name(ids.split(' ')[0])} → {name(ids.split(' ').at(-1)!)}</small></div><ChevronRight/></button>)}</>}
    {modal==='gallery'&&<><div className="finder"><Search/><input placeholder={t('Search figures…','Szukaj rycin…','Abbildungen suchen…')} value={gallery} onChange={e=>setGallery(e.target.value)}/></div>
    <div className="galleryGrid">{figs.map(k=><div key={k}>{thumb(k)}<span>{fig(k)}</span></div>)}</div>{!figs.length&&t('No results','Brak wyników','Keine Treffer')}</>}
    {modal==='figure'&&<><div className="largeFigure" key={figure}><img style={{width:figureScale*100+'%',height:figureScale*100+'%'}} src={plate.file} alt={fig(figure)}/></div><div className="figControls">
     {iconPanel('−',<ZoomOut/>,()=>zoom(Math.max(1,figureScale-.5)))}{iconPanel('1×',<RotateCcw/>,()=>zoom(1))}{iconPanel('+',<ZoomIn/>,()=>zoom(Math.min(5,figureScale+.5)))}
     <a target="_blank" rel="noreferrer" href={plate.file}>{t('Original','Oryginał','Original')}<ExternalLink/></a>
    </div><div className="credit"><a href={plate.url} target="_blank" rel="noreferrer">{plate.author}<ArrowUpRight/></a> · <a target="_blank" rel="noreferrer" href={plate.license==='Public domain'?'https://creativecommons.org/publicdomain/mark/1.0/':'https://creativecommons.org/licenses/by/'+plate.license.split(' ').at(-1)+'/'}>{plate.license}</a></div>
    <div className="related">{entries.filter(e=>e.figs.includes(figure)).map(e=><button key={e.id} onClick={()=>visit(e.id)}>{name(e.id)}</button>)}</div></>}
    {modal==='about'&&<div className="info">
     <h3><BookOpen/>{name(item.id)}</h3>
     {[...new Set([...item.refs,...inside.map(e=>e.ref)])].map(id=><a target="_blank" rel="noreferrer" key={id} href={references[id].url}>{references[id].title} · {references[id].author}<ArrowUpRight/></a>)}
     <h3>{t('Atlas coverage','Zakres atlasu','Umfang')}</h3>
     <p>{t('An educational selection of human anatomy. The study notes and translations have not been independently reviewed by a clinician. Boundaries, function and lesion effects vary. This atlas is unsuitable for diagnosis or treatment.','Wybrane struktury anatomiczne człowieka do nauki. Opisy i tłumaczenia nie przeszły niezależnej weryfikacji klinicznej. Granice, funkcje i objawy mogą się różnić. Atlas nie służy do diagnostyki ani leczenia.','Eine Auswahl der menschlichen Anatomie zum Lernen. Texte und Übersetzungen wurden nicht unabhängig klinisch geprüft. Grenzen, Funktionen und Symptome variieren. Der Atlas eignet sich nicht für Diagnostik oder Therapie.')}</p>
     <h3>{t('Models & licenses','Modele i licencje','Modelle & Lizenzen')}</h3>
     <p>{t('Illustrated mode shows approximate cortical fields on folded cutaways. Selected deep structures are drawn from curved cross-sections. Switch to Source under Layers to compare with the original atlas meshes.','Tryb Ilustracja pokazuje przybliżony zasięg pól na fragmentach pofałdowanej kory. Wybrane struktury głębokie wymodelowano z obrysów przekrojów. W menu Warstwy wybierz Źródło, aby porównać je z modelami atlasowymi.','Im Modus Illustration sind die ungefähren Feldgrenzen auf gefalteten Rindenausschnitten zu sehen. Ausgewählte tiefe Strukturen wurden anhand gezeichneter Querschnitte modelliert. Unter Ebenen kannst du zum Vergleich Original wählen.')}</p>
     <p>{t('Brain surfaces and T1 sections come from a single MRI dataset. The modified SPL-PNL segmentation is smoothed and grouped for display. Functional territories are approximate. MRI views use radiological orientation, with right on screen left in axial and coronal views.','Wygładzone powierzchnie mózgowia i przekroje T1 pochodzą z jednego badania MR atlasu SPL-PNL. Obszary funkcjonalne są przybliżone. W przekrojach osiowych i czołowych prawa strona pacjenta jest po lewej.','Geglättete Hirnoberflächen und T1-Schnitte stammen aus einem einzelnen SPL-PNL-Datensatz. Funktionelle Areale sind Näherungen. In axialen und koronaren MRT-Bildern ist rechts im Körper links im Bild.')}</p>
     <a href="https://www.openanatomy.org/atlas-pages/atlas-spl-nac-brain.html" target="_blank" rel="noreferrer">SPL / Open Anatomy · Brigham and Women’s Hospital<ExternalLink/></a><a href="/models/SLICER.txt" target="_blank">3D Slicer License<ExternalLink/></a>
     <p>{t('Nerves, vessels and spinal models are separate Z-Anatomy illustrations. Courses and branches are simplified. Original plates retain historical labels.','Nerwy, naczynia i rdzeń przedstawiono na oddzielnych modelach Z-Anatomy. Przebieg i rozgałęzienia są uproszczone. Ryciny zachowują oryginalne podpisy.','Nerven, Gefäße und Rückenmark sind separate Z-Anatomy-Modelle mit vereinfachten Verläufen. Originalabbildungen enthalten historische Beschriftungen.')}</p>
     <a href="/models/Z-ANATOMY.txt" target="_blank">Z-Anatomy · Lluís Vinent Juanico · CC BY-SA 4.0<ExternalLink/></a>
     <a target="_blank" rel="noreferrer" href="https://neurovault.org/collections/3145/">CIT168 · Pauli, Nili &amp; Tyszka · NeuroVault 3145<ExternalLink/></a>
     <a target="_blank" rel="noreferrer" href="/models/CIT168.txt">CIT168 · MNI152 · 50% · CC0<ExternalLink/></a>
     <p>{t('The MNI maps show group estimates from independent functional, histological and anatomical studies. The faint Harvard-Oxford context is a spatial reference. Boundaries differ between atlases.','Mapy MNI przedstawiają zbiorcze wyniki niezależnych badań czynnościowych, histologicznych i anatomicznych. Tło Harvard-Oxford ułatwia orientację. Granice w atlasach różnią się.','Die MNI-Karten zeigen Gruppenbefunde aus funktionellen, histologischen und anatomischen Studien. Der Harvard-Oxford-Hintergrund dient der Orientierung. Atlasgrenzen variieren.')}</p>
     <a target="_blank" rel="noreferrer" href="/models/MAPS.txt">HMAT · Mayka et al. · Jülich · JHU · Harvard-Oxford · Talairach<ExternalLink/></a>
     <a href="https://github.com/ctrlaltjakub/Neuroanatomy" target="_blank" rel="noreferrer">GitHub · NeuroAtlas<ExternalLink/></a>
    </div>}
   </div></div>
  </dialog>
 </div>
}
createRoot(document.getElementById('root')!).render(<Root/>)
