import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({plugins:[react()],build:{
 chunkSizeWarningLimit:700,
 rollupOptions:{output:{manualChunks(id){
  if(id.includes('/node_modules/three'))return 'scene'
  if(id.includes('src/entries')||id.includes('src/locales'))return 'study'
 }}}
}})
