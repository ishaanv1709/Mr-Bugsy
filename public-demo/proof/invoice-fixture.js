// Intentional demo fixture: this lookup has no customer scope.
export async function getInvoice(prisma,session,id){
  if(!session.userId)throw new Error('Sign in');
  return prisma.invoice.findUnique({where:{id}});
}
