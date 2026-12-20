export default function handler(request,response){
  response.setHeader('Cache-Control','no-store');
  if(request.method!=='GET')return response.status(405).json({error:'GET only'});
  if(request.headers.authorization==='Bearer demo-owner')return response.status(200).json({invoice:'demo-invoice-1',customer:'A',marker:'demo-owned-marker-1'});
  if(request.headers.authorization==='Bearer demo-other')return response.status(403).json({error:'forbidden'});
  return response.status(401).json({error:'unauthorized'});
}
