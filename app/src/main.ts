/**
 * Cablage de l'interface des ancrages et recouvrements.
 *
 * Ce module ne calcule RIEN : il lit les champs, appelle le noyau, et confie
 * a `form`, `vue`, `croquis` et `export` — tous purs — la mise en forme.
 */

import { avertissementAnnexeLu, brancherFeuilles, lireAnnexe, optionsAnnexe, type BarreFeuilles, type Json } from 'aedificium-ui';
import {
  definirLangue,
  langueDuDocument,
  noteDeCalculHtml, telechargerNotePdf,
  notationTexte,
  ouvrirOuTelecharger,
  resultatsEnCsv,
  svgAutonome,
  telecharger,
  type BlocResultat,
} from 'aedificium-ui';
import {
  tableauParDiametre,
  verifierAncrage,
  verifierCadre,
  verifierMandrin,
  verifierRecouvrement,
  type ProfilEc2,
  type ResultatAncrage,
  type ResultatRecouvrement,
} from '../../src/index';
import { champsDepuisModele, donneesAncrage, donneesRecouvrement, modeleDepuisChamps, modeleParDefaut, type ModeleSaisie } from './form';
import { coefsDeLAnnexe, profilDeCalcul } from './annexe';
import { croquisAncrage, croquisRecouvrement } from './croquis';
import { noteDuCalcul } from './note';
import { classeurDuCalcul, fichierExcel, TYPE_XLSX } from './excel';
import {
  avertissementsHtml,
  blocEntrees,
  blocSynthese,
  blocVerdict,
  lignesAncrage,
  lignesMandrinEtCadre,
  lignesRecouvrement,
  messageDErreur,
  syntheseHtml,
  tableHtml,
  verdictHtml,
} from './vue';
import { STYLES_TRACE, blocsEnTexte } from './export';
import { phrase, textes } from './textes';
import './style.css';
import { brancherAides, brancherColonnes, langueCourante } from 'aedificium-ui';
import { aide } from './aides';

definirLangue(langueDuDocument(document));

function exige<T extends Element>(selecteur: string): T {
  const trouve = document.querySelector(selecteur);
  if (trouve === null) throw new Error(textes().messages.elementAbsent(selecteur));
  return trouve as T;
}

const CLE_CARTOUCHE = 'dispositions-constructives:cartouche';
const formulaire = exige<HTMLFormElement>('#formulaire');

// Infobulles d'aide des champs (aedificium-ui) : survol du libelle, focus au clavier, toucher.
// Delegation sur la racine : les listes regenerees gardent leur aide.
brancherAides(formulaire, aide);
const sorties = exige<HTMLElement>('#sorties');
const champProjet = exige<HTMLInputElement>('[data-role="projet"]');
const champElement = exige<HTMLInputElement>('[data-role="element"]');

/** Cartouche enregistre : toute valeur absente ou illisible vaut chaine vide. */
function lireCartouche(): { projet: string; element: string } {
  try {
    const brut: unknown = JSON.parse(localStorage.getItem(CLE_CARTOUCHE) ?? 'null');
    if (brut === null || typeof brut !== 'object') return { projet: '', element: '' };
    const o = brut as Record<string, unknown>;
    return {
      projet: typeof o.projet === 'string' ? o.projet : '',
      element: typeof o.element === 'string' ? o.element : '',
    };
  } catch {
    return { projet: '', element: '' };
  }
}

function enregistrerCartouche(): void {
  try {
    localStorage.setItem(CLE_CARTOUCHE, JSON.stringify({ projet: champProjet.value, element: champElement.value }));
  } catch {
    // Stockage indisponible : le cartouche reste valable pour la note courante.
  }
}

const zones = {
  erreurSaisie: exige<HTMLElement>('[data-role="erreur-saisie"]'),
  erreur: exige<HTMLElement>('[data-role="erreur"]'),
  avertissements: exige<HTMLElement>('[data-role="avertissements"]'),
  verdict: exige<HTMLElement>('[data-role="verdict"]'),
  croquis: exige<HTMLElement>('[data-role="croquis"]'),
  corps: exige<HTMLElement>('[data-role="corps"]'),
  erreurMandrin: exige<HTMLElement>('[data-role="erreur-mandrin"]'),
  mandrins: exige<HTMLElement>('[data-role="mandrins-corps"]'),
  synthese: exige<HTMLElement>('[data-role="synthese-corps"]'),
};

function champs(): (HTMLInputElement | HTMLSelectElement)[] {
  return Array.from(formulaire.querySelectorAll('[data-champ]'));
}

function valeursDesChamps(): Record<string, string> {
  const v: Record<string, string> = {};
  for (const el of champs()) {
    const nom = el.getAttribute('data-champ');
    if (nom === null) continue;
    v[nom] = el instanceof HTMLInputElement && el.type === 'checkbox' ? (el.checked ? 'oui' : 'non') : el.value;
  }
  return v;
}

function ecrireModele(m: ModeleSaisie): void {
  const v = champsDepuisModele(m);
  for (const el of champs()) {
    const nom = el.getAttribute('data-champ');
    if (nom === null || v[nom] === undefined) continue;
    if (el instanceof HTMLInputElement && el.type === 'checkbox') el.checked = v[nom] === 'oui';
    else el.value = v[nom];
  }
}

