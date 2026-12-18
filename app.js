'use strict';

const CLE_STORAGE = 'carnetRecettes';

/* ------------------------------------------------------------
   1. Persistance & Stockage
------------------------------------------------------------ */
function donneesParDefaut() {
  return {
    version: 1,
    familles: [
      { id: genererId(), nom: 'Entrée' },
      { id: genererId(), nom: 'Plat' },
      { id: genererId(), nom: 'Dessert' }
    ],
    categories: [],
    recettes: []
  };
}

function chargerDonnees() {
  try {
    const brut = localStorage.getItem(CLE_STORAGE);
    if (!brut) return donneesParDefaut();
    const d = JSON.parse(brut);
    return {
      version: 1,
      familles: Array.isArray(d.familles) ? d.familles : [],
      categories: Array.isArray(d.categories) ? d.categories : [],
      recettes: Array.isArray(d.recettes) ? d.recettes : []
    };
  } catch (e) {
    console.error('Données corrompues, réinitialisation.', e);
    return donneesParDefaut();
  }
}

let donnees = chargerDonnees();

let filtreFamille = null;
let filtreCategorie = null;
let texteRecherche = '';
let recetteCourante = null;

function sauvegarder() {
  localStorage.setItem(CLE_STORAGE, JSON.stringify(donnees));
}

