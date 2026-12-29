export type Bump = 'major' | 'minor' | 'patch'

export interface Commit {
  readonly hash: string
  readonly subject: string
}
