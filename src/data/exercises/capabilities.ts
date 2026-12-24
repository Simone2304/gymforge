import type { Capability } from './types'

/**
 * Attrezzi multiuso del catalogo → capacità che forniscono.
 * Le macchine a pacco pesi / a dischi non stanno qui: ognuna è già un esercizio.
 * Un test verifica che ogni attrezzo non-macchina del catalogo sia mappato.
 */
export const EQUIPMENT_CAPABILITIES: Readonly<Record<string, readonly Capability[]>> = {
  'generic-pesi-liberi-manubri': ['dumbbell'],
  'generic-pesi-liberi-bilanciere-olimpico': ['barbell'],
  'generic-pesi-liberi-bilanciere-ez': ['ez_bar'],
  'generic-pesi-liberi-kettlebell': ['kettlebell'],
  'generic-pesi-liberi-trap-bar': ['trap_bar'],

  'generic-panche-e-rack-panca-piana': ['flat_bench'],
  'generic-panche-e-rack-panca-regolabile': ['flat_bench', 'adjustable_bench'],
  'generic-panche-e-rack-panca-scott': ['preacher'],
  'generic-panche-e-rack-power-rack': ['rack'],
  'generic-panche-e-rack-multipower': ['smith'],
  'generic-panche-e-rack-hyperextension': ['hyper'],
  'generic-panche-e-rack-landmine': ['landmine'],
  'body-solid-pro-clubline-power-rack': ['rack'],
  'body-solid-pro-clubline-flat-incline-decline-bench': ['flat_bench', 'adjustable_bench'],
  'body-solid-series-7-smith-machine': ['smith'],
  'hammer-strength-hd-elite-power-rack': ['rack'],
  'life-fitness-signature-series-smith-machine': ['smith'],

  'generic-cavi-cavi-crossover': ['cable_station'],
  'generic-cavi-lat-machine': ['lat_pulldown'],
  'generic-cavi-pulley-basso': ['low_pulley'],
  'life-fitness-signature-series-dual-adjustable-pulley': ['cable_station'],
  'body-solid-pro-clubline-functional-trainer': ['cable_station'],
  'cybex-bravo-functional-trainer': ['cable_station'],
  'technogym-kinesis-station': ['cable_station'],

  'generic-corpo-libero-tappetino': ['floor'],
  'generic-corpo-libero-sbarra-trazioni': ['pullup_bar'],
  'generic-corpo-libero-parallele-dip': ['dip_bars'],
  'generic-corpo-libero-cinghie-sospensione': ['suspension'],
  'generic-funzionale-elastici': ['bands'],
  'generic-funzionale-plyo-box': ['box'],
  'generic-funzionale-ruota-addominali': ['ab_wheel'],
  'generic-corpo-libero-captains-chair': ['captains_chair'],
  'generic-panche-e-rack-panca-addominali': ['ab_bench'],
}