function exporterJSON() {
  const blob = new Blob([JSON.stringify(donnees, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'recettes.json';
  a.click();
  URL.revokeObjectURL(url);
}

function importerJSON(fichier) {
  const lecteur = new FileReader();
  lecteur.onload = () => {
    try {
      const d = JSON.parse(lecteur.result);
      if (!d || !Array.isArray(d.recettes) || !Array.isArray(d.familles)) {
        alert('Fichier de sauvegarde invalide.');
        return;
      }
      donnees = {
        version: 1,
        familles: d.familles,
        categories: d.categories || [],
        recettes: d.recettes
      };
      sauvegarder();
      filtreFamille = null;
      filtreCategorie = null;
      afficherListe();
      alert(`Import réussi : ${donnees.recettes.length} recette(s) chargée(s).`);
    } catch (e) {
      alert('Impossible de lire ce fichier JSON.');
    }
  };
  lecteur.readAsText(fichier);
}

/* ------------------------------------------------------------
   2. Utilitaires
------------------------------------------------------------ */
function genererId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function trouverFamille(id) {
  return donnees.familles.find(f => f.id === id) || null;
}

function trouverCategorie(id) {
  return donnees.categories.find(c => c.id === id) || null;
}

function trouverRecette(id) {
  return donnees.recettes.find(r => r.id === id) || null;
}

function echapperHTML(texte) {
  const div = document.createElement('div');
  div.textContent = texte == null ? '' : String(texte);
  return div.innerHTML;
}

function parserDureeISO(duree) {
  if (!duree || typeof duree !== 'string') return null;
  const match = duree.match(/PT(?:(\d+)H)?(?:(\d+)M)?/);
  if (!match) return null;
  const h = parseInt(match[1] || '0', 10);
  const m = parseInt(match[2] || '0', 10);
  return (h * 60 + m) || null;
}

function extraireEtapes(instructions) {
  if (!instructions) return '';
  if (typeof instructions === 'string') return instructions;
  if (Array.isArray(instructions)) {
    return instructions.map((etape, idx) => {
      if (typeof etape === 'string') return `${idx + 1}. ${etape.trim()}`;
      if (etape.text) return `${idx + 1}. ${etape.text.trim()}`;
      if (etape.itemListElement) {
        return etape.itemListElement.map(s => s.text || s).join('\n');
      }
      return '';
    }).filter(Boolean).join('\n\n');
  }
  return '';
}

/* ------------------------------------------------------------
   3. Navigation
------------------------------------------------------------ */
const vueListe = document.getElementById('vue-liste');
const vueFormulaire = document.getElementById('vue-formulaire');
const vueDetail = document.getElementById('vue-detail');

function montrerVue(vue) {
  vueListe.hidden = vue !== 'liste';
  vueFormulaire.hidden = vue !== 'formulaire';
  vueDetail.hidden = vue !== 'detail';
}

/* ------------------------------------------------------------
   4. Filtres
------------------------------------------------------------ */
function afficherFiltres() {
  const ulFamilles = document.getElementById('liste-familles');
  ulFamilles.innerHTML = '';
  const liToutes = document.createElement('li');
  liToutes.innerHTML = `<button type="button" class="filtre ${filtreFamille === null ? 'actif' : ''}">Toutes</button>`;
  liToutes.querySelector('button').onclick = () => {
    filtreFamille = null;
    afficherListe();
  };
  ulFamilles.appendChild(liToutes);

  donnees.familles.forEach(f => {
    const li = document.createElement('li');
    li.innerHTML = `
      <button type="button" class="filtre ${filtreFamille === f.id ? 'actif' : ''}">${echapperHTML(f.nom)}</button>
      <button type="button" class="supprimer-mini" title="Supprimer">×</button>
    `;
    li.querySelector('.filtre').onclick = () => {
      filtreFamille = f.id;
      afficherListe();
    };
    li.querySelector('.supprimer-mini').onclick = () => {
      const nb = donnees.recettes.filter(r => r.famille === f.id).length;
      const msg = nb > 0
        ? `Supprimer "${f.nom}" ? ${nb} recette(s) associée(s) seront conservées sans famille.`
        : `Supprimer "${f.nom}" ?`;
      if (confirm(msg)) {
        donnees.familles = donnees.familles.filter(x => x.id !== f.id);
        donnees.recettes.forEach(r => { if (r.famille === f.id) r.famille = null; });
        if (filtreFamille === f.id) filtreFamille = null;
        sauvegarder();
        afficherListe();
      }
    };
    ulFamilles.appendChild(li);
  });

  const ulCategories = document.getElementById('liste-categories');
  ulCategories.innerHTML = '';
  if (filtreCategorie !== null) {
    const li = document.createElement('li');
    li.innerHTML = '<button type="button" class="filtre">Toutes les catégories</button>';
    li.querySelector('button').onclick = () => {
      filtreCategorie = null;
      afficherListe();
    };
    ulCategories.appendChild(li);
  }

  donnees.categories.forEach(c => {
    const li = document.createElement('li');
    li.innerHTML = `
      <button type="button" class="filtre ${filtreCategorie === c.id ? 'actif' : ''}">${echapperHTML(c.nom)}</button>
      <button type="button" class="supprimer-mini" title="Supprimer">×</button>
    `;
    li.querySelector('.filtre').onclick = () => {
      filtreCategorie = c.id;
      afficherListe();
    };
    li.querySelector('.supprimer-mini').onclick = () => {
      if (confirm(`Supprimer la catégorie "${c.nom}" ?`)) {
        donnees.categories = donnees.categories.filter(x => x.id !== c.id);
        donnees.recettes.forEach(r => {
          r.categories = (r.categories || []).filter(cid => cid !== c.id);
        });
        if (filtreCategorie === c.id) filtreCategorie = null;
        sauvegarder();
        afficherListe();
      }
    };
    ulCategories.appendChild(li);
  });
}

/* ------------------------------------------------------------
   5. Liste des recettes
------------------------------------------------------------ */
function recettesFiltrees() {
  const recherche = texteRecherche.trim().toLowerCase();
  return donnees.recettes.filter(r => {
    if (filtreFamille !== null && r.famille !== filtreFamille) return false;
    if (filtreCategorie !== null && !(r.categories || []).includes(filtreCategorie)) return false;
    if (recherche && !r.titre.toLowerCase().includes(recherche)) return false;
    return true;
  });
}

function afficherListe() {
  montrerVue('liste');
  afficherFiltres();

  const info = document.getElementById('info-filtre');
  const morceaux = [];
  if (filtreFamille !== null) {
    const f = trouverFamille(filtreFamille);
    if (f) morceaux.push(`famille "${f.nom}"`);
  }
  if (filtreCategorie !== null) {
    const c = trouverCategorie(filtreCategorie);
    if (c) morceaux.push(`catégorie "${c.nom}"`);
  }
  info.textContent = morceaux.length ? 'Filtré par ' + morceaux.join(' et ') : '';

  const liste = recettesFiltrees();
  const ul = document.getElementById('liste-recettes');
  ul.innerHTML = '';
  document.getElementById('liste-vide').hidden = liste.length > 0;

  liste.sort((a, b) => (b.dateAjout || '').localeCompare(a.dateAjout || ''));

  liste.forEach(r => {
    const famille = trouverFamille(r.famille);
    const categories = (r.categories || []).map(trouverCategorie).filter(Boolean).map(c => c.nom);

    const li = document.createElement('li');
    li.className = 'carte-recette';
    li.innerHTML = `
      ${r.image ? `<img src="${echapperHTML(r.image)}" alt="" loading="lazy">` : '<div class="pas-image">🍽️</div>'}
      <div class="carte-corps">
        <strong>${echapperHTML(r.titre)}</strong>
        <span class="badges">
          ${famille ? `<span class="badge famille">${echapperHTML(famille.nom)}</span>` : ''}
          ${categories.map(n => `<span class="badge categorie">${echapperHTML(n)}</span>`).join('')}
          ${r.type === 'lien' ? '<span class="badge lien">Lien</span>' : ''}
        </span>
      </div>
    `;
    li.onclick = () => afficherDetail(r.id);
    ul.appendChild(li);
  });
}

/* ------------------------------------------------------------
   6. Vue Détail
------------------------------------------------------------ */
function afficherDetail(id) {
  const r = trouverRecette(id);
  if (!r) return;
  recetteCourante = id;
  montrerVue('detail');

  const famille = trouverFamille(r.famille);
  const categories = (r.categories || []).map(trouverCategorie).filter(Boolean);

  let html = `<h2>${echapperHTML(r.titre)}</h2>`;
  html += '<p class="badges">' +
    (famille ? `<span class="badge famille">${echapperHTML(famille.nom)}</span>` : '') +
    categories.map(c => `<span class="badge categorie">${echapperHTML(c.nom)}</span>`).join('') +
  '</p>';

  if (r.image) {
    html += `<img class="photo-detail" src="${echapperHTML(r.image)}" alt="">`;
  }
  if (r.url) {
    html += `<p><a href="${echapperHTML(r.url)}" target="_blank" rel="noopener">Voir la recette d'origine ↗</a></p>`;
  }
  if (r.type === 'perso') {
    const infos = [];
    if (r.portions) infos.push(`${r.portions} personne(s)`);
    if (r.tempsPreparation) infos.push(`Préparation : ${r.tempsPreparation} min`);
    if (r.tempsCuisson) infos.push(`Cuisson : ${r.tempsCuisson} min`);
    if (infos.length) html += `<p class="infos-perso">${infos.join(' | ')}</p>`;

    if (r.ingredients) {
      html += '<h3>Ingrédients</h3><ul>' +
        r.ingredients.split('\n').filter(l => l.trim())
          .map(l => `<li>${echapperHTML(l)}</li>`).join('') +
      '</ul>';
    }
    if (r.etapes) {
      html += '<h3>Préparation</h3><ol>' +
        r.etapes.split('\n').filter(l => l.trim())
          .map(l => `<li>${echapperHTML(l)}</li>`).join('') +
      '</ol>';
    }
  }
  if (r.notes) {
    html += `<h3>Notes</h3><p>${echapperHTML(r.notes).replace(/\n/g, '<br>')}</p>`;
  }
  document.getElementById('detail-recette').innerHTML = html;
}

/* ------------------------------------------------------------
   7. Formulaire & Logique d'Import
------------------------------------------------------------ */
const formRecette = document.getElementById('form-recette');

function majChampsSelonType(type) {
  document.getElementById('champ-url').hidden = (type !== 'lien');
  document.getElementById('champs-perso').hidden = (type !== 'perso');
  document.getElementById('f-url').required = (type === 'lien');
}

function ouvrirFormulaire(recette) {
  montrerVue('formulaire');
  document.getElementById('titre-formulaire').textContent =
    recette ? 'Modifier la recette' : 'Ajouter une recette';

  const status = document.getElementById('import-status');
  if (status) status.textContent = '';
  const importInput = document.getElementById('import-url');
  if (importInput) importInput.value = '';

  const type = recette ? recette.type : 'lien';
  const radio = document.querySelector(`input[name="type"][value="${type}"]`);
  if (radio) radio.checked = true;
  majChampsSelonType(type);

  const select = document.getElementById('f-famille');
  select.innerHTML = '<option value="">-- Aucune --</option>' +
    donnees.familles.map(f =>
      `<option value="${f.id}">${echapperHTML(f.nom)}</option>`
    ).join('');

  const zoneCategories = document.getElementById('f-categories');
  if (donnees.categories.length === 0) {
    zoneCategories.innerHTML = '<em>Aucune catégorie créée pour le moment.</em>';
  } else {
    zoneCategories.innerHTML = donnees.categories.map(c =>
      `<label><input type="checkbox" value="${c.id}"> ${echapperHTML(c.nom)}</label>`
    ).join(' ');
  }

  recetteCourante = recette ? recette.id : null;
  document.getElementById('f-titre').value = recette ? recette.titre : '';
  document.getElementById('f-url').value = recette ? (recette.url || '') : '';
  document.getElementById('f-image').value = recette ? (recette.image || '') : '';
  select.value = recette && recette.famille ? recette.famille : '';
  document.getElementById('f-portions').value = recette && recette.portions ? recette.portions : '';
  document.getElementById('f-temps-prep').value = recette && recette.tempsPreparation ? recette.tempsPreparation : '';
  document.getElementById('f-temps-cuisson').value = recette && recette.tempsCuisson ? recette.tempsCuisson : '';
  document.getElementById('f-ingredients').value = recette ? (recette.ingredients || '') : '';
  document.getElementById('f-etapes').value = recette ? (recette.etapes || '') : '';
  document.getElementById('f-notes').value = recette ? (recette.notes || '') : '';

  if (recette) {
    zoneCategories.querySelectorAll('input[type="checkbox"]').forEach(cb => {
      cb.checked = (recette.categories || []).includes(cb.value);
    });
  }
}

// Écoute des radios choix de type
document.querySelectorAll('input[name="type"]').forEach(radio => {
  radio.addEventListener('change', () => majChampsSelonType(radio.value));
});

// Enregistrement
formRecette.addEventListener('submit', e => {
  e.preventDefault();
  const typeSelectionne = document.querySelector('input[name="type"]:checked');
  const type = typeSelectionne ? typeSelectionne.value : 'lien';

  const categories = Array.from(
    document.querySelectorAll('#f-categories input[type="checkbox"]:checked')
  ).map(cb => cb.value);

  const recette = {
    id: recetteCourante || genererId(),
    type: type,
    titre: document.getElementById('f-titre').value.trim(),
    url: document.getElementById('f-url').value.trim(),
    image: document.getElementById('f-image').value.trim(),
    famille: document.getElementById('f-famille').value || null,
    categories: categories,
    portions: parseInt(document.getElementById('f-portions').value, 10) || null,
    tempsPreparation: parseInt(document.getElementById('f-temps-prep').value, 10) || null,
    tempsCuisson: parseInt(document.getElementById('f-temps-cuisson').value, 10) || null,
    ingredients: document.getElementById('f-ingredients').value,
    etapes: document.getElementById('f-etapes').value,
    notes: document.getElementById('f-notes').value,
    dateAjout: recetteCourante
      ? (trouverRecette(recetteCourante) || {}).dateAjout || new Date().toISOString()
      : new Date().toISOString()
  };

  if (recetteCourante) {
    const i = donnees.recettes.findIndex(r => r.id === recetteCourante);
    if (i !== -1) donnees.recettes[i] = recette;
  } else {
    donnees.recettes.push(recette);
  }

  sauvegarder();
  recetteCourante = null;
  afficherListe();
});

// Importation automatique complète (Microlink + extraction JSON-LD)
document.getElementById('btn-importer-lien').addEventListener('click', async () => {
  const urlInput = document.getElementById('import-url');
  const url = urlInput.value.trim();
  const status = document.getElementById('import-status');

  if (!url) {
    alert('Veuillez coller une URL de recette.');
    return;
  }

  status.textContent = 'Récupération de la recette et des ingrédients…';
  status.style.color = '#333';

  try {
    // Demande à Microlink d'extraire tous les scripts JSON-LD de la page
    const apiUrl = `https://api.microlink.io?url=${encodeURIComponent(url)}&data.ld.selector=${encodeURIComponent('script[type="application/ld+json"]')}&data.ld.all=true`;
    const reponse = await fetch(apiUrl);
    if (!reponse.ok) throw new Error(`Erreur réseau (${reponse.status})`);

    const resultat = await reponse.json();
    if (resultat.status !== 'success' || !resultat.data) {
      throw new Error('Données introuvables.');
    }

    const { title, image, ld } = resultat.data;

    // Recherche de l'objet Recipe dans les blocs JSON-LD
    let recipe = null;
    if (ld) {
      const scripts = Array.isArray(ld) ? ld : [ld];
      for (const str of scripts) {
        try {
          const parsed = typeof str === 'string' ? JSON.parse(str) : str;
          const elements = Array.isArray(parsed) ? parsed : (parsed['@graph'] || [parsed]);
          const trouve = elements.find(it =>
            it && (it['@type'] === 'Recipe' || (Array.isArray(it['@type']) && it['@type'].includes('Recipe')))
          );
          if (trouve) {
            recipe = trouve;
            break;
          }
        } catch (e) {
          // Bloc non JSON ignoré
        }
      }
    }

    // Remplissage des champs communs
    document.getElementById('f-titre').value = (recipe && recipe.name) || title || '';
    document.getElementById('f-url').value = url;

    let imageUrl = '';
    if (typeof recipe?.image === 'string') imageUrl = recipe.image;
    else if (Array.isArray(recipe?.image) && recipe.image.length) {
      imageUrl = typeof recipe.image[0] === 'string' ? recipe.image[0] : (recipe.image[0].url || '');
    } else if (recipe?.image?.url) {
      imageUrl = recipe.image.url;
    } else if (image?.url) {
      imageUrl = image.url;
    }
    document.getElementById('f-image').value = imageUrl;

    if (recipe && (recipe.recipeIngredient || recipe.recipeInstructions)) {
      // Recette complète trouvée : on bascule sur la vue perso détaillée
      const radioPerso = document.querySelector('input[name="type"][value="perso"]');
      if (radioPerso) {
        radioPerso.checked = true;
        majChampsSelonType('perso');
      }

      if (recipe.recipeYield) {
        const match = String(recipe.recipeYield).match(/\d+/);
        document.getElementById('f-portions').value = match ? match[0] : '';
      }
      document.getElementById('f-temps-prep').value = parserDureeISO(recipe.prepTime) || '';
      document.getElementById('f-temps-cuisson').value = parserDureeISO(recipe.cookTime) || '';

      if (Array.isArray(recipe.recipeIngredient)) {
        document.getElementById('f-ingredients').value = recipe.recipeIngredient.join('\n');
      }

      document.getElementById('f-etapes').value = extraireEtapes(recipe.recipeInstructions);
      status.textContent = '✓ Recette complète récupérée (ingrédients et étapes prêts) !';
    } else {
      // Si la page masque ses étapes, on sauvegarde au minimum le lien et la vignette
      const radioLien = document.querySelector('input[name="type"][value="lien"]');
      if (radioLien) {
        radioLien.checked = true;
        majChampsSelonType('lien');
      }
      status.textContent = '✓ Titre et image récupérés (enregistré en mode lien).';
    }

    status.style.color = 'green';
  } catch (err) {
    status.textContent = '❌ Échec de l’extraction automatique. Tu peux remplir les champs manuellement.';
    status.style.color = '#b00';
  }
});

/* ------------------------------------------------------------
   8. Événements généraux
------------------------------------------------------------ */
document.getElementById('btn-ajouter').onclick = () => ouvrirFormulaire(null);
document.getElementById('btn-annuler').onclick = () => { recetteCourante = null; afficherListe(); };
document.getElementById('btn-retour').onclick = () => afficherListe();

document.getElementById('btn-modifier').onclick = () => {
  const r = trouverRecette(recetteCourante);
  if (r) ouvrirFormulaire(r);
};

document.getElementById('btn-supprimer').onclick = () => {
  const r = trouverRecette(recetteCourante);
  if (r && confirm(`Supprimer définitivement "${r.titre}" ?`)) {
    donnees.recettes = donnees.recettes.filter(x => x.id !== r.id);
    sauvegarder();
    recetteCourante = null;
    afficherListe();
  }
};

document.getElementById('btn-exporter').onclick = exporterJSON;
document.getElementById('btn-importer').onclick = () => document.getElementById('input-import').click();

document.getElementById('input-import').addEventListener('change', e => {
  if (e.target.files.length) importerJSON(e.target.files[0]);
  e.target.value = '';
});

document.getElementById('recherche').addEventListener('input', e => {
  texteRecherche = e.target.value;
  afficherListe();
});

document.getElementById('form-famille').addEventListener('submit', e => {
  e.preventDefault();
  const input = document.getElementById('nouvelle-famille');
  const nom = input.value.trim();
  if (nom) {
    donnees.familles.push({ id: genererId(), nom: nom });
    sauvegarder();
    input.value = '';
    afficherListe();
  }
});

document.getElementById('form-categorie').addEventListener('submit', e => {
  e.preventDefault();
  const input = document.getElementById('nouvelle-categorie');
  const nom = input.value.trim();
  if (nom) {
    donnees.categories.push({ id: genererId(), nom: nom });
    sauvegarder();
    input.value = '';
    afficherListe();
  }
});

afficherListe();