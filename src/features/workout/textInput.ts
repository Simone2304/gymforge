/**
 * Testo digitato dall'utente (nomi, note, ripetizioni) → solo caratteri ammessi dallo
 * schema delle schede: niente markup né caratteri di controllo. Gli a capo sono ammessi solo
 * se `multiline`, e vengono comunque rifiutati dallo schema nei campi su una riga.
 */
export function cleanTextInput(s: string, max: number, multiline = false): string {
  // oxlint-disable-next-line no-control-regex -- intenzionale: li rimuoviamo
  const re = multiline ? /[\u0000-\u0009\u000b-\u001f\u007f<>]/g : /[\u0000-\u001f\u007f<>]/g
  return s.replace(re, '').slice(0, max)
}
