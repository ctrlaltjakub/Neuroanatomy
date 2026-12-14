import {defineConfig} from '@playwright/test'
import {existsSync} from 'node:fs'
export default defineConfig({
 testDir:'./tests',
 workers:1,
 timeout:240000,
 expect:{timeout:45000},
 use:{baseURL:process.env.ATLAS_URL||'http://localhost:4174',launchOptions:{executablePath:existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined,args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']}},
 webServer:process.env.ATLAS_URL?undefined:{command:'npm run preview -- --port 4174',port:4174,reuseExistingServer:true}
})
