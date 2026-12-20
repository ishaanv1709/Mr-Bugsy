#!/usr/bin/env node
import {fileURLToPath} from 'node:url';
console.log(process.platform,process.arch,process.version);
if(Number(process.versions.node.split('.')[0])<20)throw Error('Install Node 20 or later.');
try{
  const {Client}=await import('@modelcontextprotocol/client');
  const {StdioClientTransport}=await import('@modelcontextprotocol/client/stdio');
  const {browserExecutable}=await import('../browser.js');
  const client=new Client({name:'doctor',version:'1.0.0'},{versionNegotiation:{mode:'auto'}});
  const local=path=>fileURLToPath(new URL(path,import.meta.url));
  try{
    await client.connect(new StdioClientTransport({command:process.execPath,args:[local('../mcp.js')]}));
    const {tools}=await client.listTools();
    const {prompts}=await client.listPrompts();
    const report=await client.callTool({name:'review_saas_product',arguments:{source_type:'folder',source:local('../examples/demo-app'),resources:['invoices']}});
    if(tools.length!==22||!prompts.some(p=>p.name==='launch_audit')||!report.structuredContent?.launchPlan?.boundaries.length)throw Error('Unexpected tool, prompt or fixture response.');
    console.log('Connected',client.getServerVersion(),tools.length,'tools, launch_audit, invoice review OK');
    console.log('Browser path (launch untested)',browserExecutable()||'Install Chrome or Edge or set MCP_BROWSER_PATH.');
  }finally{await client.close()}
}catch(e){console.error(e.message,'Check dependencies with npm install in the extracted folder.');process.exitCode=1}
