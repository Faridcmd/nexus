import type { OwnMethod } from '@shared/contract'

type Access = 'local' | 'account' | 'session'

/**
 * Authorization at the host boundary.
 *
 * "local" means the operation is scoped to this desktop installation and keeps working
 * in the explicitly supported continue-without-account mode.
 * "account" means the caller must have a resolved signed-in account.
 * "session" means local sessions remain usable without an account, but cloud sessions
 * must belong to a resolved account.
 *
 * Record<OwnMethod, Access> makes every host-owned method require an explicit classification
 * at compile time. Unknown runtime names fail closed.
 */
const methodAccess: Record<OwnMethod, Access> = {
  'host.state': 'local',
  'host.looked': 'local',

  'auth.signIn': 'local',
  'auth.useKey': 'local',
  'auth.cancel': 'local',
  'auth.retry': 'local',
  'auth.signOut': 'local',
  'auth.continueWithout': 'local',
  'auth.switchOrg': 'account',

  'latex.open': 'local',
  'latex.keep': 'local',
  'latex.close': 'local',
  'latex.compile': 'local',
  'latex.cancel': 'local',
  'latex.pdf': 'local',
  'latex.toPdf': 'local',
  'latex.toSource': 'local',

  'local.agents': 'local',
  'local.search': 'local',
  'local.projectFolders': 'local',
  'local.startRequests': 'local',
  'local.answerStart': 'local',
  'local.folder': 'local',
  'local.folderGone': 'local',
  'local.trustFolder': 'local',
  'local.forgetSites': 'local',
  'local.shareMemory': 'local',
  'local.opened': 'local',
  'local.retry': 'local',
  'local.updateNow': 'local',
  'local.desktopData': 'local',
  'local.history': 'local',

  'code.suggestCheck': 'account',
  'code.suggest': 'local',
  'code.blame': 'local',
  'code.open': 'local',
  'code.change': 'local',
  'code.saved': 'local',
  'code.close': 'local',
  'code.keep': 'local',
  'code.hover': 'local',
  'code.definition': 'local',
  'code.complete': 'local',
  'code.format': 'local',

  'plans.state': 'account',
  'plans.readAgain': 'account',
  'plans.approve': 'account',
  'plans.cancel': 'account',
  'plans.takeCopied': 'account',
  'plans.runs': 'account',
  'plans.give': 'account',
  'plans.startBots': 'account',
  'plans.forget': 'account',

  'project.folder': 'local',
  'project.files': 'local',
  'project.changes': 'local',
  'project.read': 'local',
  'project.carryTrust': 'account',

  'remote.view': 'account',
  'remote.set': 'account',
  'remote.answer': 'account',
  'remote.sameNetwork': 'account',
  'remote.controller': 'account',
  'remote.dismiss': 'account',
  'remote.requestApproval': 'account',
  'remote.confirmApprover': 'account',
  'remote.trustGateway': 'account',
  'remote.approveDevice': 'account',
  'remote.controlledFrom': 'account',

  'secrets.active': 'session',
  'secrets.revoke': 'session',
}

export const classifiedHostMethods = Object.keys(methodAccess)

export function hostMethodAccess(method: string): Access | 'deny' {
  return Object.hasOwn(methodAccess, method) ? methodAccess[method as OwnMethod] : 'deny'
}

function secretSessionParams(method: string, params: unknown, signedIn: boolean): boolean {
  if (typeof params !== 'object' || params === null) return false
  const value = params as { session?: unknown; cloud?: unknown; seen?: unknown; secrets?: unknown }
  if (typeof value.session !== 'string' || value.session.length === 0 || value.session.length > 256) return false
  if (typeof value.cloud !== 'boolean') return false
  if (value.cloud && !signedIn) return false

  if (method === 'secrets.active') {
    return value.seen === undefined || (typeof value.seen === 'string' && value.seen.length <= 1_000_000)
  }

  if (!Array.isArray(value.secrets) || value.secrets.length > 1_000) return false
  return value.secrets.every((secret) => {
    if (typeof secret !== 'object' || secret === null) return false
    const item = secret as { id?: unknown; thread?: unknown }
    if (typeof item.id !== 'string' || item.id.length === 0 || item.id.length > 256) return false
    if (typeof item.thread !== 'string' || item.thread.length === 0 || item.thread.length > 256) return false
    // A local engine request may revoke only entries belonging to the exact session
    // requested by the caller. Cloud machines are already resolved through this account.
    return value.cloud || item.thread === value.session
  })
}

/** Only build notices are intentionally available without a resolved account. */
export function mayCallRestMethod(method: string, signedIn: boolean, known: boolean): boolean {
  if (!known) return false
  if (method === 'notices.list') return true
  return signedIn
}

export function mayCallHostMethod(method: string, params: unknown, signedIn: boolean): boolean {
  const access = hostMethodAccess(method)
  if (access === 'deny') return false
  if (access === 'account') return signedIn
  if (access === 'session') return secretSessionParams(method, params, signedIn)
  return true
}
