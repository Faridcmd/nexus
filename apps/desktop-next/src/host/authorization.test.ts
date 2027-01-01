import { describe, expect, it } from 'vitest'
import { hostMethodAccess, mayCallHostMethod } from './authorization'

const accountMethods = [
  'auth.switchOrg', 'code.suggestCheck', 'project.carryTrust',
  'plans.state', 'plans.readAgain', 'plans.approve', 'plans.cancel', 'plans.takeCopied',
  'plans.runs', 'plans.give', 'plans.startBots', 'plans.forget',
  'remote.view', 'remote.set', 'remote.answer', 'remote.sameNetwork', 'remote.controller',
  'remote.dismiss', 'remote.requestApproval', 'remote.confirmApprover', 'remote.trustGateway',
  'remote.approveDevice', 'remote.controlledFrom',
]

const localMethods = [
  'host.state', 'host.looked',
  'auth.signIn', 'auth.useKey', 'auth.cancel', 'auth.retry', 'auth.signOut', 'auth.continueWithout',
  'latex.open', 'latex.keep', 'latex.close', 'latex.compile', 'latex.cancel', 'latex.pdf', 'latex.toPdf', 'latex.toSource',
  'local.agents', 'local.search', 'local.projectFolders', 'local.startRequests', 'local.answerStart',
  'local.folder', 'local.folderGone', 'local.trustFolder', 'local.forgetSites', 'local.shareMemory',
  'local.opened', 'local.retry', 'local.updateNow', 'local.desktopData', 'local.history',
  'code.suggest', 'code.blame', 'code.open', 'code.change', 'code.saved', 'code.close', 'code.keep',
  'code.hover', 'code.definition', 'code.complete', 'code.format',
  'project.folder', 'project.files', 'project.changes', 'project.read',
]

describe('host method authorization policy', () => {
  it('classifies every currently declared host-owned method', () => {
    for (const method of [...accountMethods, ...localMethods, 'secrets.active', 'secrets.revoke']) {
      expect(hostMethodAccess(method), method).not.toBe('deny')
    }
    expect(new Set([...accountMethods, ...localMethods, 'secrets.active', 'secrets.revoke']).size).toBe(71)
  })

  it('requires a resolved account for account-scoped methods', () => {
    for (const method of accountMethods) {
      expect(mayCallHostMethod(method, {}, false), method).toBe(false)
      expect(mayCallHostMethod(method, {}, true), method).toBe(true)
    }
  })

  it('preserves local-only desktop operations without an account', () => {
    for (const method of localMethods) {
      expect(mayCallHostMethod(method, {}, false), method).toBe(true)
    }
  })

  it('requires an account only when secret operations target a cloud session', () => {
    for (const method of ['secrets.active', 'secrets.revoke']) {
      expect(mayCallHostMethod(method, { cloud: false }, false), method).toBe(true)
      expect(mayCallHostMethod(method, { cloud: true }, false), method).toBe(false)
      expect(mayCallHostMethod(method, { cloud: true }, true), method).toBe(true)
    }
  })

  it('denies unclassified method names by default', () => {
    expect(hostMethodAccess('remote.escalate')).toBe('deny')
    expect(mayCallHostMethod('remote.escalate', {}, true)).toBe(false)
  })
})
