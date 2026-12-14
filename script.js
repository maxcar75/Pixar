// script.js : construit le contenu de chaque page à partir de FILMS (films-data.js), puis active les carrousels.
// Chaque bloc ne s'exécute que si son conteneur existe dans la page.

// Méthodologie : seuil de rentabilité estimé = budget × 2,5 (convention de comparaison, pas un bénéfice).
const SEUIL_RENTABILITE = 2.5;
// À partir de ×3 : rentabilité élevée (jaune). Entre ×2,5 et ×3 : rentabilité faible (bleu).
const SEUIL_ELEVEE = 3;

/* ---------- Petites fonctions utiles ---------- */

// Échappe le texte avant de l'insérer dans le HTML
const esc = (texte) => String(texte ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Multiplicateur = recettes / budget ; null si le budget n'est pas renseigné (on n'invente jamais de budget)
const multiplicateur = (film) =>
  film.budget_production > 0 && film.recettes_mondiales !== null ? film.recettes_mondiales / film.budget_production : null;

// < 2,5 orange (pas rentable) | 2,5 à < 3 bleu (faible) | >= 3 jaune (élevée)
const statut = (m) => (m < SEUIL_RENTABILITE ? 'pas-rentable' : m < SEUIL_ELEVEE ? 'faible' : 'elevee');

// 394436586 → « 394 M$ »
const millions = (dollars) =>
  dollars === null ? 'Non renseigné' : `${Math.round(dollars / 1e6).toLocaleString('fr-FR')} M$`;

// 3.478 → « x3,5 »
const fois = (m) => `x${m.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`;

const lienFiche = (film) => `film.html?slug=${encodeURIComponent(film.slug)}`;

// Affiche du film (ratio 2/3). width/height réservent la place avant le chargement ;
// lazy = chargée seulement près de l'écran ; si l'image manque, elle est retirée et le fond gris reste visible.
const affiche = (film, lazy = true) =>
  film.affiche_webp
    ? `<img src="${esc(film.affiche_webp)}" alt="Affiche de ${esc(film.titre)}" width="400" height="600" decoding="async" ${lazy ? 'loading="lazy"' : 'fetchpriority="high"'} onerror="this.remove()">`
    : '';

// Carte d'un film (affiche, titre, année) qui mène à sa fiche
const carteFilm = (film) => `
  <li>
    <a class="carte-film" href="${lienFiche(film)}">
      <span class="carte-film__affiche">${affiche(film)}</span>
      <span class="carte-film__titre">${esc(film.titre)}</span>
      <span class="carte-film__annee">${film.annee}</span>
    </a>
  </li>`;

const premiere = FILMS[0].annee;
const derniere = FILMS[FILMS.length - 1].annee;

/* ---------- Années de début et de fin dans les textes ---------- */
document.querySelectorAll('[data-premiere]').forEach((el) => { el.textContent = premiere; });
document.querySelectorAll('[data-derniere]').forEach((el) => { el.textContent = derniere; });
document.querySelectorAll('[data-nb-films]').forEach((el) => { el.textContent = FILMS.length; });

/* ---------- Listes de cartes : carrousel de l'accueil et grille du catalogue ---------- */
document.querySelectorAll('[data-tous-les-films]').forEach((liste) => {
  liste.innerHTML = FILMS.map(carteFilm).join('');
});

