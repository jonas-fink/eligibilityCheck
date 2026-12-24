/* global document */
// Gewaehltes Design vor dem ersten Bild setzen, sonst blitzt das dunkle auf.
// Eigene Datei statt Inline-Skript: die CSP der API erlaubt nur 'self'.
try {
  if (localStorage.getItem('eligibilitycheck.design') === 'hell')
    document.documentElement.dataset.theme = 'light';
} catch {
  // ohne localStorage (privater Modus) bleibt es beim dunklen Design
}
