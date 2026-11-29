/**
 * Classeur Excel a formules (fiche 11.3, T5/T6) : le classeur dit la meme
 * chose que le noyau sur chaque branche (conditions d'adherence, diametre,
 * traction et compression, formes d'extremite, methodes, confinement,
 * pression, paquets, recouvrement) et respecte le gabarit commun.
 */

import { describe, expect, it } from 'vitest';
import { classeurDeCalcul, ecartsDeConcordance, FONCTIONS_XLSX_PERMISES, verifierGabaritXlsx, type CartoucheXlsx, type ClasseurCalcul } from 'aedificium-ui';
import {
  classeurAncrage,
  classeurRecouvrement,
  ec2Recommande,
  verifierAncrage,
  verifierRecouvrement,
  type DonneesAncrage,
  type DonneesRecouvrement,
} from '../src/index';
import { CONFINEMENT_POUTRE, donneesBase, donneesRecouvrement } from './fixtures';

const P = ec2Recommande();
const CARTOUCHE: CartoucheXlsx = {
  titre: 'Ancrages et recouvrements',
  projet: 'Essai',
  element: 'Poutre P1',
  outil: 'dispositions-constructives',
  version: '0.3.0 (test)',
  norme: 'EN 1992-1-1',
  date: '2026-11-29',
};

const ancrage = (o: Partial<DonneesAncrage> = {}): ClasseurCalcul => {
  const d = donneesBase(o);
  return classeurAncrage(d, verifierAncrage(d, P), P, CARTOUCHE);
};
const recouvrement = (o: Partial<DonneesRecouvrement> = {}): ClasseurCalcul => {
  const d = donneesRecouvrement(o);
  return classeurRecouvrement(d, verifierRecouvrement(d, P), P, CARTOUCHE);
};
const noms = (c: ClasseurCalcul): string[] => c.calcul.flatMap((g) => g.lignes.map((l) => l.nom));
const lignes = (c: ClasseurCalcul) => c.calcul.flatMap((g) => g.lignes);

const CAS_ANCRAGE: Array<[string, Partial<DonneesAncrage>]> = [
  ['barre droite, bonnes conditions, longueur requise', {}],
  ['mauvaises conditions', { adherence: { mode: 'declarees', conditions: 'mauvaises' } }],
  ['conditions deduites de la geometrie', { adherence: { mode: 'geometrie', inclinaison: 0, hauteurElement: 700, distanceAuFond: 500 } }],
  ['diametre 40 mm (eta_2 < 1)', { phi: 40, c1: 60, c: 60, a: 120 }],
  ['diametre 32 mm (eta_2 = 1)', { phi: 32, c1: 40, c: 40, a: 100 }],
  ['C80/95 : f_ctk plafonne a C60/75', { fck: 80 }],
  ['C55/67 : f_ctm au-dela de C50/60', { fck: 55 }],
  ['compression', { sollicitation: 'compression' }],
  ['compression, barres soudees', { sollicitation: 'compression', barresTransversalesSoudees: true }],
  ['crochet, c_d <= 3 phi (alpha_1 = 1)', { forme: 'coude-ou-crochet' }],
  ['crochet, c_d > 3 phi (alpha_1 = 0,7)', { forme: 'coude-ou-crochet', a: 200, c1: 80 }],
  ['boucle', { forme: 'boucle', c: 60 }],
  ['confinement de poutre, dans l angle', { confinement: CONFINEMENT_POUTRE }],
  ['confinement de dalle, brin courant', { confinement: { typeElement: 'dalle', sommeAst: 150, position: 'courant' } }],
  ['confinement exterieur (K = 0)', { confinement: { typeElement: 'poutre', sommeAst: 300, position: 'exterieur' } }],
  ['barres transversales soudees', { barresTransversalesSoudees: true }],
  ['pression transversale', { pressionTransversale: 3 }],
  ['borne 0,7 activee sur alpha_2 alpha_3 alpha_5', { a: 200, c1: 80, c: 80, confinement: { typeElement: 'dalle', sommeAst: 600, position: 'angle' }, pressionTransversale: 6 }],
  ['paquet de deux barres', { groupe: { nb: 2, verticalesComprimees: false } }],
  ['paquet de quatre barres verticales comprimees', { phi: 20, sollicitation: 'compression', groupe: { nb: 4, verticalesComprimees: true } }],
  ['contrainte saisie', { contrainte: { mode: 'saisie', sigma_sd: 250 } }],
  ['contrainte reduite', { contrainte: { mode: 'reduite', A_s_req: 400, A_s_prov: 500 } }],
  ['l_b,min = 10 phi gouverne', { contrainte: { mode: 'saisie', sigma_sd: 20 } }],
  ['l_b,min = 100 mm gouverne', { phi: 8, c1: 20, c: 20, a: 40, contrainte: { mode: 'saisie', sigma_sd: 10 } }],
  ['compression, l_b,min proportionnel', { sollicitation: 'compression', contrainte: { mode: 'saisie', sigma_sd: 400 } }],
  ['methode simplifiee, crochet', { methode: 'simplifiee', forme: 'coude-ou-crochet' }],
  ['methode simplifiee, crochet c_d > 3 phi', { methode: 'simplifiee', forme: 'coude-ou-crochet', a: 200, c1: 80 }],
  ['methode simplifiee, barre transversale soudee', { methode: 'simplifiee', barresTransversalesSoudees: true }],
  ['longueur disponible suffisante', { longueurDisponible: 1500 }],
  ['longueur disponible insuffisante (non conforme)', { longueurDisponible: 400 }],
];

