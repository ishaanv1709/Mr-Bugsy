export default function handler(request,response){
  response.setHeader('Cache-Control','no-store');
  if(request.method!=='GET')return response.status(405).json({error:'GET only'});
  if(!['Bearer demo-owner','Bearer demo-other'].includes(request.headers.authorization))return response.status(401).json({error:'unauthorized'});
  // Intentional fixture: both demo accounts receive the same invented record.
  return response.status(200).json({invoice:'demo-invoice-1',customer:'A',marker:'demo-owned-marker-1'});
}
