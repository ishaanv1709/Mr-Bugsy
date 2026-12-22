import vue from '@vitejs/plugin-vue'
export default {
 plugins:[vue(),{
  name:'bugsy-loaded-source', enforce:'post',
  transform(code,id){
   if(!id.startsWith('/work/app/')||!/[.](?:[cm]?[jt]sx?|vue)$/.test(id)||id.includes('/node_modules/'))return null
   return {code:code+'\n;globalThis.__bugsyModuleLoaded?.('+JSON.stringify(id)+');\n',map:null}
  }
 }],
 resolve:{alias:{'@':process.env.BUGSY_SRC}},
 test:{environment:'jsdom', watch:false, isolate:true,setupFiles:['/work/trace.mjs']}
}
