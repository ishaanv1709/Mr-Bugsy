// One local simulation. The caller supplies identities and a trusted clock.
export function workspace(owner, now = Date.now) {
  if (!owner) throw Error('Owner required')
  const members = new Map([[owner, 'owner']])
  const invites = new Map()
  const documents = new Map()
  let next = 0
  const editor = user => ['owner', 'editor'].includes(members.get(user))
  return {
    invite(actor, user, role, ttl) {
      if (actor !== owner || !user || members.has(user) || !['reader', 'editor'].includes(role)
          || !Number.isSafeInteger(ttl) || ttl <= 0) return null
      const expiry = now() + ttl
      if (!Number.isSafeInteger(expiry)) return null
      const id = ++next
      invites.set(id, { user, role, expiry })
      return id
    },
    accept(id, user) {
      const invitation = invites.get(id)
      if (!invitation || invitation.user !== user) return false
      invites.delete(id)
      const time = now()
      if (!Number.isSafeInteger(time) || time >= invitation.expiry || members.has(user)) return false
      members.set(user, invitation.role)
      for (const [key, pending] of invites) if (pending.user === user) invites.delete(key)
      return true
    },
    role(user) { return members.get(user) ?? null },
    remove(actor, user) {
      if (actor !== owner || user === owner || !members.delete(user)) return false
      for (const doc of documents.values()) {
        doc.grants.delete(user)
        if (doc.owner === user) { doc.owner = owner; doc.grants.clear() }
      }
      return true
    },
    create(user, id) {
      if (!id || !editor(user) || documents.has(id)) return false
      documents.set(id, { owner: user, grants: new Set() })
      return true
    },
    share(actor, id, user) {
      const doc = documents.get(id)
      if (!doc || doc.owner !== actor || !members.has(user)) return false
      doc.grants.add(user)
      return true
    },
    read(user, id) {
      const doc = documents.get(id)
      return Boolean(doc && members.has(user) && (doc.owner === user || doc.grants.has(user)))
    },
    move(actor, id, target) {
      const doc = documents.get(id)
      if (!doc || doc.owner !== actor || actor === target || !editor(target)) return false
      doc.owner = target
      doc.grants.clear()
      return true
    }
  }
}
