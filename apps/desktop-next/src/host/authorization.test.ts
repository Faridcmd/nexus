import { describe, expect, it } from 'vitest'
import { classifiedHostMethods, hostMethodAccess, mayCallHostMethod, mayCallRestMethod } from './authorization'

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
  it('allows only build notices without a resolved account', () => {
    expect(mayCallRestMethod('notices.list', false, true)).toBe(true)
    for (const method of ['notices.dismiss', 'notices.crash', 'billing.plans', 'orgs.list', 'team.presence', 'secrets.list', 'unknown.method']) {
      expect(mayCallRestMethod(method, false, true), method).toBe(false)
      expect(mayCallRestMethod(method, true, true), method).toBe(true)
    }
    expect(mayCallRestMethod('unknown.method', true, false)).toBe(false)
  })

  it('classifies every currently declared host-owned method', () => {
    for (const method of [...accountMethods, ...localMethods, 'secrets.active', 'secrets.revoke']) {
      expect(hostMethodAccess(method), method).not.toBe('deny')
    }
    expect(classifiedHostMethods).toHaveLength(71)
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
      const params = method === 'secrets.active'
        ? { session: 'local-session', cloud: false }
        : { session: 'local-session', cloud: false, secrets: [{ id: 'secret-1', thread: 'local-session' }] }
      expect(mayCallHostMethod(method, params, false), method).toBe(true)
      expect(mayCallHostMethod(method, { ...params, cloud: true }, false), method).toBe(false)
      expect(mayCallHostMethod(method, { ...params, cloud: true }, true), method).toBe(true)
    }
  })

  it('prevents a local secret-revoke request from crossing session boundaries', () => {
    expect(mayCallHostMethod('secrets.revoke', {
      session: 'session-a', cloud: false,
      secrets: [{ id: 'secret-1', thread: 'session-b' }],
    }, false)).toBe(false)
    expect(mayCallHostMethod('secrets.revoke', {
      session: 'session-a', cloud: false,
      secrets: [{ id: 'secret-1', thread: 'session-a' }],
    }, false)).toBe(true)
  })

  it('rejects malformed or oversized secret-session requests', () => {
    expect(mayCallHostMethod('secrets.active', { session: '', cloud: false }, false)).toBe(false)
    expect(mayCallHostMethod('secrets.active', { session: 's', cloud: 'false' }, false)).toBe(false)
    expect(mayCallHostMethod('secrets.revoke', {
      session: 's', cloud: false, secrets: Array.from({ length: 1001 }, (_, i) => ({ id: String(i), thread: 's' })),
    }, false)).toBe(false)
  })

  it('denies unclassified method names by default', () => {
    expect(hostMethodAccess('remote.escalate')).toBe('deny')
    expect(mayCallHostMethod('remote.escalate', {}, true)).toBe(false)
  })
})
