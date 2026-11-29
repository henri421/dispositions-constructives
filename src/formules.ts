/**
 * Description du calcul pour le classeur Excel commun (fiche 11.3, T5/T6) :
 * les saisies, les formules en syntaxe Excel avec noms definis, et les
 * valeurs du noyau a mettre en cache. La mise en page est celle
 * d'aedificium-ui (`classeurDeCalcul`) ; ce module ne fournit que des donnees.
 *
 * Mode « formules » : toutes les lignes de calcul sont des formules. Les
 * hypotheses qui choisissent une branche du noyau (sollicitation, forme de
 * l'extremite, methode, presence d'un confinement ou d'une pression) sont
 * figees dans le classeur, qui represente le cas calcule ; les nombres restent
 * modifiables. Les conditions d'adherence entrent par le coefficient eta_1.
 *
 * Le classeur s'arrete au calcul des longueurs quand aucune longueur
 * disponible n'est saisie : le noyau ne conclut pas non plus. Le mandrin, les
 * cadres et la synthese par diametre de la note n'y figurent pas.
 *
 * Import de TYPES et de fonctions pures du noyau seulement, rien de `app/`.
 * Unites : mm, mm2, MPa, pourcentages en %.
 */

import type { CartoucheXlsx, ClasseurCalcul, GroupeXlsx, LigneCalculXlsx, LigneDonneeXlsx, VerificationXlsx } from 'aedificium-ui';
import type { DonneesAncrage, DonneesRecouvrement, OrigineCoefficient, ResultatAncrage, ResultatRecouvrement } from './domaines/resultat';
import type { ProfilEc2 } from './norms/profil';
import { aireBarre, coefficientK, valeurDe } from './ancrage/coefficients';
import { fctk005DepuisFctm, fctmDepuisFck } from './materiaux/materiaux';

const donnee = (grandeur: string, symbole: string, nom: string, valeur: number, unite: string, source?: string, decimales?: number): LigneDonneeXlsx => ({
  grandeur, symbole, nom, valeur, unite, decimales, source,
});
const texte = (grandeur: string, valeur: string, source?: string): LigneDonneeXlsx => ({ grandeur, symbole: '', valeur, unite: '', source });
const ligne = (grandeur: string, symbole: string, nom: string, formule: string, valeur: number, unite: string, clause?: string, decimales?: number): LigneCalculXlsx => ({
  grandeur, symbole, nom, formule, valeur, unite, clause, decimales,
});

/** Libelles de texte des hypotheses (traduits par l'app). */
const FORMES = { droite: 'barre droite', 'coude-ou-crochet': 'coude ou crochet', boucle: 'boucle' } as const;
const POSITIONS = { angle: 'dans l’angle d’un cadre', courant: 'le long d’un brin', exterieur: 'à l’extérieur' } as const;

/** Les cinq cas d'un coefficient : applicable (valeur) ou sans objet (rien dans le produit). */
const applicable = (o: OrigineCoefficient): boolean => o.statut !== 'non-applicable';

interface Recouvrement {
  d: DonneesRecouvrement;
  r: ResultatRecouvrement;
}

