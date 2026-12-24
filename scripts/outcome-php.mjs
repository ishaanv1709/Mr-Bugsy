import {PHP} from '@php-wasm/universal'
import {loadNodeRuntime} from '@php-wasm/node'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const source=execFileSync('git',['-C',process.argv[2],'cat-file','blob','d9520763eb1431ce9c62cf65edefba97747db925:plugins/Goals/Recommendations/HomepageAnalyzer.php'],{encoding:'utf8'}).split('\n').slice(1688,1705).join('\n')
const php=new PHP(await loadNodeRuntime('8.3',{emscriptenOptions:{processId:101}}))
for(const change of [false,true]){
 const f=change?source.replace("array_filter(explode('/', $path))","array_filter(explode('/', $path), fn($s) => $s !== '')"):source
 const r=await php.run({code:`<?php class Example { ${f}
 public function run($path){return $this->discoveryScore(['linkTarget'=>$path,'weight'=>0]);}}
 $example=new Example();
 echo json_encode(array_map([$example,'run'],['/a/0/b','/a/1/b','/a/b']));`})
 console.log(change,r.text)
 assert.deepEqual(JSON.parse(r.text),change?[1,1,3]:[3,1,3])
}
php.exit()
