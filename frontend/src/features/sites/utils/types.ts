export interface SiteInput {
  id: string
  name: string
  origins: string[]
}

export interface Site extends SiteInput {
  hasApiKey: boolean
  hasSecret: boolean
}

export type Credential = 'apiKey' | 'secret' | 'both'
export type Action = 'rotate' | 'revoke'
export interface IssueResult {
  site: Site
  apiKey?: string
  secret?: string
}

export type ManagerView =
  | { mode: 'manage' | 'create' | 'edit' }
  | { mode: 'confirm'; action: Action; key: Credential; label: string }
  | { mode: 'issued'; issued: IssueResult }
