/**
 * Classeur Excel du calcul courant (fiche 11.3). Module PUR : la description
 * vient du noyau (`classeurAncrage`, `classeurRecouvrement`), la mise en page
 * d'aedificium-ui ; ici, seulement le cartouche et la traduction des libelles
 * du noyau.
 */

import { classeurDeCalcul, libelleAnnexe, nomDeFichierXlsx, type CartoucheXlsx, type ClasseurCalcul } from 'aedificium-ui';
import { classeurAncrage, classeurRecouvrement, type ProfilEc2, type ResultatAncrage, type ResultatRecouvrement } from '../../src/index';
import { donneesAncrage, donneesRecouvrement, type ModeleSaisie } from './form';
import { nomDeLElement } from './note';
import { phrase } from './textes';
import { VERSION_OUTIL } from './version';

export const TYPE_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

type Resultat = { type: 'ancrage'; r: ResultatAncrage } | { type: 'recouvrement'; r: ResultatRecouvrement };

/** Classeur traduit dans la langue courante (les libelles du noyau sont en francais). */
export function classeurDuCalcul(
  m: ModeleSaisie,
  resultat: Resultat,
  profil: ProfilEc2,
  infos: { titre: string; projet: string; element: string; date: string }
): ClasseurCalcul {
  const cartouche: CartoucheXlsx = {
    titre: infos.titre,
    projet: infos.projet,
    element: infos.element.trim() === '' ? nomDeLElement(m) : infos.element,
    outil: 'dispositions-constructives',
    version: VERSION_OUTIL,
    norme: 'EN 1992-1-1:2004',
    annexe: libelleAnnexe(m.annexe),
    date: infos.date,
  };
  const c =
    resultat.type === 'ancrage'
      ? classeurAncrage(donneesAncrage(m), resultat.r, profil, cartouche)
      : classeurRecouvrement(donneesRecouvrement(m), resultat.r, profil, cartouche);
  const p_ = (t: string | undefined): string | undefined => (t === undefined ? t : phrase(t));
  return {
    ...c,
    donnees: c.donnees.map((g) => ({
      titre: phrase(g.titre),
      lignes: g.lignes.map((l) => ({ ...l, grandeur: phrase(l.grandeur), source: p_(l.source), valeur: typeof l.valeur === 'string' ? phrase(l.valeur) : l.valeur })),
    })),
    calcul: c.calcul.map((g) => ({ titre: phrase(g.titre), lignes: g.lignes.map((l) => ({ ...l, grandeur: phrase(l.grandeur), clause: p_(l.clause) })) })),
    verifications: c.verifications.map((v) => ({ ...v, nom: phrase(v.nom), clause: p_(v.clause) })),
  };
}

/** Octets et nom du fichier. */
export function fichierExcel(c: ClasseurCalcul, base: string): { nom: string; octets: Uint8Array } {
  return {
    nom: nomDeFichierXlsx('dispositions-constructives', c.cartouche.element, base, c.cartouche.date),
    octets: classeurDeCalcul(c),
  };
}
