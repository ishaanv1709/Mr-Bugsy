// Demo remediation: every invoice lookup includes the authenticated tenant.
export async function getInvoice(prisma,session,id){
  if(!session.userId||!session.tenantId)throw new Error('Sign in');
  return prisma.invoice.findFirst({where:{id,tenantId:session.tenantId}});
}
