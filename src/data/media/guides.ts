import type { Pattern } from '../exercises/types'

/**
 * Indicazioni brevi di esecuzione (postura + errore da evitare).
 * Consigli generali: non sostituiscono un istruttore.
 */
export const LIBRARY_GUIDES: Record<string, string> = {
  'panca-piana-bilanciere':
    'Scapole addotte e depresse, piedi saldi a terra. Scendi controllato fino a sfiorare il petto all’altezza dei capezzoli, gomiti a circa 45° dal busto, poi spingi in linea retta.',
  'panca-piana-manubri':
    'Scapole strette sulla panca, manubri sopra il petto. Scendi finché i gomiti sono poco sotto la panca e risali avvicinando i manubri senza farli sbattere.',
  'panca-multipower':
    'Regola la panca perché il bilanciere scenda sulla parte bassa del petto. Scapole addotte, gomiti a 45°, risali senza bloccare di scatto i gomiti.',
  'panca-inclinata-manubri':
    'Schienale a 30–45°. Manubri che scendono ai lati della parte alta del petto, polsi sopra i gomiti; spingi verso l’alto e leggermente all’interno.',
  'panca-inclinata-bilanciere':
    'Schienale a 30–45°, scapole addotte. Il bilanciere scende sulla parte alta del petto; mantieni i glutei sulla panca durante la spinta.',
  'push-up':
    'Mani poco più larghe delle spalle, corpo in linea da testa a talloni con addome e glutei contratti. Scendi col petto vicino al pavimento, gomiti a 45°.',
  dip: 'Spalle basse e lontane dalle orecchie. Busto leggermente inclinato in avanti per il petto; scendi finché le spalle sono all’altezza dei gomiti, senza dolore.',
  'croci-manubri':
    'Gomiti leggermente piegati e fissi per tutto il movimento. Apri ad arco finché senti allungare il petto, poi richiudi come per abbracciare un albero.',
  'croci-cavi':
    'Un passo avanti, busto leggermente inclinato. Porta le maniglie davanti al petto con un arco ampio e gomiti morbidi; ritorna lentamente.',
  'military-press':
    'In piedi, glutei e addome contratti. Il bilanciere parte dalle clavicole e sale in linea retta: sposta la testa indietro e poi avanti quando passa.',
  'lento-avanti-manubri':
    'Busto stabile, schiena senza inarcarsi. Manubri all’altezza delle orecchie, spingi in alto fino quasi a distendere le braccia.',
  'lento-multipower':
    'Panca quasi verticale sotto il bilanciere. Scendi fino al mento e spingi senza staccare la schiena dallo schienale.',
  'landmine-press':
    'Bilanciere all’altezza della spalla, busto leggermente inclinato in avanti. Spingi in avanti e in alto lungo la traiettoria naturale, addome contratto.',
  'alzate-laterali-manubri':
    'Busto appena inclinato, gomiti leggermente piegati. Alza i manubri lateralmente fino all’altezza delle spalle guidando con i gomiti, senza slanci.',
  'alzate-laterali-cavo':
    'Cavo basso, maniglia nella mano opposta. Alza lateralmente fino alla spalla e scendi lento: il cavo mantiene la tensione anche in basso.',
  'alzate-laterali-elastico':
    'Elastico sotto i piedi, gomiti morbidi. Alza lateralmente fino alle spalle e controlla la discesa.',
  trazioni:
    'Presa poco più larga delle spalle. Inizia abbassando le scapole, poi tira il petto verso la sbarra; scendi fino quasi a distendere le braccia.',
  'lat-machine-avanti':
    'Cosce bloccate, busto leggermente indietro. Tira la barra verso la parte alta del petto portando i gomiti verso i fianchi; risali controllato.',
  'lat-monolaterale-cavo':
    'Maniglia in una mano, busto stabile. Tira il gomito verso il fianco e senti allungare il dorsale nella risalita.',
  'pulley-basso':
    'Schiena dritta, ginocchia leggermente piegate. Tira la maniglia verso l’ombelico stringendo le scapole, senza dondolare col busto.',
  'rematore-cavo':
    'Busto fermo, tira la maniglia verso il fianco con il gomito vicino al corpo; allunga bene in avanti senza ruotare il busto.',
  'rematore-bilanciere':
    'Busto inclinato a circa 45°, schiena neutra, ginocchia morbide. Tira il bilanciere verso l’ombelico e scendi senza perdere la posizione.',
  'rematore-manubrio':
    'Mano e ginocchio sulla panca, schiena piatta. Tira il manubrio verso l’anca, gomito vicino al corpo, senza ruotare il busto.',
  'rematore-landmine':
    'Busto inclinato, schiena neutra, maniglia o bilanciere tra le gambe. Tira verso il petto stringendo le scapole.',
  'inverted-row':
    'Corpo in linea sotto la sbarra o le cinghie. Tira il petto verso le mani stringendo le scapole; più il corpo è orizzontale, più è difficile.',
  'rematore-elastico':
    'Elastico fissato davanti a te, schiena dritta. Tira verso l’addome stringendo le scapole e torna lentamente.',
  'face-pull':
    'Corda all’altezza del viso. Tira verso la fronte aprendo le mani e ruotando le spalle verso l’esterno, gomiti alti.',
  'alzate-posteriori-manubri':
    'Busto inclinato quasi parallelo al pavimento, gomiti morbidi. Apri le braccia lateralmente fino alle spalle, senza usare il trapezio.',
  'band-pull-apart':
    'Braccia tese davanti al petto. Apri l’elastico portando le mani ai lati stringendo le scapole; ritorna controllato.',
  'scrollate-manubri':
    'Braccia distese lungo i fianchi. Alza le spalle verso le orecchie, tieni un istante e scendi; niente rotazioni.',
  'scrollate-bilanciere':
    'Bilanciere davanti alle cosce, braccia tese. Solleva le spalle in verticale e scendi lentamente.',
  'squat-bilanciere':
    'Bilanciere sui trapezi, piedi alla larghezza delle spalle. Scendi spingendo le anche indietro e le ginocchia in linea con le punte; schiena neutra, talloni a terra.',
  'squat-multipower':
    'Piedi leggermente avanti rispetto al bilanciere. Scendi controllato con la schiena dritta e risali spingendo con tutto il piede.',
  'goblet-squat':
    'Manubrio o kettlebell al petto, gomiti in basso. Scendi tra le ginocchia mantenendo il busto alto e i talloni a terra.',
  'affondi-manubri':
    'Passo lungo, busto eretto. Scendi finché il ginocchio posteriore sfiora il pavimento; il ginocchio anteriore resta sopra il piede.',
  'bulgarian-split-squat':
    'Piede posteriore su una panca. Scendi in verticale con il peso sulla gamba davanti; busto leggermente inclinato per i glutei.',
  'step-up':
    'Tutto il piede sul box. Sali spingendo con la gamba sopra, senza darti la spinta con quella a terra; scendi controllato.',
  'affondi-corpo-libero':
    'Busto eretto, passo lungo. Scendi in verticale e torna spingendo con il tallone della gamba anteriore.',
  'stacco-rumeno-bilanciere':
    'Ginocchia leggermente piegate e ferme. Spingi le anche indietro facendo scorrere il bilanciere lungo le cosce, schiena neutra; risali contraendo i glutei.',
  'stacco-rumeno-manubri':
    'Manubri davanti alle cosce, ginocchia morbide. Porta le anche indietro finché senti tirare i femorali, poi risali con la schiena neutra.',
  'stacco-trap-bar':
    'In mezzo alla trap bar, petto alto. Spingi il pavimento con le gambe e distendi le anche insieme; schiena neutra per tutta la ripetizione.',
  'kettlebell-swing':
    'È un movimento d’anca, non di braccia: porta le anche indietro e poi spingile avanti con forza; il kettlebell sale fino al petto.',
  'hip-thrust-bilanciere':
    'Parte alta della schiena sulla panca, bilanciere sulle anche (con imbottitura). Spingi le anche in alto contraendo i glutei, mento verso il petto.',
  'glute-bridge':
    'Supino, piedi vicini ai glutei. Spingi con i talloni e solleva il bacino fino ad allineare spalle, anche e ginocchia.',
  'kickback-cavo':
    'Cavigliera al cavo basso, busto leggermente inclinato. Spingi la gamba indietro con il gluteo, senza inarcare la schiena.',
  'abduzioni-cavo':
    'Cavigliera sulla gamba esterna. Allontana la gamba lateralmente con il busto fermo e torna lento.',
  'abduzioni-elastico':
    'Elastico sopra le ginocchia. Apri le ginocchia contro la resistenza mantenendo i piedi fermi.',
  'adduzioni-cavo':
    'Cavigliera sulla gamba interna. Porta la gamba verso l’interno incrociando davanti all’altra, busto stabile.',
  'calf-manubri':
    'Avampiede su un rialzo. Scendi con i talloni per allungare il polpaccio e sali fino in punta, pausa di un secondo in alto.',
  'calf-multipower':
    'Avampiede su un rialzo sotto il bilanciere. Movimento completo: allungamento in basso, contrazione in alto.',
  hyperextension:
    'Bordo del cuscino all’altezza delle anche. Scendi con la schiena neutra e risali fino ad allineare il corpo, senza iperestendere.',
  'curl-bilanciere':
    'Gomiti fermi ai fianchi, busto immobile. Porta il bilanciere verso le spalle e scendi lentamente fino quasi a distendere.',
  'curl-ez':
    'Presa sulle curve della barra, gomiti fermi. Sali senza slancio e controlla la discesa.',
  'curl-manubri':
    'Un braccio alla volta, ruota il palmo verso l’alto mentre sali. Gomiti fermi accanto al busto.',
  'curl-martello':
    'Palmi rivolti uno verso l’altro per tutto il movimento. Gomiti fermi, sali e scendi controllato.',
  'curl-scott':
    'Ascelle appoggiate al bordo del cuscino. Scendi fino quasi a distendere senza bloccare i gomiti, poi sali.',
  'curl-cavo':
    'Davanti al cavo basso, gomiti fermi ai fianchi. Il cavo mantiene la tensione: sali e scendi lentamente.',
  'pushdown-cavo':
    'Gomiti incollati ai fianchi, busto leggermente in avanti. Spingi verso il basso fino a distendere le braccia, risali fino a 90°.',
  'french-press-ez':
    'Supino, braccia verticali. Piega solo i gomiti portando la barra verso la fronte, poi distendi; gomiti fermi e stretti.',
  'estensioni-manubrio':
    'Manubrio dietro la testa, gomiti puntati in alto e vicini. Distendi le braccia senza inarcare la schiena.',
  'panca-stretta':
    'Presa alla larghezza delle spalle, gomiti vicini al busto. Scendi sulla parte bassa del petto e spingi con i tricipiti.',
  plank:
    'Avambracci sotto le spalle, corpo in linea. Contrai addome e glutei e non far scendere il bacino; respira normalmente.',
  crunch:
    'Supino, ginocchia piegate. Arrotola il busto sollevando le scapole da terra con l’addome, senza tirare la testa con le mani.',
  'leg-raise-sbarra':
    'Appeso alla sbarra, spalle attive. Alza le gambe portando il bacino in avanti, senza dondolare; scendi lentamente.',
  'crunch-cavo':
    'In ginocchio davanti al cavo alto, corda ai lati della testa. Arrotola il busto verso le ginocchia con l’addome, anche ferme.',
  'pallof-press':
    'Di lato al cavo, maniglia al petto. Distendi le braccia in avanti resistendo alla rotazione del busto; tieni un attimo e torna.',
  'dead-bug':
    'Supino, braccia e ginocchia in alto. Distendi braccio e gamba opposti tenendo la zona lombare a contatto col pavimento.',
  'crunch-inverso':
    'Supino, ginocchia piegate a 90°. Porta le ginocchia verso il petto staccando il bacino da terra con l’addome, senza slancio.',
  'side-plank':
    'Su un fianco, gomito sotto la spalla. Solleva il bacino fino ad avere il corpo in linea e tienilo su; poi cambia lato.',
  'leg-raise-terra':
    'Supino, mani sotto i glutei. Alza le gambe tese fino alla verticale e scendi lento senza far staccare la zona lombare.',
  'bicycle-crunch':
    'Supino, mani dietro la testa. Porta il gomito verso il ginocchio opposto mentre l’altra gamba si distende; alterna con calma.',
  'russian-twist':
    'Seduto, busto inclinato indietro e schiena dritta. Ruota il busto da un lato all’altro, piedi a terra o sollevati per più difficoltà.',
  'hollow-body-hold':
    'Supino, braccia oltre la testa e gambe tese sollevate. Schiaccia la zona lombare a terra e mantieni la posizione a “banana”.',
  'mountain-climber':
    'In posizione di piegamento, mani sotto le spalle. Porta alternativamente le ginocchia al petto mantenendo il bacino basso.',
  'v-up':
    'Supino, braccia oltre la testa. Solleva insieme busto e gambe tese cercando di toccare i piedi; scendi controllato.',
  'hanging-knee-raise':
    'Appeso alla sbarra, spalle attive. Porta le ginocchia al petto arrotolando il bacino, senza dondolare; scendi lento.',
  'knee-raise-captain':
    'Schiena appoggiata allo schienale, avambracci sui supporti. Porta le ginocchia (o le gambe tese) verso il petto e scendi controllato.',
  'ab-wheel':
    'In ginocchio, ruota sotto le spalle. Rotola in avanti con addome e glutei contratti, senza inarcare la schiena; torna indietro tirando con l’addome.',
  'sit-up-panca-declinata':
    'Piedi bloccati sotto i rulli. Arrotola il busto verso le ginocchia e scendi lentamente vertebra per vertebra.',
  'woodchopper-cavo':
    'Di lato al cavo alto, braccia tese. Tira la maniglia in diagonale verso il fianco opposto ruotando il busto; braccia quasi ferme.',
  'side-bend-manubrio':
    'In piedi, manubrio in una mano. Inclinati di lato e risali contraendo il fianco opposto, senza ruotare il busto.',
}