function ajusterLesGroupes(m: ModeleSaisie): void {
  const vis: Record<string, boolean> = {
    paquet: m.paquet,
    'sig-saisie': m.sigMode === 'saisie',
    'sig-reduite': m.sigMode === 'reduite',
    'adh-declarees': m.adhMode === 'declarees',
    'adh-geometrie': m.adhMode === 'geometrie',
    methode: m.mode === 'ancrage',
    confinement: m.confinement,
    recouvrement: m.mode === 'recouvrement',
  };
  for (const [g, visible] of Object.entries(vis)) exige<HTMLElement>(`[data-groupe="${g}"]`).hidden = !visible;
}

function montrer(el: HTMLElement, message: string | null): void {
  el.textContent = message === null ? '' : notationTexte(message);
  el.hidden = message === null;
}

interface Etat {
  profil: ProfilEc2;
  modele: ModeleSaisie;
  resultat: { type: 'ancrage'; r: ResultatAncrage } | { type: 'recouvrement'; r: ResultatRecouvrement } | null;
  croquis: string;
  lignes: BlocResultat[];
}

let etat: Etat | null = null;

/** Feuilles de calcul d'un projet de la suite : la feuille est le releve des champs. */
let barre: BarreFeuilles | null = null;

function rafraichir(): void {
  barre?.signaler();
  const lecture = modeleDepuisChamps(valeursDesChamps());
  if (!lecture.ok) {
    montrer(zones.erreurSaisie, lecture.message);
    return;
  }
  montrer(zones.erreurSaisie, null);
  const m = lecture.modele;
  ajusterLesGroupes(m);
  const profil = profilDeCalcul(m.annexe, m.coefs);
  const avertissementsAnnexe = m.annexe === 'lu' ? [avertissementAnnexeLu()].filter((a) => a !== '') : [];
  const blocs: BlocResultat[] = [];

  let resultat: Etat['resultat'] = null;
  let croquis = '';
  try {
    if (m.mode === 'ancrage') {
      const r = verifierAncrage(donneesAncrage(m), profil);
      resultat = { type: 'ancrage', r };
      croquis = croquisAncrage(r, m.forme, m.confinement);
      zones.verdict.innerHTML = verdictHtml(r.verdict, r.motif);
      zones.avertissements.innerHTML = avertissementsHtml([...avertissementsAnnexe, ...r.avertissements]);
      const lignes = lignesAncrage(r);
      zones.corps.innerHTML = tableHtml(lignes);
      blocs.push({ titre: textes().blocs.ancrage, lignes, note: null }, blocVerdict(r.verdict, r.motif));
    } else {
      const r = verifierRecouvrement(donneesRecouvrement(m), profil);
      resultat = { type: 'recouvrement', r };
      croquis = croquisRecouvrement(r);
      zones.verdict.innerHTML = verdictHtml(r.verdict, r.motif);
      const couture = r.armatureDeCouture.requise ? [r.armatureDeCouture.repartition] : [];
      zones.avertissements.innerHTML = avertissementsHtml([...avertissementsAnnexe, ...r.ancrage.avertissements, ...couture]);
      const base = lignesAncrage(r.ancrage).slice(0, 7);
      const lignes = lignesRecouvrement(r);
      zones.corps.innerHTML = tableHtml([...base, ...lignes]);
      blocs.push(
        { titre: textes().blocs.adherence, lignes: base, note: null },
        { titre: textes().blocs.recouvrement, lignes, note: r.armatureDeCouture.requise ? phrase(r.armatureDeCouture.repartition) : null },
        blocVerdict(r.verdict, r.motif)
      );
    }
    zones.croquis.innerHTML = croquis;
    montrer(zones.erreur, null);
  } catch (e) {
    montrer(zones.erreur, messageDErreur(e));
    blocs.push({ titre: m.mode === 'ancrage' ? textes().blocs.ancrageSeul : textes().blocs.recouvrementSeul, lignes: [], note: messageDErreur(e) });
  }

  try {
    const mandrin = verifierMandrin(m.phi, profil, m.phiM, null);
    const cadre = verifierCadre(m.phiCadre, m.typeCadre, profil, m.retour);
    const lignes = lignesMandrinEtCadre(mandrin, cadre);
    zones.mandrins.innerHTML = tableHtml(lignes);
    blocs.push({ titre: textes().blocs.mandrins, lignes, note: null });
    montrer(zones.erreurMandrin, null);
  } catch (e) {
    montrer(zones.erreurMandrin, messageDErreur(e));
    // L'ecran affiche l'erreur : la note la porte aussi, plutot qu'un silence.
    blocs.push({ titre: textes().blocs.mandrins, lignes: [], note: messageDErreur(e) });
  }

  const synthese = tableauParDiametre(donneesAncrage({ ...m, mode: 'ancrage' }), profil, m.rho1);
  zones.synthese.innerHTML = syntheseHtml(synthese);
  blocs.push(blocSynthese(synthese));

  etat = { profil, modele: m, resultat, croquis, lignes: blocs };
}

