# Ricciardi Luigi Elettromeccanica

## Progetto

- Sito statico HTML, CSS e JavaScript su GitHub Pages. Il dominio preferito è `https://ricciardiluigi.it/`.
- Le pagine attive sono Home, Elettroutensili, Robot rasaerba e Privacy. La vecchia Assistenza rimanda a `/#marchi`. News è stata dismessa.
- Mantieni il sito navigabile sia via HTTP sia aprendo i file HTML direttamente dal disco. Verifica entrambe le modalità quando tocchi link o routing.

## URL e indicizzazione

- Usa HTTPS, dominio senza `www`, home `/`, pagine di directory con barra finale e `/privacy.html` come file. Scrivi i link interni verso le URL canoniche, incluse le ancore. L’adattamento per `file:` in `js/navigation.js` risolve gli indici senza cambiare i link pubblici.
- Ogni pagina indicizzabile deve avere un solo canonical assoluto e autoreferenziale, un titolo univoco e una descrizione concisa. Allinea canonical, sitemap, link interni, `og:url` e URL nei dati strutturati, dove presenti.
- Per URL duplicate o spostate preferisci un `301` o `308` quando l’hosting lo consente. GitHub Pages serve anche gli alias con `index.html` con `200`. Il rimando JavaScript si applica al solo alias del canonical e conserva query e frammento. Prova sempre la destinazione canonica e l’alias per evitare loop.
- Per una pagina eliminata senza sostituto pertinente, lascia rispondere `404` o `410` e rimuovi i riferimenti interni. Usa `robots.txt` e `noindex` per le rispettive direttive di scansione e indicizzazione. Usa canonical e redirect per consolidare duplicati.
- In `sitemap.xml` includi solo URL canoniche, raggiungibili con `200` e indicizzabili. Dichiara la sitemap in `robots.txt` e aggiorna `lastmod` per modifiche sostanziali alla pagina.

## Contenuti, mobile e prestazioni

- Mantieni lo stile delle pagine esistenti, i testi approvati e le informazioni commerciali confermate. Verifica menu, ancore, FAQ e caroselli anche su mobile. Nelle FAQ conserva il comportamento a una risposta aperta per volta.
- Conserva font e resa delle immagini approvati. Riserva lo spazio delle immagini, usa varianti responsive dove servono e differisci il caricamento delle risorse fuori dalla prima schermata. Per i marchi usa il carosello condiviso e il manifest in `images/brands`, rigenerabile con `scripts/sync-brands-manifest.ps1`.
- Prima di rimuovere un asset, controlla riferimenti in HTML, CSS, JS, `srcset`, metadati, manifest e script di manutenzione. Una risorsa presente nel repository pesa sul sito soltanto se viene trasferita o inclusa in un asset servito.

## Verifiche prima di chiudere una modifica

- Controlla il diff e i riferimenti a link, frammenti, immagini e script. Verifica in browser almeno un viewport mobile e uno desktop per gli interventi sull’interfaccia.
- Per le modifiche SEO controlla con `GET` status, `Location`, numero di passaggi, canonical, direttive robots e sitemap. Distingui sempre i risultati del repository e del server locale da quelli del sito pubblicato. Per le prestazioni confronta più misure comparabili su mobile e desktop.
- Usa Search Console per verificare il canonical scelto da Google e lo stato nell’indice. Lo status HTTP, il test dal vivo e la selezione del canonical rispondono a domande diverse.
