// Recherche opérationnelle. Aucun résultat n'est écrit en dur : tout est calculé.

/* ---------- A. Achats : coût minimal avec capacités et frais fixes de transport ---------- */
export interface Besoin { id: string; nom: string; qte: number; habituel: string }
export interface Offre { prix: number; capacite: number }
export interface FournisseurOffre { id: string; nom: string; transport: number; delai: number; actif: boolean; offres: Record<string, Offre | undefined> }
export interface ProblemeAchat { besoins: Besoin[]; fournisseurs: FournisseurOffre[]; budget: number; delaiMax: number; maxFournisseurs: number }
export interface Affectation { produitId: string; produit: string; fournisseurId: string; fournisseur: string; qte: number; prix: number }
export interface Plan { lignes: Affectation[]; achats: number; transport: number; total: number; retenus: string[]; manquant: number }

function repartir(besoins: Besoin[], choix: FournisseurOffre[], ordre: (b: Besoin, a: FournisseurOffre, z: FournisseurOffre) => number): Plan {
  const lignes: Affectation[] = [];
  let manquant = 0;
  for (const b of besoins) {
    let reste = b.qte;
    for (const f of choix.filter((f) => f.offres[b.id]).sort((a, z) => ordre(b, a, z))) {
      const o = f.offres[b.id]!, q = Math.min(reste, o.capacite);
      if (q > 0) { lignes.push({ produitId: b.id, produit: b.nom, fournisseurId: f.id, fournisseur: f.nom, qte: q, prix: o.prix }); reste -= q; }
      if (!reste) break;
    }
    manquant += reste;
  }
  const retenus = [...new Set(lignes.map((l) => l.fournisseurId))];
  const achats = lignes.reduce((s, l) => s + l.qte * l.prix, 0);
  const transport = retenus.reduce((s, id) => s + choix.find((f) => f.id === id)!.transport, 0);
  return { lignes, achats, transport, total: achats + transport, retenus, manquant };
}

export type ResultatAchat =
  | { faisable: true; optimal: Plan; reference: Plan; combinaisons: number; budgetRestant: number }
  | { faisable: false; raison: string; reference: Plan; combinaisons: number };

/**
 * Solution exacte : on énumère tous les ensembles de fournisseurs admissibles ; pour un ensemble donné,
 * le transport est fixé et chaque article se sert au moins cher d'abord (optimal car les capacités
 * sont propres à chaque couple fournisseur-article).
 */
export function optimiserAchats(p: ProblemeAchat): ResultatAchat {
  const besoins = p.besoins.filter((b) => b.qte > 0);
  const actifs = p.fournisseurs.filter((f) => f.actif);
  // Référence = pratique habituelle : fournisseur attitré, complété dans l'ordre de la liste.
  const reference = repartir(besoins, actifs, (b, a, z) => Number(z.id === b.habituel) - Number(a.id === b.habituel) || actifs.indexOf(a) - actifs.indexOf(z));
  const admis = actifs.filter((f) => f.delai <= p.delaiMax);
  let meilleur: Plan | null = null, combinaisons = 0;
  for (let m = 1; m < 1 << admis.length; m++) {
    const s = admis.filter((_, i) => m & (1 << i));
    if (s.length > p.maxFournisseurs) continue;
    combinaisons++;
    const plan = repartir(besoins, s, (b, a, z) => a.offres[b.id]!.prix - z.offres[b.id]!.prix);
    if (!plan.manquant && (!meilleur || plan.total < meilleur.total)) meilleur = plan;
  }
  if (!besoins.length) return { faisable: false, raison: 'Saisissez au moins une quantité à acheter.', reference, combinaisons };
  if (!meilleur) return { faisable: false, raison: 'Les capacités des fournisseurs admissibles ne couvrent pas les quantités. Allongez le délai, autorisez plus de fournisseurs ou réduisez les quantités.', reference, combinaisons };
  if (meilleur.total > p.budget) return { faisable: false, raison: `Le coût minimal possible est de ${Math.round(meilleur.total).toLocaleString('fr-FR')} FCFA, au-dessus du budget. Il manque ${Math.round(meilleur.total - p.budget).toLocaleString('fr-FR')} FCFA.`, reference, combinaisons };
  return { faisable: true, optimal: meilleur, reference, combinaisons, budgetRestant: p.budget - meilleur.total };
}