/* ---------- Graphique 1 : multiplicateur de rentabilité par année (accueil) ---------- */
const graph1 = document.getElementById('graphique-1');
if (graph1) {
  // Regroupe les films par année : 2015, 2017 et 2026 ont deux films, donc deux barres côte à côte
  const annees = new Map();
  FILMS.forEach((film) => {
    if (!annees.has(film.annee)) annees.set(film.annee, []);
    annees.get(film.annee).push(film);
  });

  // Échelle : au moins x10, arrondie au multiple de 2,5 supérieur
  const maxM = Math.max(...FILMS.map((f) => multiplicateur(f) ?? 0));
  const yMax = Math.max(10, Math.ceil(maxM / SEUIL_RENTABILITE) * SEUIL_RENTABILITE);
  const pos = (v) => `${((v / yMax) * 100).toFixed(3)}%`;

  const graduations = [1];
  for (let v = SEUIL_RENTABILITE; v <= yMax + 0.001; v += SEUIL_RENTABILITE) graduations.push(v);

  const barre = (film) => {
    const m = multiplicateur(film);
    const budget = film.budget_production;
    const label = `${film.titre} (${film.annee}) : box-office ${millions(film.recettes_mondiales)}, budget ${budget === null ? 'non renseigné' : millions(budget)}, ${m === null ? 'multiplicateur non calculable' : `multiplicateur ${fois(m)}`}. Ouvrir la fiche du film.`;
    const classes = m === null ? 'barre--inconnu' : `barre--${statut(m)}${m / yMax > 0.6 ? ' barre--haute' : ''}`;

    return `
      <a class="barre ${classes}" href="${lienFiche(film)}" ${m === null ? '' : `style="--h: ${pos(m)}"`} aria-label="${esc(label)}">
        ${m === null ? '<span class="barre__inconnu" aria-hidden="true">?</span>' : ''}
        <span class="barre__info" aria-hidden="true">
          <span class="barre__info-haut">
            <span class="barre__vignette">${affiche(film)}</span>
            <span class="barre__texte">
              <span class="barre__nom">${esc(film.titre)}</span>
              <span class="barre__ligne">Box-office :<strong>${millions(film.recettes_mondiales)}</strong></span>
              <span class="barre__ligne">Budget :<strong>${budget === null ? 'Non renseigné' : millions(budget)}</strong></span>
              <span class="barre__ligne">Multiplicateur :<strong>${m === null ? '—' : fois(m)}</strong></span>
            </span>
          </span>
          <span class="barre__bouton">En savoir plus →</span>
        </span>
      </a>`;
  };

  graph1.innerHTML = `
    <div class="graph__entete">
      <p class="graph__axe-titre" id="graph1-titre">Multiplicateur de rentabilité</p>
      <ul class="graph__legende">
        <li><span class="graph__pastille graph__pastille--pas-rentable"></span>Pas rentable (&lt; x2,5)</li>
        <li><span class="graph__pastille graph__pastille--faible"></span>Rentabilité faible (x2,5 à x3)</li>
        <li><span class="graph__pastille graph__pastille--elevee"></span>Rentabilité élevée (≥ x3)</li>
        <li><span class="graph__pastille graph__pastille--inconnu"></span>Budget non renseigné</li>
      </ul>
    </div>
    <div class="graph__scroll">
      <div class="graph__defil">
        <div class="graph__corps">
          <div class="graph__plot">
            <div class="graph__axe" aria-hidden="true"></div>
            ${graduations.map((v) => `<span class="graph__tick${v === SEUIL_RENTABILITE ? ' graph__tick--seuil' : ''}" style="--pos: ${pos(v)}" aria-hidden="true">x${String(v).replace('.', ',')}</span>`).join('')}
            <div class="graph__seuil" style="--pos: ${pos(SEUIL_RENTABILITE)}" aria-hidden="true"></div>
            <ol class="graph__slots" aria-labelledby="graph1-titre">
              ${[...annees.values()].map((films) => `<li class="graph__slot"><div class="graph__barres">${films.map(barre).join('')}</div></li>`).join('')}
            </ol>
          </div>
          <div class="graph__annees" aria-hidden="true">
            ${[...annees.keys()].map((a) => `<span class="graph__annee">${a}</span>`).join('')}
          </div>
        </div>
      </div>
    </div>
    <figcaption class="graph__note">
      Ligne rouge en pointillés : seuil de rentabilité estimé (budget × 2,5). C'est une convention de comparaison, pas un bénéfice net.
      Montants nominaux en dollars de l'année de sortie. Survolez ou touchez une barre pour ouvrir la fiche du film.
    </figcaption>`;
}

