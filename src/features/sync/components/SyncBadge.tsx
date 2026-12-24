import { authStore } from '../../auth/auth'
import { cn } from '../../../lib/cn'
import { syncStatusStore } from '..'

const LABELS = { idle: 'Account', syncing: 'Sincronizzo…', synced: 'Sincronizzato', error: 'Non sincronizzato' } as const

export function SyncBadge({ className }: { className?: string }) {
  const auth = authStore.use()
  const sync = syncStatusStore.use()
  const signedIn = auth.status === 'signed_in'

  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full bg-raised px-3 py-1 text-xs text-muted', className)}>
      {signedIn && (
        <span
          aria-hidden
          className={cn(
            'size-1.5 rounded-full',
            sync.state === 'synced' && 'bg-sage',
            sync.state === 'syncing' && 'animate-pulse bg-sage/60',
            sync.state === 'error' && 'bg-lilac',
            sync.state === 'idle' && 'bg-subtle',
          )}
        />
      )}
      {signedIn ? LABELS[sync.state] : 'Ospite'}
    </span>
  )
}
