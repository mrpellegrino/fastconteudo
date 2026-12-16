export interface SiteInput {
  id: string
  name: string
  origins: string[]
}

export interface Site extends SiteInput {
  clientId: string | null
  hasSecret: boolean
}

export type Credential = 'client' | 'secret' | 'both'
export type Action = 'rotate' | 'revoke'
export interface IssueResult {
  site: Site
  clientId?: string
  clientSecret?: string
  secret?: string
}

export type ManagerView =
  | { mode: 'manage' | 'create' | 'edit' | 'connect' }
  | { mode: 'confirm'; action: Action; key: Credential; label: string }
  | { mode: 'issued'; issued: IssueResult }

export interface ConnectionInput {
  name: string
  access: 'read' | 'write'
  days: 30 | 90 | 365
}

export interface Connection {
  id: string
  site: string
  name: string
  access: ConnectionInput['access']
  createdAt: string
  expiresAt: string
  setupExpiresAt: string
  activatedAt: string | null
  lastUsedAt: string | null
  revokedAt: string | null
  status: 'pending' | 'active' | 'expired' | 'revoked'
}

export interface SetupLink {
  connection: Connection
  setupPath: string
}
