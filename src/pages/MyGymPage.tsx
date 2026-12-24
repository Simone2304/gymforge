import { PackagePlus, Search, SearchX, SlidersHorizontal, X } from 'lucide-react'
import { useCallback, useDeferredValue, useMemo, useState } from 'react'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import {
  BRAND_LABELS,
  BRANDS,
  CATALOG,
  CATEGORIES,
  CATEGORY_LABELS,
  MUSCLE_GROUPS,
  MUSCLE_LABELS,
  STARTER_IDS,
} from '../data/catalog'
import { Chip, ChipRow } from '../features/gym/components/ChipRow'
import { GymSwitcher } from '../features/gym/components/GymSwitcher'
import { MachineCard } from '../features/gym/components/MachineCard'
import { EMPTY_FILTERS, filterMachines, groupByBrand, type MachineFilters } from '../features/gym/filterMachines'
import { activeGym, addEquipment, clearEquipment, toggleEquipment } from '../features/gym/gymState'
import { updateGymState, useGymState } from '../features/gym/gymStore'
import { cn } from '../lib/cn'

export function MyGymPage() {
  const gym = activeGym(useGymState())
  const selected = useMemo(() => new Set(gym.equipmentIds), [gym.equipmentIds])

  const [filters, setFilters] = useState<MachineFilters>(EMPTY_FILTERS)
  const [showFilters, setShowFilters] = useState(false)
  const deferred = useDeferredValue(filters)

  const groups = useMemo(() => groupByBrand(filterMachines(CATALOG, deferred, selected)), [deferred, selected])
  const resultCount = groups.reduce((n, [, ms]) => n + ms.length, 0)

  const set = <K extends keyof MachineFilters>(key: K, value: MachineFilters[K]) =>
    setFilters((f) => ({ ...f, [key]: value }))
  const activeFilterCount = [filters.brand, filters.muscle, filters.category].filter(Boolean).length
  const isFiltered = activeFilterCount > 0 || filters.query.trim() !== '' || filters.onlySelected

  const onToggle = useCallback((id: string) => updateGymState((s) => toggleEquipment(s, id)), [])

  return (
    <>
      <PageHeader
        eyebrow="La mia palestra"
        title="Cosa c'è in sala?"
        description={
          selected.size === 0
            ? 'Tocca le macchine e gli attrezzi che hai a disposizione.'
            : `${selected.size} ${selected.size === 1 ? 'attrezzo selezionato' : 'attrezzi selezionati'}`
        }
      />

      <div className="mb-5">
        <GymSwitcher />
      </div>

      {selected.size === 0 && (
        <Card className="mb-6 flex flex-col gap-4 border-sage/20 bg-sage/[0.04] sm:flex-row sm:items-center">
          <div className="flex-1">
            <p className="font-medium text-fg">Parti dalle basi</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Manubri, bilanciere, panche, rack, cavi e corpo libero: li hanno quasi tutte le palestre.
            </p>
          </div>
          <Button onClick={() => updateGymState((s) => addEquipment(s, STARTER_IDS))}>
            <PackagePlus className="size-4" aria-hidden />
            Aggiungi le basi
          </Button>
        </Card>
      )}

      {/* Barra di ricerca: resta in vista mentre scorri il catalogo */}
      <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-10 -mx-5 bg-canvas/90 px-5 py-3 backdrop-blur-xl md:top-0 md:mx-0 md:px-0">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-subtle" aria-hidden />
            <label htmlFor="machine-search" className="sr-only">
              Cerca macchinari
            </label>
            <input
              id="machine-search"
              type="search"
              inputMode="search"
              autoComplete="off"
              maxLength={80}
              placeholder="Cerca: leg press, Technogym, glutei…"
              value={filters.query}
              onChange={(e) => set('query', e.target.value)}
              className="h-11 w-full rounded-full border border-line bg-surface pr-10 pl-10 text-sm text-fg outline-none placeholder:text-subtle focus:border-sage/60 [&::-webkit-search-cancel-button]:hidden"
            />
            {filters.query && (
              <button
                type="button"
                onClick={() => set('query', '')}
                aria-label="Cancella ricerca"
                className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-subtle hover:text-fg"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            aria-controls="machine-filters"
            className={cn(
              'relative flex h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm transition-colors',
              showFilters || activeFilterCount ? 'border-sage/50 text-sage' : 'border-line text-muted hover:text-fg',
            )}
          >
            <SlidersHorizontal className="size-4" aria-hidden />
            <span className="hidden sm:inline">Filtri</span>
            {activeFilterCount > 0 && (
              <span className="grid size-5 place-items-center rounded-full bg-sage text-[11px] font-semibold text-sage-ink">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {showFilters && (
        <div id="machine-filters" className="mt-1 space-y-2.5">
          <ChipRow label="Muscolo" options={MUSCLE_GROUPS} labels={MUSCLE_LABELS} value={filters.muscle} onChange={(v) => set('muscle', v)} />
          <ChipRow label="Categoria" options={CATEGORIES} labels={CATEGORY_LABELS} value={filters.category} onChange={(v) => set('category', v)} />
          <ChipRow label="Brand" options={BRANDS} labels={BRAND_LABELS} value={filters.brand} onChange={(v) => set('brand', v)} />
        </div>
      )}

      <div className="mt-3 mb-5 flex items-center justify-between gap-3">
        <Chip active={filters.onlySelected} onClick={() => set('onlySelected', !filters.onlySelected)}>
          Solo selezionati · {selected.size}
        </Chip>
        <p className="text-xs text-subtle" aria-live="polite">
          {resultCount} risultati
          {isFiltered && (
            <>
              {' · '}
              <button type="button" className="text-sage hover:underline" onClick={() => setFilters(EMPTY_FILTERS)}>
                azzera
              </button>
            </>
          )}
        </p>
      </div>

      {resultCount === 0 ? (
        <EmptyState icon={SearchX} title="Nessun risultato" description="Prova a togliere qualche filtro o a cercare in un altro modo.">
          <Button variant="soft" onClick={() => setFilters(EMPTY_FILTERS)}>
            Azzera filtri
          </Button>
        </EmptyState>
      ) : (
        <div className="space-y-8">
          {groups.map(([brand, machines]) => (
            <section key={brand} aria-labelledby={`brand-${brand}`}>
              <h2 id={`brand-${brand}`} className="mb-3 flex items-baseline gap-2 text-sm font-medium text-fg">
                {BRAND_LABELS[brand]}
                <span className="text-xs font-normal text-subtle">{machines.length}</span>
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {machines.map((m) => (
                  <MachineCard key={m.id} machine={m} selected={selected.has(m.id)} onToggle={onToggle} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {selected.size > 0 && (
        <div className="mt-10 flex justify-center">
          <Button
            variant="ghost"
            onClick={() =>
              window.confirm(`Deselezionare tutti gli attrezzi di "${gym.name}"?`) && updateGymState(clearEquipment)
            }
          >
            Svuota selezione
          </Button>
        </div>
      )}
    </>
  )
}
