# Carnet de recettes

Application web installable (PWA) pour garder les recettes de famille sur son téléphone : fiches manuscrites photographiées, recettes écrites ou importées d'un site, et dix idées nouvelles chaque jour.

Pensée pour être utilisée sans aide : gros caractères, trois onglets, un guide au premier lancement, fonctionne hors ligne.

## Fonctions

- **Mes recettes** : recherche dans les titres et les ingrédients (accents ignorés), familles, favoris.
- **Fiche recette** : quantités recalculées selon le nombre de personnes, ingrédients à cocher, mode « Je cuisine » (texte agrandi, écran qui reste allumé), photo de la fiche d'origine.
- **Ajouter** : photographier une fiche, l'écrire, ou coller un lien (Marmiton, 750g…).
- **Scan** : la photo est toujours gardée. Tesseract tente de lire l'écriture sur le téléphone, gratuitement ; les mots douteux sont signalés pour être corrigés.
- **Idées du jour** : 10 recettes du [Livre de cuisine de Wikilivres](https://fr.wikibooks.org/wiki/Livre_de_cuisine) (environ 1 500 pages, en français, licence CC BY-SA). Le tirage dépend du jour et d'un identifiant propre à chaque appareil : chacun a sa liste, qui change le lendemain.
- **Réglages** : familles, sauvegarde et import JSON (avec les photos), installation sur l'écran d'accueil, revoir le guide.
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

Tout est stocké sur l'appareil (IndexedDB), sans compte ni serveur : aucun projet Supabase n'est nécessaire. La sauvegarde JSON sert à changer de téléphone.

Services externes, tous gratuits et sans clé :

| Service | Usage | Limite |
| --- | --- | --- |
| API Wikilivres | idées du jour | aucune pour cet usage |
| Tesseract.js (jsDelivr) | lecture des fiches | téléchargé au premier scan, puis en cache |
| Microlink | import par lien | 50 liens par jour |

## Styles

CSS sans pixels : `rem` pour les tailles, `em` pour les media queries, `%`, `fr`, `minmax()` et `aspect-ratio` pour les grilles. Les couleurs et polices passent toutes par les variables de `src/ui/tokens.css` (papier avoine, vert profond, Vollkorn et Hanken Grotesk, hébergées avec l'appli).

## Déploiement

`.github/workflows/deploy.yml` teste, construit et publie sur GitHub Pages à chaque push sur `main` (Settings › Pages › Source : GitHub Actions).
