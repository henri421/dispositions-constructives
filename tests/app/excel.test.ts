/**
 * Classeur Excel de l'app (fiche 11.3, T5/T6) : cartouche, traduction en
 * anglais (aucun reste de francais, concordance inchangee) et nom de fichier.
 */

import { afterEach, describe, expect, it } from 'vitest';
import { classeurDeCalcul as miseEnPage, definirLangue, ecartsDeConcordance, verifierGabaritXlsx, type ClasseurCalcul } from 'aedificium-ui';
import { verifierAncrage, verifierRecouvrement } from '../../src/index';
import { donneesAncrage, donneesRecouvrement, modeleParDefaut, type ModeleSaisie } from '../../app/src/form';
import { profilDeCalcul } from '../../app/src/annexe';
import { classeurDuCalcul, fichierExcel } from '../../app/src/excel';

const INFOS = { titre: 'Ancrages et recouvrements', projet: 'Essai', element: '', date: '2026-11-29' };

function classeur(m: ModeleSaisie): ClasseurCalcul {
  const profil = profilDeCalcul(m.annexe, m.coefs);
  const resultat =
    m.mode === 'ancrage'
      ? ({ type: 'ancrage', r: verifierAncrage(donneesAncrage(m), profil) } as const)
      : ({ type: 'recouvrement', r: verifierRecouvrement(donneesRecouvrement(m), profil) } as const);
  return classeurDuCalcul(m, resultat, profil, INFOS);
}

const base = (o: Partial<ModeleSaisie>): ModeleSaisie => ({ ...modeleParDefaut(), ...o });

const MODELES: Array<[string, ModeleSaisie]> = [
  ['ancrage, constat', base({})],
  ['ancrage, crochet, confinement, longueur disponible', base({ forme: 'coude-ou-crochet', confinement: true, position: 'courant', disponible: 600, conditions: 'bonnes', a: 150, c1: 60 })],
  ['ancrage simplifie, paquet, contrainte reduite', base({ methode: 'simplifiee', forme: 'boucle', paquet: true, nb: 2, sigMode: 'reduite', soudees: true })],
  ['ancrage en compression', base({ sollicitation: 'compression', disponible: 300 })],
  ['recouvrement, couture, luxembourgeois', base({ mode: 'recouvrement', phi: 25, rho1: 60, annexe: 'lu', disponible: 1500, confinement: true, typeElement: 'dalle' })],
];

/** Textes affiches d'un classeur : titres, grandeurs, donnees de texte, sources, clauses, verifications. */
function textesDe(c: ClasseurCalcul): string[] {
  const t: string[] = [];
  for (const g of c.donnees) {
    t.push(g.titre);
    for (const l of g.lignes) t.push(l.grandeur, ...(l.source === undefined ? [] : [l.source]), ...(typeof l.valeur === 'string' ? [l.valeur] : []));
  }
  for (const g of c.calcul) {
    t.push(g.titre);
    for (const l of g.lignes) t.push(l.grandeur, ...(l.clause === undefined ? [] : [l.clause]));
  }
  for (const v of c.verifications) t.push(v.nom, ...(v.clause === undefined ? [] : [v.clause]));
  return t;
}

afterEach(() => definirLangue('fr'));

describe('classeur de l app', () => {
  for (const [nom, m] of MODELES) {
    it(`${nom} : concordance et gabarit, en francais et en anglais`, () => {
      definirLangue('fr');
      const fr = classeur(m);
      expect(ecartsDeConcordance(fr)).toEqual([]);
      expect(verifierGabaritXlsx(miseEnPage(fr))).toEqual([]);
      definirLangue('en');
      const en = classeur(m);
      expect(ecartsDeConcordance(en)).toEqual([]);
      expect(verifierGabaritXlsx(miseEnPage(en))).toEqual([]);

      // memes formules et memes valeurs dans les deux langues
      expect(en.calcul.flatMap((g) => g.lignes.map((l) => [l.nom, l.formule, l.valeur]))).toEqual(fr.calcul.flatMap((g) => g.lignes.map((l) => [l.nom, l.formule, l.valeur])));

      // aucun reste de francais : tout texte est traduit, ou identique dans les deux langues sans lettre francaise
      const tf = textesDe(fr);
      const te = textesDe(en);
      expect(te.length).toBe(tf.length);
      te.forEach((x, i) => {
        expect(x, `« ${tf[i]} »`).not.toMatch(/[àâçéèêëîïôûùüœÀÉ’]/);
        expect(x, `« ${tf[i]} »`).not.toMatch(/\b(longueur|barres?|béton|contrainte|enrobage|adhérence|recouvrement|ancrage|armatures?|diamètre|résistance)\b/i);
        if (x === tf[i]) expect(x).toMatch(/^[\d.()A-Za-z_,;§ -]*$/);
      });
      expect(te).not.toContain('Longueur d’ancrage');
    });
  }

  it('le cartouche porte l outil, la norme, l annexe et un nom d element par defaut', () => {
    const c = classeur(MODELES[0][1]);
    expect(c.cartouche.outil).toBe('dispositions-constructives');
    expect(c.cartouche.norme).toBe('EN 1992-1-1:2004');
    expect(c.cartouche.element).toBe('Ancrage HA16');
    expect(c.cartouche.annexe).toBeTruthy();
  });

  it('une longueur disponible produit la verification, son absence non', () => {
    expect(classeur(base({})).verifications).toEqual([]);
    expect(classeur(base({ disponible: 800 })).verifications).toHaveLength(1);
    expect(classeur(base({ mode: 'recouvrement', disponible: 1500 })).verifications[0].sollicitation).toBe('l_0');
  });

  it('nom de fichier sans accent ni espace', () => {
    const c = classeur(base({}));
    const f = fichierExcel({ ...c, cartouche: { ...c.cartouche, element: 'Poutre n°1 é' } }, 'ancrage-HA16');
    expect(f.nom).toBe('dispositions-constructives_Poutre-n-1-e_ancrage-HA16_2026-11-29.xlsx');
    expect(f.octets.length).toBeGreaterThan(1000);
  });
});