function construire(d: DonneesAncrage, r: ResultatAncrage, p: ProfilEc2, cartouche: CartoucheXlsx, rec: Recouvrement | null): ClasseurCalcul {
  const traction = d.sollicitation === 'traction';
  const generale = rec !== null || d.methode === 'generale';
  const paquet = d.groupe !== null && d.groupe.nb > 1;
  const phi = paquet ? 'phi_n' : 'phi';
  const soudees = d.barresTransversalesSoudees;
  const confine = traction && generale && d.confinement !== null;
  const pression = traction && generale && d.pressionTransversale > 0;
  const droite = d.forme === 'droite';
  // c_d n'intervient que si un coefficient le lit : alpha_2 (traction, methode generale) ou alpha_1 d'un coude.
  const besoinCd = traction && (generale || !droite);
  const besoinAs = confine || rec !== null;
  const sigmaMode = d.contrainte.mode;
  const alphas = r.alphas;
  const alpha3 = rec !== null ? rec.r.alpha_3 : alphas.alpha_3;

  // --- Donnees ---------------------------------------------------------------
  const barre: LigneDonneeXlsx[] = [donnee('Diamètre de la barre', 'φ', 'phi', d.phi, 'mm')];
  if (paquet) barre.push(donnee('Nombre de barres du paquet', 'n_b', 'n_b', (d.groupe as { nb: number }).nb, '-', '8.9.1(2)', 0));
  if (besoinCd) {
    if (d.forme !== 'boucle') {
      barre.push(donnee('Distance libre entre barres', 'a', 'a', d.a, 'mm', 'figure 8.3'));
      barre.push(donnee('Enrobage latéral', 'c_1', 'c_1', d.c1, 'mm', 'figure 8.3'));
    }
    if (d.forme !== 'coude-ou-crochet') barre.push(donnee('Enrobage de fond', 'c', 'v_c', d.c, 'mm', 'figure 8.3'));
  }

  const materiaux: LigneDonneeXlsx[] = [
    donnee('Résistance caractéristique du béton', 'f_ck', 'f_ck', d.fck, 'MPa'),
    donnee('Limite d’élasticité des armatures', 'f_yk', 'f_yk', d.fyk, 'MPa'),
    donnee('Coefficient partiel du béton', 'γ_C', 'gamma_C', p.gamma_C.valeur, '-', 'tableau 2.1N'),
    donnee('Coefficient partiel de l’acier', 'γ_S', 'gamma_S', p.gamma_S.valeur, '-', 'tableau 2.1N'),
    donnee('Coefficient de résistance en traction', 'α_ct', 'alpha_ct', p.alpha_ct.valeur, '-', '3.1.6(2)P'),
  ];

  const hypotheses: LigneDonneeXlsx[] = [
    texte('Sollicitation de la barre', traction ? 'traction' : 'compression'),
    texte('Forme de l’extrémité', FORMES[d.forme], 'figure 8.3'),
  ];
  if (rec === null) hypotheses.push(texte('Méthode de calcul', generale ? 'générale, expression (8.4)' : 'simplifiée, §8.4.4(2)'));
  hypotheses.push(texte('Conditions d’adhérence', r.conditionsAdherence === 'bonnes' ? 'bonnes' : 'mauvaises', 'figure 8.2'));
  hypotheses.push(donnee('Coefficient des conditions d’adhérence', 'η_1', 'eta_1', r.eta_1, '-', '8.4.2(2)'));
  hypotheses.push(texte('Contrainte à l’origine de l’ancrage', sigmaMode === 'f_yd' ? 'f_yd' : sigmaMode === 'saisie' ? 'saisie' : 'f_yd réduit', '8.4.3(2)'));
  if (d.contrainte.mode === 'saisie') hypotheses.push(donnee('Contrainte saisie à l’origine', 'σ_sd', 'sigma_sd_saisi', d.contrainte.sigma_sd, 'MPa', undefined, 1));
  if (d.contrainte.mode === 'reduite') {
    hypotheses.push(donnee('Section d’armatures requise', 'A_s,req', 'A_s_req', d.contrainte.A_s_req, 'mm²', undefined, 0));
    hypotheses.push(donnee('Section d’armatures mise en place', 'A_s,prov', 'A_s_prov', d.contrainte.A_s_prov, 'mm²', undefined, 0));
  }
  if (confine) {
    const c = d.confinement as NonNullable<DonneesAncrage['confinement']>;
    if (rec === null) hypotheses.push(texte('Type d’élément', c.typeElement === 'poutre' ? 'poutre' : 'dalle', 'tableau 8.2'));
    hypotheses.push(texte('Position des armatures transversales', POSITIONS[c.position], 'figure 8.4'));
    hypotheses.push(donnee('Coefficient de position', 'K', 'K', coefficientK(c.position), '-', 'figure 8.4'));
    hypotheses.push(donnee('Section des armatures transversales', 'ΣA_st', 'A_st', c.sommeAst, 'mm²', 'tableau 8.2', 0));
  }
  if (pression) hypotheses.push(donnee('Pression transversale', 'p', 'p', d.pressionTransversale, 'MPa', 'tableau 8.2'));
  if (soudees && rec === null) hypotheses.push(texte('Barres transversales soudées', 'oui', 'figure 8.1 e)'));

  const donnees: GroupeXlsx<LigneDonneeXlsx>[] = [
    { titre: 'Barre et enrobages', lignes: barre },
    { titre: 'Matériaux', lignes: materiaux },
    { titre: 'Hypothèses', lignes: hypotheses },
  ];
  if (rec !== null) {
    donnees.push({ titre: 'Recouvrement', lignes: [donnee('Proportion de barres recouvertes dans la section', 'ρ_1', 'rho_1', rec.d.rho1, '%', '8.7.3(1)', 0)] });
  }
  if (d.longueurDisponible !== null) {
    donnees.push({ titre: 'Longueur disponible', lignes: [donnee('Longueur disponible', 'l_disp', 'l_disp', d.longueurDisponible, 'mm', undefined, 0)] });
  }

  // --- Calcul ----------------------------------------------------------------
  const fckRetenu = r.fck_retenu;
  const fctm = fctmDepuisFck(fckRetenu);
  const adherence: LigneCalculXlsx[] = [];
  if (paquet) adherence.push(ligne('Diamètre équivalent du paquet', 'φ_n', 'phi_n', 'phi*SQRT(n_b)', r.phi_calcul, 'mm', '8.9.1(2)', 1));
  adherence.push(
    ligne('Résistance du béton retenue pour l’adhérence', 'f_ck', 'f_ckr', 'MIN(f_ck,60)', fckRetenu, 'MPa', '8.4.2(2)'),
    ligne('Résistance moyenne en traction', 'f_ctm', 'f_ctm', 'IF(f_ckr<=50,0.3*POWER(f_ckr,2/3),2.12*LN(1+(f_ckr+8)/10))', fctm, 'MPa', 'tableau 3.1'),
    ligne('Résistance caractéristique en traction', 'f_ctk,0.05', 'f_ctk', '0.7*f_ctm', fctk005DepuisFctm(fctm), 'MPa', 'tableau 3.1'),
    ligne('Résistance de calcul en traction', 'f_ctd', 'f_ctd', 'alpha_ct*f_ctk/gamma_C', r.fctd, 'MPa', '3.1.6(2)P'),
    ligne('Coefficient de diamètre', 'η_2', 'eta_2', `IF(${phi}<=32,1,(132-${phi})/100)`, r.eta_2, '-', '8.4.2(2)'),
    ligne('Contrainte ultime d’adhérence', 'f_bd', 'f_bd', '2.25*eta_1*eta_2*f_ctd', r.f_bd, 'MPa', '(8.2)'),
    ligne('Limite d’élasticité de calcul', 'f_yd', 'f_yd', 'f_yk/gamma_S', r.f_yd, 'MPa', '3.2.7'),
    ligne(
      'Contrainte à l’origine de l’ancrage',
      'σ_sd',
      'sigma_sd',
      sigmaMode === 'f_yd' ? 'f_yd' : sigmaMode === 'saisie' ? 'sigma_sd_saisi' : 'f_yd*A_s_req/A_s_prov',
      r.sigma_sd,
      'MPa',
      '8.4.3(2)'
    ),
    ligne('Longueur d’ancrage de référence', 'l_b,rqd', 'l_b_rqd', `(${phi}/4)*(sigma_sd/f_bd)`, r.l_b_rqd, 'mm', '(8.3)', 0)
  );

  const As = aireBarre(d.phi);
  const coefs: LigneCalculXlsx[] = [];
  if (besoinAs) coefs.push(ligne('Aire d’une barre', 'A_s', 'A_s', 'PI()*POWER(phi,2)/4', As, 'mm²', undefined, 0));
  if (besoinCd) {
    const formuleCd = d.forme === 'droite' ? 'MIN(a/2,c_1,v_c)' : d.forme === 'coude-ou-crochet' ? 'MIN(a/2,c_1)' : 'v_c';
    coefs.push(ligne('Enrobage équivalent', 'c_d', 'c_d', formuleCd, r.c_d, 'mm', 'figure 8.3', 0));
  }
  if (confine) {
    const c = d.confinement as NonNullable<DonneesAncrage['confinement']>;
    let formuleLambda: string;
    let valeurLambda: number;
    if (rec === null) {
      formuleLambda = c.typeElement === 'poutre' ? '(A_st-0.25*A_s)/A_s' : 'A_st/A_s';
      valeurLambda = r.lambda as number;
    } else {
      formuleLambda = '(A_st-A_s*sigma_sd/f_yd)/A_s';
      valeurLambda = (c.sommeAst - (As * r.sigma_sd) / r.f_yd) / As;
    }
    coefs.push(ligne('Effet du confinement', 'λ', 'lambda_t', formuleLambda, valeurLambda, '-', 'tableau 8.2'));
  }

  const cmp = 'tableau 8.2';
  if (generale || !droite) {
    if (!traction || droite) coefs.push(ligne('Coefficient de forme', 'α_1', 'alpha_1', '1', valeurDe(alphas.alpha_1), '-', cmp));
    else coefs.push(ligne('Coefficient de forme', 'α_1', 'alpha_1', 'IF(c_d>3*' + phi + ',0.7,1)', valeurDe(alphas.alpha_1), '-', cmp));
  }
  if (generale) {
    if (!traction) coefs.push(ligne('Coefficient d’enrobage', 'α_2', 'alpha_2', '1', valeurDe(alphas.alpha_2), '-', cmp));
    else {
      const ref = droite ? phi : `3*${phi}`;
      coefs.push(ligne('Coefficient d’enrobage', 'α_2', 'alpha_2', `MIN(1,MAX(0.7,1-0.15*(c_d-${ref})/${phi}))`, valeurDe(alphas.alpha_2), '-', cmp));
    }
    if (!traction) coefs.push(ligne('Coefficient de confinement', 'α_3', 'alpha_3', '1', valeurDe(alpha3), '-', cmp));
    else if (confine) coefs.push(ligne('Coefficient de confinement', 'α_3', 'alpha_3', 'MIN(1,MAX(0.7,1-K*lambda_t))', valeurDe(alpha3), '-', cmp));
  }
  if (soudees && rec === null && (generale || droite)) coefs.push(ligne('Coefficient des barres soudées', 'α_4', 'alpha_4', '0.7', valeurDe(alphas.alpha_4), '-', cmp));
  if (pression) coefs.push(ligne('Coefficient de pression transversale', 'α_5', 'alpha_5', 'MIN(1,MAX(0.7,1-0.04*p))', valeurDe(alphas.alpha_5), '-', cmp));
  if (rec !== null) coefs.push(ligne('Coefficient de proportion recouverte', 'α_6', 'alpha_6', 'MIN(1.5,MAX(1,SQRT(rho_1/25)))', rec.r.alpha_6, '-', '(8.10)'));

  // Produit alpha_2 alpha_3 alpha_5 et sa borne 0,7 (8.5) : seulement les coefficients applicables.
  let facteurs: string[] = [];
  if (generale) {
    facteurs = ['alpha_2'];
    if (applicable(alpha3)) facteurs.push('alpha_3');
    if (pression) facteurs.push('alpha_5');
    const brut = rec !== null ? rec.r.produit235 : r.produit235;
    coefs.push(
      ligne('Produit des coefficients α_2 α_3 α_5', 'α_2 α_3 α_5', 'prod_235', facteurs.join('*'), brut, '-', '(8.5)'),
      ligne('Produit retenu (borne 0,7)', '', 'prod_235r', 'MAX(0.7,prod_235)', Math.max(0.7, brut), '-', '(8.5)')
    );
  }

  const calcul: GroupeXlsx<LigneCalculXlsx>[] = [
    { titre: 'Adhérence et longueur de référence (§8.4)', lignes: adherence },
    { titre: rec === null ? 'Coefficients de l’ancrage (§8.4.4)' : 'Coefficients du recouvrement (§8.7.3)', lignes: coefs },
  ];

  let principale: VerificationXlsx | null = null;
  if (rec === null) {
    const longueurs: LigneCalculXlsx[] = [];
    if (generale) {
      const f = soudees ? 'alpha_1*alpha_4*prod_235r*l_b_rqd' : 'alpha_1*prod_235r*l_b_rqd';
      longueurs.push(ligne('Longueur d’ancrage avant minimum', 'l_b', 'l_b_calc', f, r.l_calcul, 'mm', '(8.4)', 0));
    } else {
      longueurs.push(ligne('Longueur d’ancrage équivalente', 'l_b,eq', 'l_b_eq', droite ? 'alpha_4*l_b_rqd' : 'alpha_1*l_b_rqd', r.l_calcul, 'mm', '8.4.4(2)', 0));
    }
    longueurs.push(
      ligne('Longueur d’ancrage minimale', 'l_b,min', 'l_b_min', `MAX(${traction ? '0.3' : '0.6'}*l_b_rqd,10*${phi},100)`, r.l_b_min, 'mm', traction ? '(8.6)' : '(8.7)', 0),
      ligne('Longueur d’ancrage de calcul', 'l_bd', 'l_bd', `MAX(${generale ? 'l_b_calc' : 'l_b_eq'},l_b_min)`, r.l_bd, 'mm', '8.4.4', 0)
    );
    calcul.push({ titre: 'Longueur d’ancrage (§8.4)', lignes: longueurs });
    if (d.longueurDisponible !== null) {
      principale = { nom: 'Longueur d’ancrage', sollicitation: 'l_bd', resistance: 'l_disp', unite: 'mm', valeurSollicitation: r.l_bd, valeurResistance: d.longueurDisponible, decimales: 0, clause: '8.4.4' };
    }
  } else {
    const rr = rec.r;
    const longueurs: LigneCalculXlsx[] = [
      ligne('Longueur de recouvrement avant minimum', 'l_0', 'l_0_calc', 'alpha_1*prod_235r*alpha_6*l_b_rqd', rr.l_calcul, 'mm', '(8.10)', 0),
      ligne('Longueur de recouvrement minimale', 'l_0,min', 'l_0_min', `MAX(0.3*alpha_6*l_b_rqd,15*${phi},200)`, rr.l_0_min, 'mm', '(8.11)', 0),
      ligne('Longueur de recouvrement de calcul', 'l_0', 'l_0', 'MAX(l_0_calc,l_0_min)', rr.l_0, 'mm', '8.7.3', 0),
    ];
    if (rr.armatureDeCouture.requise) {
      longueurs.push(ligne('Armatures transversales de couture', 'ΣA_st', 'A_st_couture', 'A_s', rr.armatureDeCouture.A_st, 'mm²', '8.7.4.1', 0));
    }
    calcul.push({ titre: 'Longueur de recouvrement (§8.7)', lignes: longueurs });
    if (d.longueurDisponible !== null) {
      principale = { nom: 'Longueur de recouvrement', sollicitation: 'l_0', resistance: 'l_disp', unite: 'mm', valeurSollicitation: rr.l_0, valeurResistance: d.longueurDisponible, decimales: 0, clause: '8.7.3' };
    }
  }

  return { cartouche, donnees, calcul, verifications: principale === null ? [] : [principale] };
}

/** Classeur d'un ancrage : donnees, calcul des longueurs et, si une longueur disponible est saisie, sa verification. */
export function classeurAncrage(d: DonneesAncrage, r: ResultatAncrage, p: ProfilEc2, cartouche: CartoucheXlsx): ClasseurCalcul {
  return construire(d, r, p, cartouche, null);
}

/** Classeur d'un recouvrement : l'ancrage de base, alpha_6, l_0 et sa verification. */
export function classeurRecouvrement(d: DonneesRecouvrement, r: ResultatRecouvrement, p: ProfilEc2, cartouche: CartoucheXlsx): ClasseurCalcul {
  return construire(d, r.ancrage, p, cartouche, { d, r });
}
