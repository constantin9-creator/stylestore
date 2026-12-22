// Données de démonstration : une simulation jour par jour (ventes, stock, réapprovisionnements,
// dépenses). Tous les indicateurs sont ensuite calculés à partir de ces écritures.
import { debutJour, jourMs } from './format';

export type TypeArticle = 'Vêtements' | 'Chaussures' | 'Accessoires';
export const TYPES: TypeArticle[] = ['Vêtements', 'Chaussures', 'Accessoires'];
export const BOUTIQUES = ['Lomé Centre', 'Lomé Agoè'] as const;
export type Boutique = (typeof BOUTIQUES)[number];
export type Forme = 'chemise' | 'tshirt' | 'robe' | 'pantalon' | 'veste' | 'basket' | 'escarpin' | 'mocassin' | 'sandale' | 'sac' | 'ceinture' | 'casquette';

export interface Produit {
  id: string; ref: string; nom: string; type: TypeArticle; categorie: string; public: 'Homme' | 'Femme' | 'Mixte'; forme: Forme;
  prix: number; promo: number | null; cout: number; stock: number; reserve: number; seuil: number;
  tailles: string[]; couleurs: string[]; fournisseur: string; nouveau: boolean; description: string; photo?: string;
}
export interface Ligne { produitId: string; taille: string; couleur: string; qte: number; prix: number; cout: number }
export type Statut = 'terminée' | 'en attente' | 'prête' | 'annulée';
export interface Commande {
  id: string; date: number; boutique: Boutique; canal: 'physique' | 'en ligne'; reception: 'sur place' | 'retrait' | 'livraison';
  paiement: string; lignes: Ligne[]; remise: number; total: number; statut: Statut; client: string;
}
export interface Depense { id: string; date: number; categorie: string; libelle: string; montant: number; boutique: Boutique; verifiee?: boolean }
export interface Achat { id: string; date: number; fournisseur: string; produitId: string; qte: number; cout: number; statut: 'reçu' | 'commandé'; payee: boolean; echeance: number }
export interface Retour { id: string; date: number; commandeId: string; motif: string; boutique: Boutique }
export interface Fournisseur { id: string; nom: string; delai: number; transport: number }
export interface Donnees { produits: Produit[]; commandes: Commande[]; depenses: Depense[]; achats: Achat[]; retours: Retour[] }

export const FOURNISSEURS: Fournisseur[] = [
  { id: 'f1', nom: 'Atelier Kara', delai: 6, transport: 35000 },
  { id: 'f2', nom: 'Sahel Textile', delai: 10, transport: 55000 },
  { id: 'f3', nom: 'Cuirs du Golfe', delai: 8, transport: 40000 },
  { id: 'f4', nom: 'Accra Wholesale', delai: 4, transport: 70000 },
  { id: 'f5', nom: 'Lagos Footwear Co.', delai: 14, transport: 90000 },
];
export const COULEURS: Record<string, string> = {
  Noir: '#222222', Ivoire: '#E9E2D2', Indigo: '#2F3A6B', Camel: '#B07F4F', Olive: '#6B6E45', Bordeaux: '#6E2B35', Blanc: '#F4F2EE', Sable: '#CBB79A',
};