const CAS_RECOUVREMENT: Array<[string, Partial<DonneesRecouvrement>]> = [
  ['rho_1 = 50 %', {}],
  ['rho_1 = 10 % (alpha_6 = 1)', { rho1: 10 }],
  ['rho_1 = 25 %', { rho1: 25 }],
  ['rho_1 = 100 % (alpha_6 plafonne a 1,5)', { rho1: 100 }],
  ['mauvaises conditions', { adherence: { mode: 'declarees', conditions: 'mauvaises' } }],
  ['confinement, dans l angle', { confinement: CONFINEMENT_POUTRE }],
  ['confinement insuffisant, borne 0,7', { confinement: { typeElement: 'dalle', sommeAst: 1200, position: 'angle' }, a: 200, c1: 80, c: 80 }],
  ['compression', { sollicitation: 'compression' }],
  ['pression transversale', { pressionTransversale: 4 }],
  ['HA25, armature de couture requise', { phi: 25, rho1: 50, c1: 40, c: 40, a: 100 }],
  ['paquet de trois barres', { groupe: { nb: 3, verticalesComprimees: false } }],
  ['contrainte reduite', { contrainte: { mode: 'reduite', A_s_req: 300, A_s_prov: 500 } }],
  ['l_0,min = 15 phi gouverne', { contrainte: { mode: 'saisie', sigma_sd: 20 }, rho1: 10 }],
  ['l_0,min = 200 mm gouverne', { phi: 8, c1: 20, c: 20, a: 40, contrainte: { mode: 'saisie', sigma_sd: 10 }, rho1: 10 }],
  ['longueur disponible suffisante', { longueurDisponible: 2000 }],
  ['longueur disponible insuffisante (non conforme)', { longueurDisponible: 500 }],
];

describe('concordance du classeur avec le noyau : ancrage', () => {
  for (const [nom, o] of CAS_ANCRAGE) {
    it(nom, () => {
      const d = donneesBase(o);
      const r = verifierAncrage(d, P);
      const c = classeurAncrage(d, r, P, CARTOUCHE);
      expect(ecartsDeConcordance(c)).toEqual([]);
      expect(verifierGabaritXlsx(classeurDeCalcul(c))).toEqual([]);
      // les resultats du noyau sont repris tels quels
      const l = lignes(c);
      expect(l.find((x) => x.nom === 'l_bd')?.valeur).toBe(r.l_bd);
      expect(l.find((x) => x.nom === 'l_b_rqd')?.valeur).toBe(r.l_b_rqd);
      expect(l.find((x) => x.nom === 'f_bd')?.valeur).toBe(r.f_bd);
      expect(l.every((x) => x.formule !== undefined)).toBe(true);
    });
  }
});

