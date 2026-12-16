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
  | { mode: 'manage' | 'create' | 'edit' }
  | { mode: 'confirm'; action: Action; key: Credential; label: string }
  | { mode: 'issued'; issued: IssueResult }