// [nom, type, catégorie, public, forme, prix, coût, popularité, tailles, couleurs, fournisseur]
type Fiche = [string, TypeArticle, string, Produit['public'], Forme, number, number, number, string, string, string];
const T = 'S M L XL', PH = '40 41 42 43 44', PF = '36 37 38 39 40';
const FICHES: Fiche[] = [
  ['Chemise lin Aného', 'Vêtements', 'Chemises', 'Homme', 'chemise', 18500, 8200, 8, T, 'Ivoire Indigo Olive', 'f1'],
  ['T-shirt coton lourd', 'Vêtements', 'T-shirts', 'Mixte', 'tshirt', 7500, 2900, 14, 'S M L XL XXL', 'Blanc Noir Sable', 'f2'],
  ['Robe longue Akossiwa', 'Vêtements', 'Robes', 'Femme', 'robe', 29500, 13800, 6, 'S M L', 'Indigo Bordeaux', 'f1'],
  ['Pantalon à pinces', 'Vêtements', 'Pantalons', 'Homme', 'pantalon', 21000, 10500, 6, '30 32 34 36', 'Noir Camel', 'f2'],
  ['Veste tailleur Baguida', 'Vêtements', 'Vestes', 'Femme', 'veste', 46000, 24000, 2, 'S M L', 'Noir Ivoire', 'f1'],
  ['Chemise wax signature', 'Vêtements', 'Chemises', 'Homme', 'chemise', 16000, 7000, 9, T, 'Indigo Bordeaux', 'f2'],
  ['Robe chemise Kpalimé', 'Vêtements', 'Robes', 'Femme', 'robe', 24000, 11200, 5, 'S M L XL', 'Sable Olive', 'f2'],
  ['Jean droit brut', 'Vêtements', 'Pantalons', 'Mixte', 'pantalon', 19500, 9800, 7, '28 30 32 34', 'Indigo Noir', 'f2'],
  ['Baskets cuir Assahoun', 'Chaussures', 'Baskets', 'Mixte', 'basket', 34000, 18500, 9, '38 39 40 41 42 43', 'Blanc Noir', 'f5'],
  ['Escarpins Ablogamé', 'Chaussures', 'Escarpins', 'Femme', 'escarpin', 27500, 14000, 4, PF, 'Noir Camel Bordeaux', 'f3'],
  ['Mocassins daim', 'Chaussures', 'Mocassins', 'Homme', 'mocassin', 31000, 16500, 4, PH, 'Camel Noir', 'f3'],
  ['Sandales tressées', 'Chaussures', 'Sandales', 'Femme', 'sandale', 14500, 6200, 7, PF, 'Camel Sable', 'f3'],
  ['Sandales cuir homme', 'Chaussures', 'Sandales', 'Homme', 'sandale', 16500, 7600, 5, PH, 'Noir Camel', 'f3'],
  ['Derbies cérémonie', 'Chaussures', 'Mocassins', 'Homme', 'mocassin', 39000, 22000, 1, PH, 'Noir', 'f5'],
  ['Sac cabas Tokoin', 'Accessoires', 'Sacs', 'Femme', 'sac', 22000, 9500, 5, 'Unique', 'Camel Noir Sable', 'f3'],
  ['Pochette soirée', 'Accessoires', 'Sacs', 'Femme', 'sac', 13500, 5600, 3, 'Unique', 'Noir Bordeaux', 'f4'],
  ['Ceinture cuir', 'Accessoires', 'Ceintures', 'Mixte', 'ceinture', 8500, 3200, 6, '85 95 105', 'Noir Camel', 'f3'],
  ['Casquette brodée', 'Accessoires', 'Casquettes', 'Mixte', 'casquette', 6000, 2100, 5, 'Unique', 'Noir Olive Sable', 'f4'],
];
const AFFINITES: [string, string, number][] = [
  ['p11', 'p17', .38], ['p4', 'p17', .3], ['p3', 'p15', .28], ['p9', 'p2', .26], ['p10', 'p16', .34], ['p1', 'p13', .16], ['p8', 'p2', .22],
];
export const CLIENTS = ['Ama D.', 'Koffi A.', 'Essi L.', 'Yao K.', 'Akouvi M.', 'Komla S.', 'Afia T.', 'Edem G.', 'Mawuli B.', 'Sena P.'];

