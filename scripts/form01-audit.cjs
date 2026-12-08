#!/usr/bin/env node
'use strict'
// Local-only FORM/01 deployment readiness checks. Does not deploy or modify files.
const fs=require('node:fs')
const path=require('node:path')
const root=path.resolve(__dirname,'..')
const checks=[]
function check(name,ok,details=''){checks.push({name,ok,details});console.log((ok?'PASS ':'FAIL ')+name+(details?' — '+details:''))}
function exists(rel){return fs.existsSync(path.join(root,rel))}
const packageFile=path.join(root,'package.json')
let pkg={}
try{pkg=JSON.parse(fs.readFileSync(packageFile,'utf8'))}catch{}
check('Package and production build script',Boolean(pkg.scripts?.build))
check('ESLint script',Boolean(pkg.scripts?.lint))
check('3D scene and page',exists('src/components/HeadphoneScene.tsx')&&exists('src/components/ImmersiveScrollExperience.tsx'))
check('Inspection + audio source',exists('src/utils/form01Audio.ts') && exists('src/components/SceneErrorBoundary.tsx'))
const model='public/models/form-01-premium-v4.glb'
if(exists(model)){
  const file=fs.readFileSync(path.join(root,model))
  const magic=file.subarray(0,4).toString('ascii')
  const bytes=file.length
  check('Valid GLB header',magic==='glTF')
  check('3D asset size budget (< 8MB)',bytes<8*1024*1024,(bytes/1048576).toFixed(2)+' MB')
}else check('V4 GLB exists',false,model)
const source=exists('src/components/HeadphoneScene.tsx')?fs.readFileSync(path.join(root,'src/components/HeadphoneScene.tsx'),'utf8'):''
check('Reduced-motion path included',source.includes('prefers-reduced-motion'))
check('Responsive DPR configuration',source.includes('dpr={quality'))
check('No model replacement',source.includes('/models/form-01-premium-v4.glb'))
const bad=checks.filter(c=>!c.ok)
console.log('\nFORM/01 Local Preflight: '+(bad.length?'FAILED':'PASSED')+' ('+(checks.length-bad.length)+'/'+checks.length+')')
console.log('Reminder: local checks do not replace browser, device, Lighthouse, or security testing.')
process.exitCode=bad.length?1:0