/* ---------- B. Packs : associations observées dans les paniers ---------- */
export interface ArticlePack { id: string; nom: string; prix: number; cout: number; stock: number }
export interface Pack {
  ids: [string, string]; nom: string; ensemble: number; confiance: number; lift: number;
  prixNormal: number; prixPack: number; marge: number; ventesAttendues: number; benefice: number; disponibles: number;
}
export function optimiserPacks(paniers: string[][], articles: ArticlePack[], p: { remise: number; margeMin: number; hausse: number; jours: number }): Pack[] {
  const seul = new Map<string, number>(), paires = new Map<string, number>();
  for (const panier of paniers) {
    const u = [...new Set(panier)].sort();
    u.forEach((a, i) => { seul.set(a, (seul.get(a) ?? 0) + 1); u.slice(i + 1).forEach((b) => paires.set(`${a}|${b}`, (paires.get(`${a}|${b}`) ?? 0) + 1)); });
  }
  const res: Pack[] = [];
  for (const [cle, ensemble] of paires) {
    const ids = cle.split('|') as [string, string];
    const [a, b] = ids.map((i) => articles.find((x) => x.id === i)!);
    const lift = (ensemble * paniers.length) / (seul.get(a.id)! * seul.get(b.id)!);
    if (!a || !b || ensemble < 5 || lift <= 1) continue;
    const prixNormal = a.prix + b.prix, prixPack = Math.round((prixNormal * (1 - p.remise)) / 100) * 100;
    const marge = prixPack - a.cout - b.cout;
    if (marge / prixPack < p.margeMin) continue;
    const disponibles = Math.min(a.stock, b.stock);
    const ventesAttendues = Math.min(disponibles, Math.round((ensemble * 30 / p.jours) * (1 + p.hausse)));
    res.push({ ids, nom: `${a.nom} + ${b.nom}`, ensemble, confiance: ensemble / Math.min(seul.get(a.id)!, seul.get(b.id)!), lift,
      prixNormal, prixPack, marge, ventesAttendues, benefice: ventesAttendues * marge, disponibles });
  }
  return res.sort((x, y) => y.benefice - x.benefice);
}

/* ---------- C. Prix : demande linéaire, élasticité fournie par l'utilisateur ---------- */
export const demandeA = (prix: number, prix0: number, d0: number, e: number) => Math.max(0, d0 * (1 - (e * (prix - prix0)) / prix0));
export interface PrixConseil { actuel: number; conseille: number; plancher: number; demande: number; margeUnitaire: number; benefice: number; beneficeActuel: number }
/** Balayage de tous les prix multiples de 100 FCFA entre le plancher et +30 % ; ventes bornées par le stock. */
export function optimiserPrix(a: { prix: number; cout: number; stock: number; demande30: number }, e: number, margeMin: number): PrixConseil {
  const plancher = Math.ceil(a.cout / (1 - margeMin) / 100) * 100;
  const gain = (x: number) => (x - a.cout) * Math.min(a.stock, demandeA(x, a.prix, a.demande30, e));
  let conseille = plancher, meilleur = gain(plancher);
  const haut = Math.max(plancher, Math.round((a.prix * 1.3) / 100) * 100);
  for (let x = plancher; x <= haut; x += 100) if (gain(x) > meilleur) { meilleur = gain(x); conseille = x; }
  if (a.demande30 === 0) { conseille = Math.max(plancher, a.prix); meilleur = 0; }
  return { actuel: a.prix, conseille, plancher, demande: Math.min(a.stock, demandeA(conseille, a.prix, a.demande30, e)),
    margeUnitaire: conseille - a.cout, benefice: meilleur, beneficeActuel: gain(a.prix) };
}

/* ---------- D. Prévision : niveau + tendance amortie × saisonnalité du jour de semaine ---------- */
export function prevoir(serie: number[], premierJourSemaine: number, horizon: number): number[] {
  const h = serie.slice(-112), n = h.length;
  if (!n) return Array(horizon).fill(0);
  const decal = serie.length - n;
  const js = (i: number) => (premierJourSemaine + decal + i) % 7;
  const moy = h.reduce((a, b) => a + b, 0) / n;
  if (!moy) return Array(horizon).fill(0);
  const facteurs = Array.from({ length: 7 }, (_, d) => { const v = h.filter((_, i) => js(i) === d); return v.length ? v.reduce((a, b) => a + b, 0) / v.length / moy : 1; });
  const des = h.map((v, i) => v / (facteurs[js(i)] || 1));
  const xm = (n - 1) / 2, ym = des.reduce((a, b) => a + b, 0) / n;
  const pente = des.reduce((s, y, i) => s + (i - xm) * (y - ym), 0) / (des.reduce((s, _, i) => s + (i - xm) ** 2, 0) || 1);
  const recents = des.slice(-42), niveau = recents.reduce((a, b) => a + b, 0) / recents.length;
  let cumul = 0;
  return Array.from({ length: horizon }, (_, k) => { cumul += pente * 0.97 ** k; return Math.max(0, (niveau + cumul) * facteurs[js(n + k)]); });
}
/** Erreur sur le total en rejouant les 30 derniers jours sans les connaître. */
export function erreurRetro(serie: number[], premierJourSemaine: number) {
  const reel = serie.slice(-30).reduce((a, b) => a + b, 0);
  const prevu = prevoir(serie.slice(0, -30), premierJourSemaine, 30).reduce((a, b) => a + b, 0);
  return reel ? Math.abs(prevu - reel) / reel : 0;
}