/* ---------- Fiche film (film.html?slug=...) ---------- */
const fiche = document.getElementById('fiche');
if (fiche) {
  // Film demandé dans l'URL, repli sur Toy Story puis sur le premier film
  const slug = new URLSearchParams(window.location.search).get('slug') || 'toy-story';
  let index = FILMS.findIndex((f) => f.slug === slug);
  if (index === -1) index = Math.max(0, FILMS.findIndex((f) => f.slug === 'toy-story'));
  const film = FILMS[index];

  const budget = film.budget_production;
  const recettes = film.recettes_mondiales;
  const m = multiplicateur(film);
  const seuil = budget === null ? null : budget * SEUIL_RENTABILITE;

  // Échelle du graphique 2 : la plus grande valeur affichée occupe toute la hauteur
  const echelle = Math.max(recettes ?? 0, seuil ?? 0, 1);
  const pct = (v) => `${((v / echelle) * 100).toFixed(2)}%`;

  let texteStatut = 'Multiplicateur non calculable : budget non renseigné.';
  if (m !== null) {
    if (Math.abs(m - SEUIL_RENTABILITE) < 0.005) texteStatut = 'Seuil estimé atteint.';
    else texteStatut = m > SEUIL_RENTABILITE ? 'Seuil estimé dépassé.' : 'Seuil estimé non atteint.';
  }

  // Moyenne des multiplicateurs des autres films dont le budget est renseigné
  const autres = FILMS.filter((f) => f.id !== film.id).map(multiplicateur).filter((v) => v !== null);
  const moyenne = autres.length ? autres.reduce((a, b) => a + b, 0) / autres.length : null;

  document.title = `${film.titre} · Les films Pixar sont-ils rentables ?`;

  fiche.innerHTML = `
    <a class="fiche__retour" href="catalogue.html">Revenir au choix des films →</a>
    <div class="fiche__grille">
      <div class="fiche__affiche">${affiche(film, false)}</div>

      <div class="fiche__texte">
        <h1 class="fiche__titre">${esc(film.titre)}</h1>
        ${film.accroche ? `<p class="fiche__accroche">${esc(film.accroche)}</p>` : ''}
        <dl class="fiche__infos">
          <div class="info"><dt>Sortie</dt><dd>${film.annee}</dd></div>
          <div class="info"><dt>Durée</dt><dd>${film.duree ? `${film.duree} min` : 'Non renseignée'}</dd></div>
          <div class="info"><dt>Réalisation</dt><dd>${esc(film.realisateur ?? 'Non renseignée')}</dd></div>
        </dl>
        <h2 class="fiche__synopsis-titre">Synopsis</h2>
        <p class="fiche__synopsis">${esc(film.synopsis ?? 'Synopsis non renseigné.')}</p>
      </div>

      <!-- Graphique 2 : budget de production vs box-office mondial (HTML/CSS pur) -->
      <figure class="graph2" id="graphique-2">
        <figcaption class="graph2__titre">Budget et box-office</figcaption>
        <p class="graph2__mult">${m === null ? '—' : fois(m)}</p>
        <div class="graph2__plot" aria-hidden="true">
          ${budget === null
            ? '<div class="graph2__barre graph2__barre--vide"><span>Budget non renseigné</span></div>'
            : `<div class="graph2__barre graph2__barre--budget" style="--h: ${pct(budget)}"><span>${millions(budget)}</span></div>`}
          ${recettes === null ? '' : `<div class="graph2__barre graph2__barre--box" style="--h: ${pct(recettes)}"><span>${millions(recettes)}</span></div>`}
          ${seuil === null ? '' : `<div class="graph2__seuil" style="--pos: ${pct(seuil)}"><span>Seuil x2,5</span></div>`}
        </div>
        <dl class="graph2__valeurs">
          <div><dt><span class="graph2__pastille graph2__pastille--budget"></span>Budget</dt><dd>${budget === null ? 'Budget non renseigné' : millions(budget)}</dd></div>
          <div><dt><span class="graph2__pastille graph2__pastille--box"></span>Box-office mondial</dt><dd>${millions(recettes)}</dd></div>
          <div><dt><span class="graph2__pastille graph2__pastille--seuil"></span>Seuil estimé</dt><dd>${seuil === null ? '—' : millions(seuil)}</dd></div>
          <div><dt>Multiplicateur</dt><dd>${m === null ? 'Non calculable' : fois(m)}</dd></div>
          ${moyenne === null ? '' : `<div><dt>Moyenne des autres films</dt><dd>${fois(moyenne)}</dd></div>`}
        </dl>
        <p class="graph2__statut">${texteStatut}</p>
      </figure>
    </div>`;

  // Les 3 films suivants dans la chronologie (on repart au début après le dernier film)
  const suivants = [1, 2, 3].map((n) => FILMS[(index + n) % FILMS.length]);
  document.getElementById('films-suivants').innerHTML = suivants.map(carteFilm).join('');
  document.getElementById('titre-film-courant').textContent = film.titre;
}

