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
 * Unknown methods fail closed. Add every new OwnMethod to exactly one set below.
 */
const localMethods = new Set<OwnMethod>([
  'host.state', 'host.looked',
  'auth.signIn', 'auth.useKey', 'auth.cancel', 'auth.retry', 'auth.signOut', 'auth.continueWithout',
  'latex.open', 'latex.keep', 'latex.close', 'latex.compile', 'latex.cancel', 'latex.pdf', 'latex.toPdf', 'latex.toSource',
  'local.agents', 'local.search', 'local.projectFolders', 'local.startRequests', 'local.answerStart',
  'local.folder', 'local.folderGone', 'local.trustFolder', 'local.forgetSites', 'local.shareMemory',
  'local.opened', 'local.retry', 'local.updateNow', 'local.desktopData', 'local.history',
  'code.suggest', 'code.blame', 'code.open', 'code.change', 'code.saved', 'code.close', 'code.keep',
  'code.hover', 'code.definition', 'code.complete', 'code.format',
  'project.folder', 'project.files', 'project.changes', 'project.read',
])

const accountMethods = new Set<OwnMethod>([
  'auth.switchOrg', 'code.suggestCheck', 'project.carryTrust',
  'plans.state', 'plans.readAgain', 'plans.approve', 'plans.cancel', 'plans.takeCopied',
  'plans.runs', 'plans.give', 'plans.startBots', 'plans.forget',
  'remote.view', 'remote.set', 'remote.answer', 'remote.sameNetwork', 'remote.controller',
  'remote.dismiss', 'remote.requestApproval', 'remote.confirmApprover', 'remote.trustGateway',
  'remote.approveDevice', 'remote.controlledFrom',
])

const sessionMethods = new Set<OwnMethod>(['secrets.active', 'secrets.revoke'])

export function hostMethodAccess(method: string): Access | 'deny' {
  if (localMethods.has(method as OwnMethod)) return 'local'
  if (accountMethods.has(method as OwnMethod)) return 'account'
  if (sessionMethods.has(method as OwnMethod)) return 'session'
  return 'deny'
}

export function mayCallHostMethod(method: string, params: unknown, signedIn: boolean): boolean {
  const access = hostMethodAccess(method)
  if (access === 'deny') return false
  if (access === 'account') return signedIn
  if (access === 'session') {
    const cloud = typeof params === 'object' && params !== null && 'cloud' in params
      ? (params as { cloud?: unknown }).cloud === true
      : false
    return !cloud || signedIn
  }
  return true
}

/** A compile-time tripwire: the policy only accepts real host-owned method names. */
export type ClassifiedHostMethod = OwnMethod