function alea(graine: number) {
  return () => { graine |= 0; graine = (graine + 0x6d2b79f5) | 0; let t = Math.imul(graine ^ (graine >>> 15), 1 | graine);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function generer(maintenant = Date.now(), jours = 760): Donnees {
  const r = alea(360);
  const parmi = <T,>(l: T[]) => l[Math.floor(r() * l.length)];
  const produits: Produit[] = FICHES.map((f, i) => ({
    id: `p${i + 1}`, ref: `SS-${f[1][0]}${String(i + 1).padStart(3, '0')}`, nom: f[0], type: f[1], categorie: f[2], public: f[3], forme: f[4],
    prix: f[5], promo: [5, 11].includes(i) ? Math.round((f[5] * 0.85) / 500) * 500 : null, cout: f[6], stock: 0, reserve: 0, seuil: Math.max(6, f[7] * 2),
    tailles: f[8].split(' '), couleurs: f[9].split(' '), fournisseur: f[10], nouveau: [2, 4, 6, 15].includes(i),
    description: `${f[0]} : coupe soignée et finitions durables, pensée pour le climat de la côte.`,
  }));
  const pop = FICHES.map((f) => f[7]);
  const totalPop = pop.reduce((a, b) => a + b, 0);
  const tirer = () => { let x = r() * totalPop; for (let i = 0; i < pop.length; i++) if ((x -= pop[i]) <= 0) return produits[i]; return produits[0]; };
  const commandes: Commande[] = [], depenses: Depense[] = [], achats: Achat[] = [], retours: Retour[] = [];
  const stock = produits.map((_, i) => 25 + pop[i] * 6);
  const attendus: { jour: number; i: number; q: number }[] = [];
  const aujourdhui = debutJour(maintenant);
  let nc = 0, na = 0, nd = 0;
  const depense = (date: number, categorie: string, libelle: string, montant: number, boutique: Boutique) =>
    depenses.push({ id: `D${++nd}`, date, categorie, libelle, montant: Math.round(montant / 500) * 500, boutique });

  for (let k = jours; k >= 0; k--) {
    const t = aujourdhui - k * jourMs, d = new Date(t), idx = jours - k;
    attendus.filter((a) => a.jour === idx).forEach((a) => (stock[a.i] += a.q));
    const saison = [0.9, 0.85, 0.95, 1.05, 1, 0.9, 0.9, 1.1, 1.05, 1, 1.1, 1.45][d.getMonth()];
    const semaine = [0.55, 0.85, 0.9, 0.95, 1.05, 1.3, 1.55][d.getDay()];
    const n = Math.round(9.5 * saison * semaine * (0.82 + (0.35 * idx) / jours) * (0.75 + r() * 0.5));
    for (let c = 0; c < n; c++) {
      const date = t + (9 * 3600 + Math.floor(r() * 10.5 * 3600)) * 1000;
      if (date > maintenant) continue;
      const enLigne = r() < 0.2 + (0.12 * idx) / jours;
      const reception = enLigne ? (r() < 0.68 ? 'livraison' : 'retrait') : 'sur place';
      const choisis = [tirer()];
      AFFINITES.forEach(([a, b, p]) => { if (choisis[0].id === a && r() < p) choisis.push(produits.find((x) => x.id === b)!); });
      if (r() < 0.12) choisis.push(tirer());
      const lignes: Ligne[] = [];
      choisis.forEach((p) => {
        const i = produits.indexOf(p);
        const q = Math.min(r() < 0.12 ? 2 : 1, stock[i]);
        if (q < 1 || lignes.some((l) => l.produitId === p.id)) return;
        stock[i] -= q;
        const taille = p.tailles[Math.min(p.tailles.length - 1, Math.floor(((r() + r()) / 2) * p.tailles.length))];
        lignes.push({ produitId: p.id, taille, couleur: parmi(p.couleurs), qte: q, prix: p.promo ?? p.prix, cout: p.cout });
      });
      if (!lignes.length) continue;
      const brut = lignes.reduce((s, l) => s + l.prix * l.qte, 0);
      const remise = !enLigne && r() < 0.07 ? Math.round(brut * 0.05) : 0;
      const recent = maintenant - date < 2 * jourMs;
      commandes.push({
        id: `C-${String(++nc).padStart(5, '0')}`, date, boutique: r() < 0.62 ? 'Lomé Centre' : 'Lomé Agoè',
        canal: enLigne ? 'en ligne' : 'physique', reception, lignes, remise, total: brut - remise,
        paiement: enLigne && r() < 0.5 ? 'À la réception' : parmi(['Espèces', 'Mobile Money', 'Mobile Money', 'Carte']),
        statut: enLigne && recent ? (r() < 0.6 ? 'en attente' : 'prête') : 'terminée', client: parmi(CLIENTS),
      });
      if (r() < 0.012) retours.push({ id: `R${retours.length + 1}`, date: Math.min(maintenant, date + 2 * jourMs), commandeId: commandes[commandes.length - 1].id, motif: parmi(['Taille inadaptée', 'Article défectueux', 'Ne convient pas']), boutique: commandes[commandes.length - 1].boutique });
    }
    // Réapprovisionnement chaque lundi. Deux articles (veste, mocassins) ne sont plus recommandés
    // en fin de période et un autre (derbies) est volontairement surstocké.
    if (d.getDay() === 1) produits.forEach((p, i) => {
      const bloque = k < 40 && (i === 0 || i === 10);
      const enRoute = attendus.some((a) => a.i === i && a.jour > idx);
      if (bloque || enRoute || stock[i] > p.seuil * 2) return;
      const q = i === 13 ? 70 : Math.ceil((pop[i] * 7) / 5) * 5;
      const f = FOURNISSEURS.find((x) => x.id === p.fournisseur)!;
      const arrive = idx + f.delai;
      attendus.push({ jour: arrive, i, q });
      const recu = arrive <= jours;
      achats.push({ id: `A-${String(++na).padStart(4, '0')}`, date: t, fournisseur: p.fournisseur, produitId: p.id, qte: q, cout: p.cout * q,
        statut: recu ? 'reçu' : 'commandé', payee: k > 45, echeance: t + 30 * jourMs });
    });
    ([['Lomé Centre', 1], ['Lomé Agoè', 0.65]] as const).forEach(([b, f]) => {
      if (d.getDate() === 1) { depense(t, 'Loyer', `Loyer ${b}`, 350000 * f, b); }
      if (d.getDate() === 28) depense(t, 'Salaires', `Salaires ${b}`, 720000 * f, b);
      if (d.getDate() === 10) depense(t, 'Énergie', 'Électricité et eau', (95000 + r() * 20000) * f, b);
      if (d.getDay() === 5) depense(t, 'Transport', 'Courses et livraisons', (18000 + r() * 9000) * f, b);
      if (d.getDate() === 15) depense(t, 'Marketing', 'Campagne réseaux sociaux', (60000 + r() * 30000) * f, b);
    });
  }
  depense(aujourdhui - 9 * jourMs, 'Transport', 'Fret express exceptionnel', 245000, 'Lomé Centre');
  produits.forEach((p, i) => (p.stock = stock[i]));
  return { produits, commandes, depenses, achats, retours };
}