document.addEventListener('click', (ev) => {
  const cible = ev.target;
  if (!(cible instanceof HTMLElement)) return;
  const action = cible.dataset.action;
  if (action === undefined || !action.startsWith('exporter-')) return;
  if (etat === null) return;
  const e = etat;
  const base = `${e.modele.mode}-HA${e.modele.phi}`;
  if (action === 'exporter-croquis') {
    if (e.croquis === '') {
      montrer(zones.erreur, textes().messages.aucunCroquis);
      return;
    }
    telecharger(`${base}.svg`, svgAutonome(e.croquis, STYLES_TRACE), 'image/svg+xml;charset=utf-8');
  } else if (action === 'exporter-excel') {
    if (e.resultat === null) {
      montrer(zones.erreur, textes().messages.aucunClasseur);
      return;
    }
    const classeur = classeurDuCalcul(e.modele, e.resultat, e.profil, {
      titre: exige<HTMLElement>('header h1').textContent ?? 'dispositions-constructives',
      projet: champProjet.value,
      element: champElement.value,
      date: new Date().toISOString().slice(0, 10),
    });
    const f = fichierExcel(classeur, base);
    telecharger(f.nom, f.octets, TYPE_XLSX);
  } else if (action === 'exporter-resultats') {
    telecharger(`${base}.csv`, resultatsEnCsv(blocsEnTexte([blocEntrees(e.modele), ...e.lignes])), 'text/csv;charset=utf-8');
  } else if (action === 'exporter-note' || action === 'exporter-note-pdf') {
    const pdf = action === 'exporter-note-pdf';
    const noteCalc = noteDuCalcul(e.profil, e.modele, {
      projet: champProjet.value,
      element: champElement.value,
      date: new Date().toISOString().slice(0, 10),
    });
    // PDF construit au clic ; en cas d'echec, la note HTML prend le relais.
    if (pdf) void telechargerNotePdf(`${base}-note.pdf`, noteCalc, STYLES_TRACE).catch(() => ouvrirOuTelecharger(`${base}-note.html`, noteDeCalculHtml(noteCalc, STYLES_TRACE)));
    else ouvrirOuTelecharger(`${base}-note.html`, noteDeCalculHtml(noteCalc, STYLES_TRACE));
  }
});

exige<HTMLSelectElement>('[data-champ="annexe"]').innerHTML = optionsAnnexe('recommande');
ecrireModele(modeleParDefaut());
// Changer d'annexe repremplit ses coefficients ; chacun reste modifiable ensuite.
formulaire.addEventListener('change', (ev) => {
  const cible = ev.target;
  if (!(cible instanceof HTMLSelectElement) || cible.dataset.champ !== 'annexe') return;
  const coefs = coefsDeLAnnexe(lireAnnexe(cible.value));
  for (const [k, x] of Object.entries(coefs)) {
    const champ = formulaire.querySelector<HTMLInputElement>(`[data-champ="coef_${k}"]`);
    if (champ !== null) champ.value = champsDepuisModele({ ...modeleParDefaut(), coefs })[`coef_${k}`] ?? String(x);
  }
});
formulaire.addEventListener('input', rafraichir);
formulaire.addEventListener('change', rafraichir);
const cartouche = lireCartouche();
champProjet.value = cartouche.projet;
champElement.value = cartouche.element;
// Hors formulaire : un changement de cartouche ne relance pas le calcul.
sorties.addEventListener('input', enregistrerCartouche);
barre = brancherFeuilles({
  app: 'dispositions-constructives',
  nomApp: exige<HTMLElement>('header h1').textContent ?? 'dispositions-constructives',
  conteneur: exige<HTMLElement>('[data-role="feuilles"]'),
  lire: () => valeursDesChamps() as Json,
  charger: (d) => {
    ecrireModele(modeleParDefaut());
    if (d !== null) {
      const v = d as Record<string, string>;
      for (const el of champs()) {
        const valeur = v[el.getAttribute('data-champ') ?? ''];
        if (valeur === undefined) continue;
        if (el instanceof HTMLInputElement && el.type === 'checkbox') el.checked = valeur === 'oui';
        else el.value = valeur;
      }
    }
    rafraichir();
  },
});

rafraichir();

/**
 * Colonnes redimensionnables (aedificium-ui) : la saisie et les resultats se partagent la largeur au
 * gre de l'utilisateur, largeurs gardees dans ce navigateur, double-clic pour revenir
 * aux largeurs par defaut. Seulement au-dessus de 60rem ; en dessous, la feuille de
 * style empile les colonnes et rien n'est applique.
 */
const grille = document.querySelector('main');
if (grille instanceof HTMLElement) {
  brancherColonnes(grille, {
    cle: 'dispositions-constructives',
    minimums: [320, 400],
    actifSi: '(min-width: 60.01rem)',
    libelle:
      langueCourante() === 'en'
        ? 'Drag to resize the columns; double-click: default widths'
        : 'Tirer pour redimensionner les colonnes ; double-clic : largeurs par défaut',
  });
}

if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  void import('./pwa').then((m) => m.enregistrerServiceWorker());
}
