import { defineConfig } from '@playwright/test';
const gpu=process.env.CI?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist'];
export default defineConfig({
  testDir:'tests', fullyParallel:true, workers:4, timeout:60000, reporter:'list',
  use:{ baseURL:'http://localhost:4173', viewport:process.env.CI?{width:800,height:450}:{width:1280,height:720} },
  webServer:{ command:'node tests/serve.js', url:'http://localhost:4173', reuseExistingServer:!process.env.CI },
  projects:[
    { name:'chromium', use:{ browserName:'chromium', channel:'chromium', launchOptions:{ args:[...gpu,'--autoplay-policy=no-user-gesture-required'] } } },
    { name:'firefox', use:{ browserName:'firefox' } }
  ]
});
