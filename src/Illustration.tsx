import {byGroup} from './atlas'
const lobes=<><path d="M5 23C0 20 2 14 5 12C5 8 9 6 13 6C17 3 23 3 26 6C31 5 35 10 35 13C40 16 39 22 35 24C30 26 25 22 21 24C16 26 12 23 11 22Q7 24 5 23Z"/><path d="M5 12q5-2 6 2m4-8q3 1 1 5m10-5q1 4-2 5m11 2q-6-2-6 4m-23 1q3-3 7 0t9-1 6 1 6 2m-18-5q3-3 6-1m-2 6q4 1 6 0M10 6q-1 2 2 4m4 10-1 3"/></>
const lines:Record<string,React.ReactNode>={
 lobes,gyri:<>{lobes}<path d="M13 18q-3-7 6-9M23 15q5-1 6-7M33 15l4 4M19 11l2-6"/></>,
 stem:<><path d="M12 4q6 5 17 2l-5 8q6 1 6 5t-8 5l-1 9-6-1 1-10q-8-4-1-8Z"/><path d="M15 14h10m-9 8q3 2 6 2M14 8l5 4M12 17q9 3 14 0m-13 3q8 3 16-1M19 25l-1 6"/></>,
 cerebellar:<><path d="M17 25Q8 31 4 25T6 12q7-6 13-1 8-7 16 1t1 13q-4 5-11 0-5 5-8 0Z"/><path d="M4 16q6-5 13-3l1 11m5-12q8 0 14 5m-13-3-1 10m-20-4q7-5 14-4m6 0q8 0 15 5M3 23q8-5 14-4m6 0q7 0 14 5M6 26q6-4 12-4m5 0q5-1 11 5m-17-12h6m-5 3h5m-5 4h5"/></>,
 basal:<><path d="M15 8Q6 4 5 13t6 12l5-3q-8-4-6-9l7 3ZM25 8q9-4 10 5t-6 12l-5-3q8-4 6-9l-7 3Z"/><ellipse cx="16" cy="21" rx="3" ry="7"/><ellipse cx="24" cy="21" rx="3" ry="7"/></>,
 thal:<><path d="M19 10C8 1 3 15 9 22S22 24 19 10ZM21 10C32 1 37 15 31 22S18 24 21 10Z"/><path d="M10 12q-3 5 2 8m16-8q4 5-1 9m-12 5 4 5h3l3-6"/></>,
 limbic:<><path d="M29 22C43 5 18 2 8 10S1 24 8 22Q16 9 27 14t-5 8l-11 2q-4 9 6 6Z"/><path d="M7 16q7-9 19-7m0 14-8 3m-6-6q4-6 10-2l-3 3z"/></>,
 csf:<><path d="M19 12Q11 4 6 7t4 10q8 3 1 9l2 3q7-3 6-12ZM21 12q8-8 13-5t-4 10q-8 3-1 9l-2 3q-7-3-6-12Z"/><path d="M19 24v4l-2 3h6l-2-3v-4"/></>,
 white:<><path d="M5 22C-1 12 15 5 24 6S41 17 35 23Q31 26 30 19T18 13 11 23Z"/><path d="M8 16q8-10 21-5M9 19q8-10 20-6M15 20q4-5 11-2l-2 4q-5-2-9 1Z"/></>,
 cord:<><path d="M16 3Q19 17 16 33h8Q21 17 24 3Z"/>{[7,13,19,25].map(y=><path key={y} d={`M18 ${y}q-6 5-12-1m16 1q6 5 12-1`}/>)}</>,
 cn:<><path d="M16 4h8l2 13-4 13h-4l-4-13Z"/>{[6,11,16,21,26].map((y,i)=><path key={y} d={`M18 ${y}Q10 ${y} 5 ${y+i*3-5}M22 ${y}Q30 ${y} 35 ${y+i*3-5}`}/>)}</>,
 arteries:<><path d="M17 32q8-8 3-13t1-9L15 3m6 7 6-7M19 21Q3 10 6 6m14 15q14-5 14-15M12 16l-8-1m24 2 9-3M11 13l1-7m16 10V9M20 24 9 26m11-2 11 2"/></>,
 senses:<><path d="M3 18q17-23 34 0-17 23-34 0Z"/><circle cx="20" cy="18" r="7"/><circle cx="20" cy="18" r="3"/></>
}
const alias:Record<string,string>={motorareas:'gyri',fields:'gyri',mnitemporal:'limbic',bundles:'white',association:'white',brodmann:'gyri',corticalmap:'gyri',deepmap:'basal',radiations:'white',subcortex:'basal',meninges:'white',sulci:'gyri',veins:'arteries',nuclei:'basal',pns:'cn',tracts:'cord'}
export function Illustration({id}:{id:string}){
 const c=byGroup[id].color
 return <svg className="thumb" viewBox="0 0 41 36" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" style={{fill:'color-mix(in srgb,'+c+' 68%,white)',stroke:'color-mix(in srgb,'+c+' 76%,#353448)'}}>{lines[alias[id]??id]}</svg>
}
