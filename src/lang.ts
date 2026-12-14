import {createContext,useContext} from 'react'
import {mappedLabels} from './mappedData.ts'
import {notes,captions,relationshipNotes} from './mappedData.ts'
import {byId,byGroup,plates} from './atlas.ts'
export type Lang='en'|'pl'|'de'
export const LangContext=createContext<Lang>('en')
const groupText=`lobes|Kresomózgowie|Großhirn
gyri|Obszary kory|Kortexareale
limbic|Układ limbiczny|Limbisches System
basal|Jądra podstawne|Basalganglien
subcortex|Jądra podkorowe|Subkortikale Kerne
thal|Międzymózgowie|Zwischenhirn
stem|Pień mózgu|Hirnstamm
cerebellar|Móżdżek|Kleinhirn
white|Istota biała|Weiße Substanz
csf|Układ komorowy|Ventrikelsystem
cn|Nerwy czaszkowe|Hirnnerven
nuclei|Jądra pnia mózgu|Hirnstammkerne
senses|Narządy zmysłów|Sinnesorgane
cord|Rdzeń kręgowy|Rückenmark
tracts|Drogi rdzeniowe|Rückenmarksbahnen
pns|Nerwy obwodowe|Periphere Nerven
arteries|Tętnice mózgowia|Hirnarterien
veins|Zatoki żylne|Venöse Sinus
meninges|Opony mózgowo-rdzeniowe|Hirnhäute
sulci|Bruzdy mózgu|Hirnfurchen
Left lateral|Od lewej|Von links
Right lateral|Od prawej|Von rechts
Anterior|Od przodu|Von vorne
Posterior|Od tyłu|Von hinten
Superior|Od góry|Von oben
Inferior|Od dołu|Von unten
Free view|Widok swobodny|Freie Ansicht`
function read(source:string){
 return Object.fromEntries(source.trim().split('\n').filter(Boolean).map(s=>{
 const [key,...text]=s.split('|')
 return [key,text]
 }))
}
export const relationshipMap=read(relationshipNotes)
export const noteMap=read(notes),figureMap=read(captions),groupMap=read(groupText+"\n"+mappedLabels)
export const useLang=()=>{
 const lang=useContext(LangContext)
 const index=lang==='pl'?0:lang==='de'?1:-1
 const t=(en:string,pl:string,de:string)=>[en,pl,de][index+1]
 const name=(key:string):string=>byId[key]?.members?group(byId[key].group):noteMap[key]?.[index]??byId[key]?.name??key
 const group=(key:string)=>groupMap[key]?.[index]??byGroup[key]?.name??key
 const fig=(key:string)=>figureMap[key]?.[index]??plates[key]?.title
 return {lang,index,t,name,group,fig}
}
