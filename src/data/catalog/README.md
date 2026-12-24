# Catalogo macchinari

Un file per brand in `brands/`, una chiamata `defineLine()` per linea di prodotto.
Gli `id` (`<brand>-<linea>-<slug>`) sono salvati in localStorage e nel DB: **non rinominarli**.
Se una voce va tolta, i dati salvati la scartano automaticamente (`parseGymState`).

## Aggiungere una foto

Nessuna voce ha ancora una foto: tutte mostrano il placeholder della categoria.

**Opzione consigliata: file locale**
1. Salva la foto in `public/images/machines/<id>.webp` (circa 800×600, 4:3, < 80 KB).
2. Nella voce del catalogo imposta `imageUrl: '/images/machines/<id>.webp'`.

**Opzione: URL del produttore**
- Solo `https://`, e solo URL che hai verificato. Aggiungi anche `imageCredit`.
- Molti siti bloccano l'hotlink: in quel caso il componente mostra il placeholder, ma è meglio il file locale.
- Verifica di avere il diritto di usare l'immagine (licenza o kit stampa del brand).

`safeImageUrl()` rifiuta qualsiasi altro formato (http, data:, javascript:, path fuori da `/images/machines/`) e un test controlla tutte le voci del catalogo.
