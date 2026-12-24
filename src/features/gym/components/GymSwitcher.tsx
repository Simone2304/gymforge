import { Check, ChevronDown, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { MAX_GYM_NAME, MAX_GYMS, activeGym, addGym, removeActiveGym, renameGym, setActiveGym } from '../gymState'
import { updateGymState, useGymState } from '../gymStore'

const iconBtn =
  'grid size-10 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-raised hover:text-fg disabled:opacity-40 disabled:pointer-events-none'

/** Selettore palestra: cambia, rinomina, aggiungi, elimina. */
export function GymSwitcher() {
  const state = useGymState()
  const gym = activeGym(state)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')

  const startEdit = (name: string) => {
    setDraft(name)
    setEditing(true)
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    updateGymState((s) => renameGym(s, draft))
    setEditing(false)
  }

  if (editing) {
    return (
      <form onSubmit={submit} className="flex items-center gap-1">
        <label htmlFor="gym-name" className="sr-only">
          Nome palestra
        </label>
        <input
          id="gym-name"
          autoFocus
          value={draft}
          maxLength={MAX_GYM_NAME}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === 'Escape' && setEditing(false)}
          className="h-10 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 text-sm text-fg outline-none focus:border-sage/60"
        />
        <button type="submit" className={iconBtn} aria-label="Salva nome">
          <Check className="size-[18px]" />
        </button>
        <button type="button" className={iconBtn} aria-label="Annulla" onClick={() => setEditing(false)}>
          <X className="size-[18px]" />
        </button>
      </form>
    )
  }

  return (
    <div className="flex items-center gap-1">
      <div className="relative min-w-0 flex-1">
        <label htmlFor="gym-select" className="sr-only">
          Palestra attiva
        </label>
        <select
          id="gym-select"
          value={gym.id}
          onChange={(e) => updateGymState((s) => setActiveGym(s, e.target.value))}
          className="h-10 w-full appearance-none truncate rounded-xl border border-line bg-surface pr-9 pl-3 text-sm font-medium text-fg outline-none focus:border-sage/60"
        >
          {state.gyms.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-subtle" />
      </div>
      <button type="button" className={iconBtn} aria-label="Rinomina palestra" onClick={() => startEdit(gym.name)}>
        <Pencil className="size-[17px]" />
      </button>
      <button
        type="button"
        className={iconBtn}
        aria-label="Aggiungi palestra"
        disabled={state.gyms.length >= MAX_GYMS}
        onClick={() => {
          updateGymState((s) => addGym(s, ''))
          startEdit(`Palestra ${state.gyms.length + 1}`)
        }}
      >
        <Plus className="size-[18px]" />
      </button>
      <button
        type="button"
        className={iconBtn}
        aria-label="Elimina palestra"
        disabled={state.gyms.length <= 1}
        onClick={() => window.confirm(`Eliminare "${gym.name}"?`) && updateGymState(removeActiveGym)}
      >
        <Trash2 className="size-[17px]" />
      </button>
    </div>
  )
}