describe('concordance du classeur avec le noyau : recouvrement', () => {
  for (const [nom, o] of CAS_RECOUVREMENT) {
    it(nom, () => {
      const d = donneesRecouvrement(o);
      const r = verifierRecouvrement(d, P);
      const c = classeurRecouvrement(d, r, P, CARTOUCHE);
      expect(ecartsDeConcordance(c)).toEqual([]);
      expect(verifierGabaritXlsx(classeurDeCalcul(c))).toEqual([]);
      const l = lignes(c);
      expect(l.find((x) => x.nom === 'l_0')?.valeur).toBe(r.l_0);
      expect(l.find((x) => x.nom === 'alpha_6')?.valeur).toBe(r.alpha_6);
      expect(l.find((x) => x.nom === 'l_0_min')?.valeur).toBe(r.l_0_min);
      expect(l.every((x) => x.formule !== undefined)).toBe(true);
    });
  }
});

describe('contenu', () => {
  it('ancrage : donnees nommees, formules du noyau, aucune verification sans longueur disponible', () => {
    const c = ancrage();
    const donnees = c.donnees.flatMap((g) => g.lignes.map((l) => l.nom));
    for (const n of ['phi', 'f_ck', 'f_yk', 'gamma_C', 'gamma_S', 'alpha_ct', 'eta_1', 'a', 'c_1', 'v_c']) expect(donnees).toContain(n);
    const calcul = noms(c);
    for (const n of ['f_ctd', 'eta_2', 'f_bd', 'f_yd', 'sigma_sd', 'l_b_rqd', 'c_d', 'alpha_1', 'alpha_2', 'prod_235', 'prod_235r', 'l_b_calc', 'l_b_min', 'l_bd']) {
      expect(calcul).toContain(n);
    }
    expect(calcul.at(-1)).toBe('l_bd');
    expect(c.verifications).toEqual([]);
  });

  it('ancrage : la longueur disponible donne la verification et reprend les valeurs du noyau', () => {
    const d = donneesBase({ longueurDisponible: 400 });
    const r = verifierAncrage(d, P);
    expect(r.verdict).toBe('non-conforme');
    const c = classeurAncrage(d, r, P, CARTOUCHE);
    expect(c.verifications).toHaveLength(1);
    const v = c.verifications[0];
    expect([v.sollicitation, v.resistance]).toEqual(['l_bd', 'l_disp']);
    expect(v.valeurSollicitation).toBe(r.l_bd);
    expect(v.valeurResistance).toBe(400);
    expect(v.valeurSollicitation / v.valeurResistance).toBeGreaterThan(1);
  });

  it('recouvrement : alpha_6, l_0 et verification sur l_0', () => {
    const d = donneesRecouvrement({ longueurDisponible: 2000 });
    const r = verifierRecouvrement(d, P);
    const c = classeurRecouvrement(d, r, P, CARTOUCHE);
    const calcul = noms(c);
    for (const n of ['alpha_6', 'l_0_calc', 'l_0_min', 'l_0']) expect(calcul).toContain(n);
    expect(calcul).not.toContain('alpha_4');
    expect(c.verifications.map((v) => [v.sollicitation, v.resistance, v.valeurSollicitation])).toEqual([['l_0', 'l_disp', r.l_0]]);
  });

  it('recouvrement : alpha_4 n intervient pas meme avec des barres soudees', () => {
    const c = recouvrement({ barresTransversalesSoudees: true });
    expect(noms(c)).not.toContain('alpha_4');
    expect(ecartsDeConcordance(c)).toEqual([]);
  });

  it('une ligne de compression : alpha_1, alpha_2, alpha_3 fixes a 1, pas d alpha_5', () => {
    const c = ancrage({ sollicitation: 'compression' });
    const l = lignes(c);
    for (const n of ['alpha_1', 'alpha_2', 'alpha_3']) expect(l.find((x) => x.nom === n)?.formule).toBe('1');
    expect(noms(c)).not.toContain('alpha_5');
    expect(noms(c)).not.toContain('c_d');
  });

  it('paquet : phi_n remplace phi dans les formules', () => {
    const c = ancrage({ groupe: { nb: 2, verticalesComprimees: false } });
    const l = lignes(c);
    expect(l.find((x) => x.nom === 'phi_n')?.formule).toBe('phi*SQRT(n_b)');
    expect(l.find((x) => x.nom === 'l_b_rqd')?.formule).toContain('phi_n');
    expect(c.donnees.flatMap((g) => g.lignes.map((x) => x.nom))).toContain('n_b');
  });

  it('les sources des coefficients sont courtes (clause seule)', () => {
    const g = ancrage().donnees.flatMap((x) => x.lignes).find((l) => l.nom === 'gamma_C');
    expect(g?.source).toBe('tableau 2.1N');
  });

  it('les noms respectent le gabarit et les fonctions sont permises', () => {
    for (const c of [ancrage(), recouvrement({ confinement: CONFINEMENT_POUTRE, pressionTransversale: 2 })]) {
      const tous = [...c.donnees.flatMap((g) => g.lignes.map((l) => l.nom)), ...noms(c)].filter((n): n is string => n !== undefined);
      expect(new Set(tous).size).toBe(tous.length);
      for (const n of tous) {
        expect(n).toMatch(/^[A-Za-z_][A-Za-z0-9_]*$/);
        expect(n).not.toMatch(/^[A-Za-z]{1,3}\d+$/);
      }
      for (const l of lignes(c)) {
        const fonctions = [...(l.formule ?? '').matchAll(/([A-Z]+)\(/g)].map((m) => m[1]);
        for (const f of fonctions) expect(FONCTIONS_XLSX_PERMISES).toContain(f);
      }
    }
  });
});

describe('les cas couvrent chaque branche du noyau', () => {
  const ra = CAS_ANCRAGE.map(([, o]) => verifierAncrage(donneesBase(o), P));
  const rr = CAS_RECOUVREMENT.map(([, o]) => verifierRecouvrement(donneesRecouvrement(o), P));
  it('ancrage', () => {
    expect(new Set(ra.map((r) => r.origineLbMin))).toEqual(new Set(['proportionnelle', '10phi', 'plancher']));
    expect(new Set(ra.map((r) => r.conditionsAdherence))).toEqual(new Set(['bonnes', 'mauvaises']));
    expect(new Set(ra.map((r) => r.origineSigma))).toEqual(new Set(['f_yd', 'saisie', 'f_yd-reduit']));
    expect(new Set(ra.map((r) => r.verdict))).toEqual(new Set(['longueur-requise', 'conforme', 'non-conforme']));
    expect(ra.some((r) => r.borneProduitActivee)).toBe(true);
    expect(ra.some((r) => r.fckPlafonne)).toBe(true);
    expect(ra.some((r) => r.eta_2 < 1)).toBe(true);
    expect(ra.some((r) => r.methode === 'simplifiee')).toBe(true);
    for (const n of ['alpha_1', 'alpha_2', 'alpha_3', 'alpha_4', 'alpha_5'] as const) {
      expect(new Set(ra.map((r) => r.alphas[n].statut)).size).toBeGreaterThan(1);
    }
    expect(ra.some((r) => r.alphas.alpha_1.statut === 'calcule' && r.alphas.alpha_1.valeur === 0.7)).toBe(true);
    expect(ra.some((r) => r.alphas.alpha_1.statut === 'calcule' && r.alphas.alpha_1.valeur === 1)).toBe(true);
  });
  it('recouvrement', () => {
    expect(new Set(rr.map((r) => r.origineL0Min))).toEqual(new Set(['proportionnelle', '15phi', 'plancher']));
    expect(new Set(rr.map((r) => r.verdict))).toEqual(new Set(['longueur-requise', 'conforme', 'non-conforme']));
    expect(rr.some((r) => r.borneProduitActivee)).toBe(true);
    expect(rr.some((r) => r.armatureDeCouture.requise)).toBe(true);
    expect(rr.some((r) => !r.armatureDeCouture.requise)).toBe(true);
    expect(new Set(rr.map((r) => r.alpha_6)).has(1)).toBe(true);
    expect(new Set(rr.map((r) => r.alpha_6)).has(1.5)).toBe(true);
    expect(rr.some((r) => r.alpha_6 > 1 && r.alpha_6 < 1.5)).toBe(true);
  });
});
