/**
 * Textes des infobulles d'aide des champs (aedificium-ui, `brancherAides`). PUR.
 *
 * Cle : le `data-champ` (ou `data-role`) d'un champ de la page. Texte [francais, anglais],
 * lu au rendu dans la langue courante. Une clause n'est citee que si elle figure deja dans la page.
 */

import { langueCourante } from 'aedificium-ui';

const AIDES: Record<string, [string, string]> = {
  // --- Objet ---
  mode: ['Ancrage : longueur nécessaire pour amener la barre à sa pleine résistance (§8.4). Recouvrement : longueur de chevauchement entre deux barres (§8.7).', 'Anchorage: length needed to develop the full strength of the bar (§8.4). Lap: overlap length between two bars (§8.7).'],
  sollicitation: ['Traction : la barre est tendue. Compression : la barre est comprimée.', 'Tension: the bar is pulled. Compression: the bar is pushed.'],
  disponible: ['Longueur réellement disponible pour la barre, en mm. Facultative : vide, la longueur est seulement calculée, pas comparée.', 'Length actually available for the bar, in mm. Optional: if empty, the required length is computed but not compared.'],
  // --- Barre et matériaux ---
  phi: ['Diamètre nominal de la barre, en mm (de 8 à 32 mm pour le béton armé courant).', 'Nominal bar diameter, in mm (8 to 32 mm for common reinforced concrete).'],
  paquet: ['Barres groupées en paquet, accolées, traitées selon le §8.9. Décoché : barre seule.', 'Bars grouped in a bundle, treated as in §8.9. Unchecked: single bar.'],
  nb: ['Nombre de barres du paquet. 1 pour une barre seule.', 'Number of bars in the bundle. 1 for a single bar.'],
  verticales: ['Barre verticale comprimée, par exemple dans un poteau ou un voile : la longueur est calculée pour ce cas.', 'Vertical bar in compression, for example in a column or a wall: the length is computed for that case.'],
  fck: ['Résistance caractéristique du béton sur cylindre à 28 jours, en MPa (C25/30 : 25 MPa).', 'Characteristic cylinder strength of the concrete at 28 days, in MPa (C25/30: 25 MPa).'],
  fyk: ['Limite d’élasticité caractéristique de l’acier, en MPa (B500 : 500 MPa).', 'Characteristic yield strength of the steel, in MPa (B500: 500 MPa).'],
  sig_mode: ['Contrainte de l’acier à l’origine de l’ancrage. fyd : cas conservatif. Saisie : valeur donnée. fyd As,req / As,prov : réduite selon le rapport des sections.', 'Steel stress at the start of the anchorage. fyd: conservative case. Input: value entered. fyd As,req / As,prov: reduced by the ratio of the areas.'],
  sigma: ['Contrainte de calcul de la barre, en MPa, utilisée avec le mode « saisie ».', 'Design stress of the bar, in MPa, used with the input mode.'],
  as_req: ['Section d’acier requise par le calcul, en mm².', 'Steel area required by the calculation, in mm².'],
  as_prov: ['Section d’acier réellement mise en place, en mm² (201 mm² pour une barre de 16 mm).', 'Steel area actually provided, in mm² (201 mm² for a 16 mm bar).'],
  // --- Adherence ---
  adh_mode: ['Déclarées : les conditions d’adhérence sont saisies. Déduites : elles découlent de la position de la barre pendant le coulage.', 'Declared: the bond conditions are entered. Derived: they follow from the position of the bar during casting.'],
  conditions: ['Conditions d’adhérence de la barre (figure 8.2). Mauvaises : η₁ = 0,7, le cas le plus défavorable. Bonnes : η₁ = 1.', 'Bond conditions of the bar (figure 8.2). Poor: η₁ = 0.7, the least favourable case. Good: η₁ = 1.'],
  inclinaison: ['Angle de la barre par rapport à l’horizontale, en degrés, utilisé pour l’adhérence déduite du coulage.', 'Angle of the bar to the horizontal, in degrees, used for the bond derived from casting.'],
  h_element: ['Hauteur totale de l’élément coulé d’un seul tenant, en mm.', 'Total height of the element cast in a single lift, in mm.'],
  z_fond: ['Distance verticale entre la barre et le fond du coffrage, en mm.', 'Vertical distance between the bar and the bottom of the formwork, in mm.'],
  // --- Annexe nationale et coefficients ---
  annexe: ['Jeu des coefficients nationaux appliqué : en général les valeurs recommandées de l’Eurocode, ou l’annexe nationale du pays de l’ouvrage.', 'Set of national coefficients applied: usually the Eurocode recommended values, or the national annex of the country of the structure.'],
  coef_gamma_C: ['Coefficient partiel de sécurité du béton, tableau 2.1N (1,5 en général).', 'Partial safety factor for concrete, table 2.1N (1.5 usually).'],
  coef_gamma_S: ['Coefficient partiel de sécurité de l’acier, tableau 2.1N (1,15 en général).', 'Partial safety factor for steel, table 2.1N (1.15 usually).'],
  coef_alpha_cc: ['Effet de longue durée sur la résistance du béton en compression, §3.1.6(1)P. Fixé par l’annexe nationale.', 'Long-term effect on the compressive strength of concrete, §3.1.6(1)P. Set by the national annex.'],
  coef_alpha_ct: ['Effet de longue durée sur la résistance du béton en traction, §3.1.6(2)P. Fixé par l’annexe nationale.', 'Long-term effect on the tensile strength of concrete, §3.1.6(2)P. Set by the national annex.'],
  coef_mandrin_petits: ['Rapport entre le diamètre minimal du mandrin et celui de la barre, pour les petits diamètres (tableau 8.1N).', 'Ratio of the minimum mandrel diameter to the bar diameter, for small diameters (table 8.1N).'],
  coef_mandrin_grands: ['Même rapport pour les grands diamètres, au-delà du seuil (tableau 8.1N).', 'Same ratio for large diameters, above the threshold (table 8.1N).'],
  coef_mandrin_seuil: ['Diamètre de barre, en mm, à partir duquel le rapport pour les grands diamètres s’applique (tableau 8.1N).', 'Bar diameter, in mm, above which the ratio for large diameters applies (table 8.1N).'],
  // --- Extremite et enrobage ---
  forme: ['Forme de l’extrémité : droite, coude ou crochet, boucle. Un crochet ou une boucle raccourcit la longueur à prévoir.', 'End shape: straight, bend or hook, loop. A hook or a loop shortens the length to provide.'],
  a: ['Distance libre entre barres, en mm (figure 8.3).', 'Clear distance between bars, in mm (figure 8.3).'],
  c1: ['Enrobage latéral de la barre, en mm (figure 8.3).', 'Side concrete cover of the bar, in mm (figure 8.3).'],
  c: ['Enrobage de fond de la barre, en mm (figure 8.3).', 'Bottom concrete cover of the bar, in mm (figure 8.3).'],
  methode: ['Générale : calcul complet de la longueur d’ancrage (§8.4.4(1)). Simplifiée : longueur équivalente (§8.4.4(2)).', 'General: full calculation of the anchorage length (§8.4.4(1)). Simplified: equivalent length (§8.4.4(2)).'],
  // --- Confinement ---
  confinement: ['Armatures transversales non soudées le long de l’ancrage : elles réduisent la longueur à prévoir selon leur position (figure 8.4).', 'Transverse bars, not welded, along the anchorage: they reduce the length to provide, depending on their position (figure 8.4).'],
  type_element: ['Poutre : A<sub>st,min</sub> égal à 0,25 A<sub>s</sub>. Dalle : A<sub>st,min</sub> nul.', 'Beam: A<sub>st,min</sub> equal to 0.25 A<sub>s</sub>. Slab: A<sub>st,min</sub> zero.'],
  somme_ast: ['Somme des sections des armatures transversales le long de la longueur d’ancrage, en mm² (A<sub>st</sub>).', 'Sum of the areas of the transverse bars along the anchorage length, in mm² (A<sub>st</sub>).'],
  position: ['Position de la barre par rapport aux armatures transversales (figure 8.4). K = 0,1 dans l’angle, 0,05 le long d’un brin, 0 pour les transversales extérieures.', 'Position of the bar relative to the transverse bars (figure 8.4). K = 0.1 in the corner, 0.05 along a leg, 0 for outer transverse bars.'],
  soudees: ['Barres transversales soudées à la barre ancrée (cas de la figure 8.1 e).', 'Transverse bars welded to the anchored bar (case of figure 8.1 e).'],
  p: ['Pression transversale, en MPa, agissant perpendiculairement au plan de fendage le long de l’ancrage.', 'Transverse pressure, in MPa, acting perpendicular to the splitting plane along the anchorage.'],
  // --- Recouvrement ---
  rho1: ['Part des barres recouvertes dans une même section, en %. 100 % si toutes le sont au même endroit.', 'Share of the bars lapped in the same section, in %. 100% if all are lapped at the same place.'],
  a_rec: ['Distance libre entre recouvrements voisins, en mm.', 'Clear distance between neighbouring laps, in mm.'],
  // --- Mandrin et cadres ---
  phi_m: ['Diamètre du mandrin de cintrage, en mm. Facultatif : vide, la valeur minimale est déduite du tableau 8.1N.', 'Bend mandrel diameter, in mm. Optional: if empty, the minimum value is taken from table 8.1N.'],
  phi_cadre: ['Diamètre du cadre qui entoure la barre, en mm.', 'Diameter of the stirrup around the bar, in mm.'],
  type_cadre: ['Forme du crochet d’ancrage du cadre : crochet d’au moins 135 degrés, ou coude entre 90 et 135 degrés.', 'Anchorage shape of the stirrup: hook of at least 135 degrees, or bend between 90 and 135 degrees.'],
  retour: ['Longueur du retour droit du cadre, en mm. Facultative : vide si le cadre n’en a pas.', 'Length of the straight return of the stirrup, in mm. Optional: leave empty if the stirrup has none.'],
};

/** Texte de l'aide d'une cle, dans la langue courante ; `undefined` si la cle n'a pas d'aide. */
export function aide(cle: string): string | undefined {
  const a = AIDES[cle];
  return a ? a[langueCourante() === 'en' ? 1 : 0] : undefined;
}

/** Toutes les cles qui ont une aide. */
export const CLES_AIDE: readonly string[] = Object.keys(AIDES);
