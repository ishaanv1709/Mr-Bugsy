import ts from 'typescript'
import {chromium} from 'playwright'
import {browserExecutable} from '../browser.js'

// Only a whitelist of native, non-network field constraints crosses into Chromium.
export function fields(files){
 const out=[]
 for(const file of files){
  if(!/\.[jt]sx$/.test(file.path)||!file.content.includes('<input'))continue
  const tree=ts.createSourceFile(file.path,file.content,ts.ScriptTarget.Latest,true)
  if(tree.parseDiagnostics.length)continue
  function visit(n){
   if(out.length>=100)return
   if((ts.isJsxSelfClosingElement(n)||ts.isJsxOpeningElement(n))&&n.tagName.getText()==='input'){
    const props=n.attributes.properties
    if(props.some(ts.isJsxSpreadAttribute))return
    const attr=k=>props.find(x=>x.name.getText()===k)
    if(['readOnly','disabled','pattern','multiple'].some(attr))return
    const type=attr('type')?.initializer
    if(attr('type')&&(!type||!ts.isStringLiteral(type)))return
    const kind=type?.text??'text'
    if(!['text','tel','search','email','url','number','password'].includes(kind))return
    const req=attr('required')
    if(req?.initializer&&!['{true}','{false}'].includes(req.initializer.getText()))return
    const sizes={}
    for(const k of ['minLength','maxLength']){
     const val=attr(k)?.initializer?.getText()
     if(!val)continue
     if(!/^(?:"\d+"|'\d+'|\{\d+\})$/.test(val))return
     sizes[k]=Number(val.slice(1,-1))
     if(!Number.isSafeInteger(sizes[k])||sizes[k]>100000)return
    }
    out.push({site:file.path+':'+(tree.getLineAndCharacterOfPosition(n.getStart()).line+1),kind,required:!!req&&req.initializer?.getText()!=='{false}',...sizes})
   }
   ts.forEachChild(n,visit)
  }
  visit(tree)
 }
 return out
}
export async function replayFields(files){
 const input=fields(files)
 let browser,rows=[],reason
 const scope='Native attributes recreated offline. No app scripts, submission, server validation or customer data. Optional empty values are observations only.'
 try{
  if(input.length){
   const executablePath=browserExecutable()
   if(!executablePath)throw Error()
   browser=await chromium.launch({executablePath,headless:true,timeout:45000})
   const page=await browser.newPage({offline:true})
   rows=await page.evaluate(data=>data.map(f=>{
    const field=document.createElement('input')
    field.type=f.kind
    field.required=f.required
    for(const k of ['minLength','maxLength'])if(k in f)field.setAttribute(k,String(f[k]))
    document.body.append(field)
    const blankAccepted=field.checkValidity()
    field.value='not-an-address'
    const invalidAddressAccepted=['email','url'].includes(f.kind)?field.checkValidity():null
    const conflict=f.required&&f.maxLength!==undefined&&['email','url','password','search','text','tel'].includes(f.kind)&&Math.max(1,f.minLength??0)>f.maxLength
    return {...f,blankAccepted,invalidAddressAccepted,conflict}
   }),input)
  }
 }catch{rows=[];reason=browser?'Browser evaluation unavailable':'Browser unavailable or startup timed out'}finally{await browser?.close()}
 return {reason,checked:rows.length,unknown:input.length-rows.length,conflicts:rows.filter(x=>x.conflict).length,rows,scope}
}
