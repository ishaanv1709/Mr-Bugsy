// Source-root aliases must point into the importing workspace's own src directory.
export function sourceRoot(path,spec){
 if(!/^[\w-]+(?:\/[\w.-]+)+$/.test(spec)||spec.split('/').some(x=>x.startsWith('.')||x==='node_modules'))return
 const i=('/'+path).lastIndexOf('/src/')
 if(i<0)return
 return path.slice(0,i+4)+spec.replace(/\.js$/,'')
}
