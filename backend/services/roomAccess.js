// The original single-account rooms have no ownerKey. Only the local administrator
// can manage them. Each Entra workspace is tied to its stable tenant/object ID pair.
export function roomScope(session) {
  return session.provider === 'local' ? {} : { ownerKey: session.hostKey };
}
