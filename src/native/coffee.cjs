// Mocha + jsdom for paired AngularJS CoffeeScript services with project-owned expectations.
const {JSDOM}=require('jsdom')
const fs=require('node:fs')
const path=require('node:path')
const coffee=require('coffeescript')
const Mocha=require('mocha')
const {window:w}=new JSDOM('<html><head></head><body></body></html>',{runScripts:'outside-only',url:'http://localhost/'})
const source=process.argv[2].replace(/\.spec\.coffee$/,'.coffee')
const read=f=>fs.readFileSync(f,'utf8')
const run=f=>w.eval(coffee.compile(read(f)))
const suite=new Mocha({reporter:'xunit',reporterOptions:{output:'/work/report.xml'}})
suite.suite.emit('pre-require',w,source,suite)
w.mocha=suite
w.eval(read(require.resolve('jquery')))
w.eval(read(require.resolve('angular/angular.js')))
w.eval(read(require.resolve('angular-mocks/angular-mocks.js')))
w.eval(read(require.resolve('chai/chai.js')))
w.eval(read(require.resolve('chai-jquery')))
w.expect=w.chai.expect
w._=require('lodash')
w.moment=require('moment')
const body=read(source)
const moduleName=body.match(/angular\.module\(["']([\w.-]+)["']\)/)?.[1]
if(!moduleName)throw Error('Angular module not found')
w.angular.module(moduleName,[])
const namespace=body.match(/(\w+)\s*=\s*@\.(\w+)/)?.[2]
if(namespace)w[namespace]={}
for(const p of ['app/coffee/classes.coffee','src/classes.coffee'])if(fs.existsSync(p)){
 for(const match of read(p).matchAll(/@\.(\w+)\.\w+\s*=/g))w[match[1]]??={}
 run(p)
}
run(source)
fs.writeFileSync('/work/reached',path.resolve(source))
run(process.argv[2])
suite.run(failures=>{process.exitCode=failures?1:0;w.close()})
