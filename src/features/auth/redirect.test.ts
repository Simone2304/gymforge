import { describe, expect, it } from 'vitest'
import { readAuthRedirect } from './redirect'

const loc = (search = '', hash = '') => ({ pathname: '/gymforge/', search, hash })

describe('readAuthRedirect', () => {
  it('URL normale: niente da fare', () => {
    expect(readAuthRedirect(loc('', '#/schede'))).toEqual({ hasCode: false, failed: false, cleanUrl: null })
    expect(readAuthRedirect(loc())).toEqual({ hasCode: false, failed: false, cleanUrl: null })
  })

  it('ritorno PKCE: rileva il codice e lo toglie dall\'URL', () => {
    expect(readAuthRedirect(loc('?code=abc123', ''))).toEqual({ hasCode: true, failed: false, cleanUrl: '/gymforge/' })
    expect(readAuthRedirect(loc('?code=abc&utm=x', '#/account')).cleanUrl).toBe('/gymforge/?utm=x#/account')
  })

  it('errore in query', () => {
    const r = readAuthRedirect(loc('?error=access_denied&error_description=%3Cb%3Ex%3C%2Fb%3E'))
    expect(r).toEqual({ hasCode: false, failed: true, cleanUrl: '/gymforge/' })
  })

  it('errore nel fragment: non diventa una rotta e porta all\'account', () => {
    const r = readAuthRedirect(loc('', '#error=server_error&error_code=unexpected_failure&error_description=Clicca+qui'))
    expect(r).toEqual({ hasCode: false, failed: true, cleanUrl: '/gymforge/#/account' })
  })

  it('fragment con token (flusso implicito, non usato) viene scartato', () => {
    expect(readAuthRedirect(loc('', '#access_token=eyJ.x.y&refresh_token=z')).cleanUrl).toBe('/gymforge/#/')
  })
})