/** Macchine con un movimento particolare, riconosciute dal nome (prima dello schema motorio). */
const MACHINE_GUIDES: [RegExp, string][] = [
  [/rotary|torso/, 'Seduto con le gambe bloccate e il petto contro il cuscino. Ruota il busto con gli obliqui, in modo lento, e torna al centro senza slancio.'],
  [/captain|sedia romana/, 'Schiena appoggiata allo schienale, avambracci sui supporti. Porta le ginocchia verso il petto senza dondolare e scendi lento.'],
  [/panca addominali/, 'Piedi bloccati sotto i rulli. Arrotola il busto verso le ginocchia e scendi lentamente, senza tirare la testa con le mani.'],
  [/ab wheel|ruota per addominali/, 'In ginocchio, ruota sotto le spalle. Rotola in avanti con addome contratto, senza inarcare la schiena.'],
]

/** Indicazioni generiche per gli esercizi alle macchine, in base allo schema motorio. */
export const PATTERN_GUIDES: Record<Pattern, string> = {
  horizontal_push:
    'Regola il sedile perché le maniglie siano all’altezza del petto. Scapole contro lo schienale, spingi senza bloccare i gomiti e torna lento.',
  incline_push:
    'Sedile regolato con le maniglie all’altezza della parte alta del petto. Spingi in alto e in avanti, schiena appoggiata.',
  vertical_push:
    'Maniglie all’altezza delle spalle. Spingi verso l’alto senza inarcare la schiena e scendi fino all’altezza delle orecchie.',
  fly: 'Gomiti leggermente piegati e fissi. Chiudi le braccia davanti al petto con un arco ampio e torna controllato.',
  lateral_raise: 'Gomiti contro i cuscinetti. Alza fino all’altezza delle spalle senza slanci, scendi lento.',
  rear_delt:
    'Petto contro lo schienale, braccia tese avanti. Apri all’indietro fino in linea con le spalle, senza stringere troppo le scapole.',
  shrug: 'Alza le spalle in verticale verso le orecchie, tieni un istante e scendi controllato.',
  vertical_pull:
    'Cosce bloccate sotto i rulli. Tira verso la parte alta del petto portando i gomiti verso i fianchi, poi risali lento.',
  horizontal_pull:
    'Petto contro il cuscino (se presente), schiena dritta. Tira verso l’addome stringendo le scapole, torna allungando.',
  squat:
    'Piedi a larghezza spalle sulla pedana, schiena ben appoggiata. Scendi finché le ginocchia arrivano a circa 90° senza staccare il bacino, spingi con tutto il piede.',
  lunge: 'Busto eretto, scendi in verticale con il ginocchio anteriore sopra il piede.',
  hinge: 'Schiena neutra, porta le anche indietro e risali contraendo i glutei.',
  glute:
    'Regola l’appoggio per spingere con il tallone. Estendi l’anca contraendo il gluteo, senza inarcare la zona lombare.',
  knee_ext:
    'Ginocchio allineato al perno della macchina, rullo sopra la caviglia. Distendi le gambe, tieni un istante e scendi lento.',
  knee_flex:
    'Ginocchio allineato al perno, rullo sopra il tallone. Piega le gambe contraendo i femorali e torna controllato, bacino fermo.',
  hip_abd: 'Schiena appoggiata. Apri le gambe contro la resistenza e torna lentamente, senza far sbattere i pesi.',
  hip_add: 'Schiena appoggiata. Chiudi le gambe contro la resistenza e torna controllato.',
  calf: 'Avampiede sulla pedana. Scendi per allungare il polpaccio e sali in punta, pausa di un secondo in alto.',
  elbow_flex: 'Ascelle contro il cuscino, gomiti allineati al perno. Piega le braccia e scendi lentamente quasi fino in fondo.',
  elbow_ext: 'Gomiti allineati al perno e fermi. Distendi le braccia completamente e torna controllato.',
  core: 'Schiena appoggiata, arrotola il busto con l’addome senza tirare con le braccia; torna lento.',
  lower_back: 'Movimento lento e controllato: estendi la schiena fino alla posizione neutra, senza iperestendere.',
}

export const DEFAULT_GUIDE =
  'Esegui il movimento lentamente e in modo controllato, con un carico che ti permetta di mantenere una buona tecnica in ogni ripetizione.'

export function exerciseGuide(exerciseId: string, patterns: readonly Pattern[] = [], machineName?: string): string {
  if (exerciseId.startsWith('x:')) {
    const g = LIBRARY_GUIDES[exerciseId.slice(2)]
    if (g) return g
  }
  const name = machineName?.toLowerCase()
  if (name) for (const [re, g] of MACHINE_GUIDES) if (re.test(name)) return g
  for (const p of patterns) if (PATTERN_GUIDES[p]) return PATTERN_GUIDES[p]
  return DEFAULT_GUIDE
}

/** Ricerca YouTube precompilata (nessuna API, nessun embed: si apre su youtube.com). */
export function youtubeSearchUrl(exerciseName: string, equipment?: string): string {
  const terms = [equipment && !exerciseName.toLowerCase().includes(equipment.toLowerCase()) ? equipment : '', exerciseName, 'esecuzione']
    .filter(Boolean)
    .join(' ')
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(terms)}`
}
