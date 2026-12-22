# Carnet de recettes

Application web installable (PWA) pour garder les recettes de famille sur son téléphone : fiches manuscrites photographiées, recettes écrites ou importées d'un site, et dix idées nouvelles chaque jour.

Pensée pour être utilisée sans aide : gros caractères, trois onglets, un guide au premier lancement, fonctionne hors ligne.

## Fonctions

- **Mes recettes** : recherche dans les titres et les ingrédients (accents ignorés), familles, favoris.
- **Fiche recette** : quantités recalculées selon le nombre de personnes, ingrédients à cocher, mode « Je cuisine » (texte agrandi, écran qui reste allumé), photo du plat, photos de la fiche d'origine, partage (WhatsApp, SMS, mail) et impression.
- **Deux photos par recette** : celle de la fiche scannée, et celle du plat (à prendre ou à choisir), qui illustre la liste et le haut de la recette.
- **Je l'ai faite** : la date et une remarque pour la prochaine fois, rappelée en haut de la recette.
- **Ajouter** : photographier une fiche, l'écrire, ou coller un lien (Marmiton, 750g…).
- **Scan** : recto, verso ou plusieurs pages, lus ensemble ; les photos sont toujours gardées. Trois lecteurs au choix : OCR.space (conseillé), Gemini Flash-Lite (le plus précis) et Tesseract (sur le téléphone, sans internet). Si le lecteur choisi échoue, les autres prennent le relais.
- **Idées du jour** : 10 recettes du [Livre de cuisine de Wikilivres](https://fr.wikibooks.org/wiki/Livre_de_cuisine) (environ 1 500 pages, en français, licence CC BY-SA). Le tirage dépend du jour et d'un identifiant propre à chaque appareil : chacun a sa liste, qui change le lendemain.
- **Réglages** : familles, sauvegarde (avec les photos) à envoyer par mail ou sur Drive et reprise d'une copie, installation sur l'écran d'accueil, revoir le guide.
- **Reprise de l'ancienne version** : les recettes restées dans le navigateur (clé `carnetRecettes`) ou un ancien export JSON sont repris automatiquement.

## Lancer

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # tests Vitest
npm run build    # vérifie les types puis construit dist/
```

Sous Windows, si PowerShell refuse `npm` (« l'exécution de scripts est désactivée »), lancer une fois :
`Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, ou utiliser l'invite de commandes (cmd).

## Architecture (hexagonale)

```
src/
  domain/          règles pures : recette, familles, recherche, quantités, tirage du jour, lecture d'une fiche
  application/
    ports/         ce dont l'appli a besoin (dépôts, catalogue d'idées, lecteur de texte…)
    useCases/      carnet, sauvegarde, idées du jour, scan
  infrastructure/  adaptateurs : IndexedDB (Dexie), Wikilivres, Tesseract, Microlink, localStorage
  ui/              React : écrans, composants, styles ; composition.ts branche les adaptateurs
tests/             domaine et cas d'usage (IndexedDB simulée)
```

L'interface ne parle qu'aux cas d'usage ; changer de source d'idées ou de stockage revient à écrire un nouvel adaptateur.

## Données

Tout est stocké sur l'appareil (IndexedDB), sans compte ni serveur : aucun projet Supabase n'est nécessaire. La sauvegarde sert à changer de téléphone ou à se protéger d'une perte ; l'appli la propose une fois par mois si le carnet a changé. C'est du JSON dans un fichier `.txt`, car Chrome refuse de partager un `.json`.

Services externes, tous gratuits :

| Service | Usage | Limite |
| --- | --- | --- |
| API Wikilivres | idées du jour | aucune pour cet usage |
| OCR.space | lecture des fiches (conseillé) | 25 000 photos par mois, 1 Mo par photo, clé gratuite |
| Gemini Flash-Lite (AI Studio) | lecture des fiches (le plus précis) | offre gratuite, quelques centaines par jour ; Google peut réutiliser les photos |
| Tesseract.js (jsDelivr) | lecture de secours, hors ligne | téléchargé au premier scan, puis en cache |
| Microlink | import par lien | 50 liens par jour |

## Clés des lecteurs

Un lecteur sans clé n'est simplement pas proposé.

| Variable | Où l'obtenir |
| --- | --- |
| `VITE_OCR_SPACE_KEY` | https://ocr.space/OCRAPI (e-mail, gratuit) |
| `VITE_GEMINI_KEY` | https://aistudio.google.com/apikey (compte Google, gratuit) |
| `VITE_GEMINI_MODEL` | facultatif, `gemini-flash-lite-latest` par défaut |

- En local : copier `.env.example` en `.env.local` et remplir.
- En ligne : GitHub › Settings › Secrets and variables › Actions › Variables, mêmes noms.

Les clés finissent dans le code envoyé au navigateur. Sans facturation activée, le pire est un quota épuisé. Pour Gemini, restreindre la clé au site GitHub Pages (Google Cloud › Identifiants › Restrictions HTTP) et ne jamais activer la facturation sur ce projet.

## Styles

CSS sans pixels : `rem` pour les tailles, `em` pour les media queries, `%`, `fr`, `minmax()` et `aspect-ratio` pour les grilles. Les couleurs et polices passent toutes par les variables de `src/ui/tokens.css` (papier avoine, vert profond, Vollkorn et Hanken Grotesk, hébergées avec l'appli).

## Déploiement

`.github/workflows/deploy.yml` teste, construit et publie sur GitHub Pages à chaque push sur `main` (Settings › Pages › Source : GitHub Actions).
