import { Activity, Cable, Columns3, Disc3, Dumbbell, Layers, PersonStanding, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import type { Category } from '../data/catalog'
import { cn } from '../lib/cn'
import { safeImageUrl } from '../lib/imageUrl'

const CATEGORY_ICON: Record<Category, LucideIcon> = {
  selectorized: Layers,
  plate_loaded: Disc3,
  cable: Cable,
  free_weight: Dumbbell,
  rack_bench: Columns3,
  bodyweight: PersonStanding,
  functional: Activity,
}

interface MachineImageProps {
  src?: string
  alt: string
  category: Category
  className?: string
}

/**
 * Immagine di un macchinario con:
 * - URL validato (solo https:// o /images/machines/*), altrimenti placeholder
 * - lazy loading + decoding async, nessun layout shift (aspect ratio fisso dal contenitore)
 * - referrerPolicy no-referrer: riduce i blocchi anti-hotlink dei siti dei produttori
 * - onError → placeholder elegante, mai icone "immagine rotta"
 */
export function MachineImage({ src, alt, category, className }: MachineImageProps) {
  const url = safeImageUrl(src, import.meta.env.BASE_URL)
  return (
    <div className={cn('relative aspect-[4/3] overflow-hidden bg-raised', className)}>
      {/* key: se cambia l'URL si riparte da zero (niente stato "errore" ereditato) */}
      {url ? <LoadedImage key={url} url={url} alt={alt} category={category} /> : <Placeholder category={category} />}
    </div>
  )
}

function LoadedImage({ url, alt, category }: { url: string; alt: string; category: Category }) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading')
  if (status === 'error') return <Placeholder category={category} />
  return (
    <>
      {status === 'loading' && <Placeholder category={category} pulse />}
      <img
        src={url}
        alt={alt}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        draggable={false}
        onLoad={() => setStatus('loaded')}
        onError={() => setStatus('error')}
        className={cn(
          'absolute inset-0 size-full object-cover transition-opacity duration-300',
          status === 'loaded' ? 'opacity-100' : 'opacity-0',
        )}
      />
    </>
  )
}

function Placeholder({ category, pulse }: { category: Category; pulse?: boolean }) {
  const Icon = CATEGORY_ICON[category]
  return (
    <div
      aria-hidden
      className={cn(
        'absolute inset-0 grid place-items-center bg-gradient-to-br from-raised via-surface to-canvas',
        pulse && 'animate-pulse',
      )}
    >
      <div className="absolute -top-6 -right-6 size-24 rounded-full bg-sage/5 blur-xl" />
      <Icon className="size-9 text-sage/45" strokeWidth={1.25} />
    </div>
  )
}
