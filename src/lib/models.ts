export type Language = 'en' | 'pt'
export type Direction = 'en-pt' | 'pt-en'

type Model = {
  id: string
  /** Pinned so an upstream change can't invalidate or alter the offline copy. */
  revision: string
  /** Target-language tag for multilingual models. */
  prefix: string
}

export const MODELS: Record<Direction, Model> = {
  'en-pt': {
    id: 'Xenova/opus-mt-en-ROMANCE',
    revision: '9d2ba69ac80c8e8453c3d9a1e2323a0e7b8ca3cd',
    prefix: '>>pt_br<< ',
  },
  'pt-en': {
    id: 'Xenova/opus-mt-ROMANCE-en',
    revision: 'f60feaabe8bb435a5871e7702b25f53a01e770f8',
    prefix: '',
  },
}

export const DIRECTIONS = Object.keys(MODELS) as Direction[]
