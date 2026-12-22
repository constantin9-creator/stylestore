// Tous les indicateurs sont calculés ici à partir des écritures.
import { Commande, Donnees, Produit } from './data';
import { debutJour, jourMs } from './format';

export interface Filtre { jours: number; boutique: string }
export const bornes = (jours: number, maintenant = Date.now()) => {
  const fin = maintenant, debut = debutJour(maintenant) - (jours - 1) * jourMs;
  return { debut, fin, debutPrec: debut - jours * jourMs, finPrec: fin - jours * jourMs };
};
export const valides = (d: Donnees, boutique: string) => d.commandes.filter((c) => c.statut !== 'annulée' && (!boutique || c.boutique === boutique));
export const entre = <T extends { date: number }>(l: T[], a: number, b: number) => l.filter((x) => x.date >= a && x.date <= b);
export const ca = (l: Commande[]) => l.reduce((s, c) => s + c.total, 0);
export const coutVentes = (l: Commande[]) => l.reduce((s, c) => s + c.lignes.reduce((a, x) => a + x.cout * x.qte, 0), 0);
export const marge = (l: Commande[]) => ca(l) - coutVentes(l);

/** Valeur du stock (au coût) à une date passée : stock actuel + ventes depuis − réceptions depuis. */
export function valeurStock(d: Donnees, a: number, maintenant = Date.now()) {
  const actuel = d.produits.reduce((s, p) => s + p.stock * p.cout, 0);
  if (a >= maintenant) return actuel;
  const vendu = coutVentes(d.commandes.filter((c) => c.date > a && c.statut !== 'annulée'));
  const delais: Record<string, number> = { f1: 6, f2: 10, f3: 8, f4: 4, f5: 14 };
  const recu = d.achats.filter((x) => x.statut === 'reçu' && x.date + delais[x.fournisseur] * jourMs > a).reduce((s, x) => s + x.cout, 0);
  return actuel + vendu - recu;
}

export interface Indicateur { cle: string; nom: string; valeur: number; avant: number; serie: number[]; argent: boolean; aide: string }

export function indicateurs(d: Donnees, f: Filtre, maintenant = Date.now()): Indicateur[] {
  const b = bornes(f.jours, maintenant);
  const toutes = valides(d, f.boutique);
  const dep = d.depenses.filter((x) => !f.boutique || x.boutique === f.boutique);
  const mesure = (a: number, z: number) => {
    const c = entre(toutes, a, z);
    const m = marge(c);
    return { ca: ca(c), marge: m, net: m - entre(dep, a, z).reduce((s, x) => s + x.montant, 0), nb: c.length, panier: c.length ? ca(c) / c.length : 0 };
  };
  const cour = mesure(b.debut, b.fin), prec = mesure(b.debutPrec, b.finPrec);
  const pas = Math.max(1, Math.round(f.jours / 14));
  const tranches = Array.from({ length: Math.floor(f.jours / pas) }, (_, i) => {
    const a = b.debut + i * pas * jourMs;
    return { ...mesure(a, a + pas * jourMs - 1), stock: valeurStock(d, Math.min(maintenant, a + pas * jourMs - 1), maintenant) };
  });
  const s = (k: keyof (typeof tranches)[number]) => tranches.map((t) => t[k]);
  return [
    { cle: 'ca', nom: "Chiffre d'affaires", valeur: cour.ca, avant: prec.ca, serie: s('ca'), argent: true, aide: 'Total encaissable des ventes non annulées, remises déduites.' },
    { cle: 'marge', nom: 'Marge brute', valeur: cour.marge, avant: prec.marge, serie: s('marge'), argent: true, aide: "Chiffre d'affaires moins le coût d'achat des articles vendus." },
    { cle: 'net', nom: 'Bénéfice net estimé', valeur: cour.net, avant: prec.net, serie: s('net'), argent: true, aide: 'Marge brute moins les dépenses enregistrées sur la période, avant impôts. Loyers et salaires comptent à leur date de paiement.' },
    { cle: 'nb', nom: 'Commandes', valeur: cour.nb, avant: prec.nb, serie: s('nb'), argent: false, aide: 'Nombre de ventes en boutique et en ligne.' },
    { cle: 'panier', nom: 'Panier moyen', valeur: cour.panier, avant: prec.panier, serie: s('panier'), argent: true, aide: "Chiffre d'affaires divisé par le nombre de commandes." },
    { cle: 'stock', nom: 'Valeur du stock', valeur: valeurStock(d, maintenant, maintenant), avant: valeurStock(d, b.debut, maintenant), serie: s('stock'), argent: true,
      aide: "Stock actuel au coût d'achat, comparé au début de la période. Calculé pour toutes les boutiques (stock commun)." },
  ];
}
export const variation = (v: number, a: number) => (a === 0 ? null : (v - a) / Math.abs(a));

export interface Perf extends Produit { vendu: number; venduAvant: number; revenu: number; margeTotale: number }
export function performances(d: Donnees, f: Filtre, maintenant = Date.now()): Perf[] {
  const b = bornes(f.jours, maintenant), toutes = valides(d, f.boutique);
  const cumul = (l: Commande[]) => {
    const m = new Map<string, { q: number; r: number; m: number }>();
    l.forEach((c) => { const part = c.total / (c.total + c.remise);
      c.lignes.forEach((x) => { const v = m.get(x.produitId) ?? { q: 0, r: 0, m: 0 };
        v.q += x.qte; v.r += x.prix * x.qte * part; v.m += (x.prix * part - x.cout) * x.qte; m.set(x.produitId, v); }); });
    return m;
  };
  const cour = cumul(entre(toutes, b.debut, b.fin)), prec = cumul(entre(toutes, b.debutPrec, b.finPrec));
  return d.produits.map((p) => ({ ...p, vendu: cour.get(p.id)?.q ?? 0, venduAvant: prec.get(p.id)?.q ?? 0, revenu: cour.get(p.id)?.r ?? 0, margeTotale: cour.get(p.id)?.m ?? 0 }));
}

/** Ventes moyennes par jour sur les N derniers jours. */
export function rythme(d: Donnees, produitId: string, n = 30, maintenant = Date.now()) {
  let q = 0;
  for (const c of d.commandes) if (c.statut !== 'annulée' && c.date >= maintenant - n * jourMs) for (const l of c.lignes) if (l.produitId === produitId) q += l.qte;
  return q / n;
}