/* ---------- Page « En savoir plus » : grands constats calculés depuis les données ---------- */
const constats = document.getElementById('constats');
if (constats) {
  const avecBudget = FILMS.filter((f) => multiplicateur(f) !== null).sort((a, b) => multiplicateur(b) - multiplicateur(a));
  const sansBudget = FILMS.filter((f) => multiplicateur(f) === null).map((f) => f.titre);
  const sousSeuil = avecBudget.filter((f) => multiplicateur(f) < SEUIL_RENTABILITE).map((f) => f.titre);
  const meilleur = avecBudget[0];
  const plusFaible = avecBudget[avecBudget.length - 1];

  constats.innerHTML = `
    <li><strong>Meilleur multiplicateur :</strong> ${esc(meilleur.titre)} (${meilleur.annee}), ${fois(multiplicateur(meilleur))}.</li>
    <li><strong>Plus faible multiplicateur :</strong> ${esc(plusFaible.titre)} (${plusFaible.annee}), ${fois(multiplicateur(plusFaible))}.</li>
    <li><strong>${sousSeuil.length} film${sousSeuil.length > 1 ? 's' : ''} sous le seuil estimé de x2,5 :</strong> ${esc(sousSeuil.join(', ') || 'aucun')}.</li>
    ${sansBudget.length ? `<li><strong>Budget non renseigné :</strong> ${esc(sansBudget.join(', '))}. Leur multiplicateur n'est pas calculé.</li>` : ''}`;
}

/* ---------- Carrousels : chaque flèche avance ou recule d'une carte ---------- */
// On repère la carte alignée à gauche, puis on vise le début exact de la suivante : aucune carte ne reste bloquée à moitié.
document.querySelectorAll('[data-carrousel]').forEach((carrousel) => {
  const fenetre = carrousel.querySelector('.carrousel__fenetre');
  const cartes = [...carrousel.querySelectorAll('.carrousel__piste > li')];
  const precedent = carrousel.querySelector('[data-direction="-1"]');
  const suivant = carrousel.querySelector('[data-direction="1"]');
  if (!fenetre || cartes.length === 0 || !precedent || !suivant) return;

  const positionCarte = (i) => cartes[i].offsetLeft - cartes[0].offsetLeft;
  const maxDefilement = () => fenetre.scrollWidth - fenetre.clientWidth;

  // Désactive « ← » au début et « → » à la fin
  const majFleches = () => {
    precedent.disabled = fenetre.scrollLeft <= 1;
    suivant.disabled = fenetre.scrollLeft >= maxDefilement() - 1;
  };

  const defiler = (sens) => {
    let actuelle = 0;
    cartes.forEach((carte, i) => {
      if (Math.abs(positionCarte(i) - fenetre.scrollLeft) < Math.abs(positionCarte(actuelle) - fenetre.scrollLeft)) actuelle = i;
    });
    const cible = Math.min(Math.max(actuelle + sens, 0), cartes.length - 1);
    fenetre.scrollTo({ left: Math.min(positionCarte(cible), maxDefilement()), behavior: 'smooth' });
  };

  precedent.addEventListener('click', () => defiler(-1));
  suivant.addEventListener('click', () => defiler(1));
  fenetre.addEventListener('scroll', majFleches, { passive: true });
  window.addEventListener('resize', majFleches);
  majFleches();
});
