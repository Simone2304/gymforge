import { defineLine } from '../define'

/** Attrezzatura senza marca o non in elenco: presente in quasi tutte le palestre. */
export const generic = [
  ...defineLine('generic', 'Pesi liberi', 'free_weight', [
    ['manubri', 'Manubri', ['full_body']],
    ['bilanciere-olimpico', 'Bilanciere olimpico e dischi', ['full_body']],
    ['bilanciere-ez', 'Bilanciere EZ', ['biceps', 'triceps']],
    ['kettlebell', 'Kettlebell', ['full_body']],
    ['trap-bar', 'Trap bar (esagonale)', ['quads', 'glutes', 'back'], ['traps', 'hamstrings']],
  ]),
  ...defineLine('generic', 'Panche e rack', 'rack_bench', [
    ['panca-piana', 'Panca piana', ['chest'], ['triceps', 'shoulders']],
    ['panca-regolabile', 'Panca regolabile', ['chest', 'shoulders'], ['triceps']],
    ['panca-scott', 'Panca Scott', ['biceps']],
    ['power-rack', 'Power rack / gabbia squat', ['full_body']],
    ['multipower', 'Multipower (Smith machine)', ['chest', 'quads', 'shoulders'], ['glutes', 'triceps']],
    ['hyperextension', 'Hyperextension 45°', ['lower_back', 'glutes'], ['hamstrings']],
    ['landmine', 'Landmine', ['full_body']],
    ['panca-addominali', 'Panca addominali declinata', ['abs']],
  ]),
  ...defineLine('generic', 'Cavi', 'cable', [
    ['cavi-crossover', 'Cavi crossover', ['chest', 'shoulders', 'triceps', 'biceps']],
    ['lat-machine', 'Lat machine', ['back'], ['biceps']],
    ['pulley-basso', 'Pulley basso', ['back'], ['biceps']],
  ]),
  ...defineLine('generic', 'Macchine', 'selectorized', [
    ['chest-press', 'Chest press', ['chest'], ['triceps', 'shoulders']],
    ['pectoral-machine', 'Pectoral machine (pec deck)', ['chest'], ['shoulders']],
    ['shoulder-press', 'Shoulder press', ['shoulders'], ['triceps']],
    ['leg-extension', 'Leg extension', ['quads']],
    ['leg-curl', 'Leg curl', ['hamstrings']],
    ['abductor-adductor', 'Abductor / Adductor', ['abductors', 'adductors'], ['glutes']],
    ['calf-machine', 'Calf machine', ['calves']],
    ['abdominal-crunch', 'Abdominal crunch (macchina addominali)', ['abs']],
    ['rotary-torso', 'Rotary torso', ['abs']],
  ]),
  ...defineLine('generic', 'Macchine', 'plate_loaded', [
    ['leg-press-45', 'Leg press 45°', ['quads', 'glutes'], ['hamstrings']],
    ['hack-squat', 'Hack squat', ['quads', 'glutes'], ['hamstrings']],
  ]),
  ...defineLine('generic', 'Corpo libero', 'bodyweight', [
    ['tappetino', 'Tappetino / corpo libero', ['abs', 'full_body']],
    ['sbarra-trazioni', 'Sbarra per trazioni', ['back'], ['biceps', 'abs']],
    ['parallele-dip', 'Parallele per dip', ['triceps', 'chest'], ['shoulders']],
    ['cinghie-sospensione', 'Cinghie in sospensione', ['full_body']],
    ['captains-chair', "Captain's chair (sedia romana per addominali)", ['abs'], ['forearms']],
  ]),
  ...defineLine('generic', 'Funzionale', 'functional', [
    ['elastici', 'Elastici di resistenza', ['full_body']],
    ['plyo-box', 'Plyo box', ['quads', 'glutes'], ['calves']],
    ['ruota-addominali', 'Ruota per addominali (ab wheel)', ['abs']],
  ]),
]
