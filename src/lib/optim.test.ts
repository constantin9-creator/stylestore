import { describe, expect, it } from 'vitest';
import { optimiserAchats, optimiserPrix, optimiserPacks, prevoir, ProblemeAchat, demandeA } from './optim';
import { generer } from './data';
import { indicateurs, valeurStock, valides, ca, entre, bornes } from './metrics';

let g = 7; const r = (n: number) => { g = (g * 16807) % 2147483647; return g % n; };

/** Vérification indépendante : essaie toutes les quantités possibles, article par article. */
function exhaustif(p: ProblemeAchat) {
  let best = Infinity;
  const fs = p.fournisseurs.filter((f) => f.actif && f.delai <= p.delaiMax);
  const rec = (i: number, cout: number, util: Set<number>) => {
    if (i === p.besoins.length) {
      if (util.size <= p.maxFournisseurs) best = Math.min(best, cout + [...util].reduce((s, j) => s + fs[j].transport, 0));
      return;
    }
    const b = p.besoins[i];
    const split = (j: number, reste: number, c: number, u: Set<number>) => {
      if (j === fs.length) { if (!reste) rec(i + 1, c, u); return; }
      const o = fs[j].offres[b.id];
      for (let q = 0; q <= Math.min(reste, o?.capacite ?? 0); q++) split(j + 1, reste - q, c + q * (o?.prix ?? 0), q ? new Set([...u, j]) : u);
    };
    split(0, b.qte, cout, util);
  };
  rec(0, 0, new Set());
  return best;
}

describe('achats', () => {
  it('retrouve l’optimum de la force brute sur 300 problèmes aléatoires', () => {
    for (let t = 0; t < 300; t++) {
      const besoins = [0, 1, 2].map((i) => ({ id: `p${i}`, nom: `p${i}`, qte: 1 + r(5), habituel: 'f0' }));
      const fournisseurs = [0, 1, 2].map((j) => ({ id: `f${j}`, nom: `f${j}`, transport: r(60), delai: 1 + r(10), actif: true,
        offres: Object.fromEntries(besoins.map((b) => [b.id, { prix: 5 + r(40), capacite: r(7) }])) }));
      const p = { besoins, fournisseurs, budget: 1e9, delaiMax: 8, maxFournisseurs: 1 + r(3) };
      const res = optimiserAchats(p), attendu = exhaustif(p);
      if (attendu === Infinity) expect(res.faisable).toBe(false);
      else expect(res.faisable && res.optimal.total).toBe(attendu);
    }
  });
  it('refuse un budget insuffisant', () => {
    const res = optimiserAchats({ besoins: [{ id: 'a', nom: 'a', qte: 2, habituel: 'f' }], budget: 10, delaiMax: 9, maxFournisseurs: 1,
      fournisseurs: [{ id: 'f', nom: 'f', transport: 1, delai: 1, actif: true, offres: { a: { prix: 50, capacite: 9 } } }] });
    expect(res.faisable).toBe(false);
  });
});
describe('prix, packs, prévision', () => {
  it('aucun prix de la grille ne fait mieux que le prix conseillé, et le plancher est respecté', () => {
    const a = { prix: 20000, cout: 9000, stock: 500, demande30: 80 };
    const c = optimiserPrix(a, 1.8, 0.2);
    expect(c.conseille).toBeGreaterThanOrEqual(c.plancher);
    for (let x = c.plancher; x <= 26000; x += 100) expect(c.benefice).toBeGreaterThanOrEqual((x - 9000) * demandeA(x, 20000, 80, 1.8) - 1e-6);
  });
  it('ne propose que des packs à marge suffisante', () => {
    const d = generer(new Date('2026-12-05T14:00:00Z').getTime());
    const packs = optimiserPacks(d.commandes.map((c) => c.lignes.map((l) => l.produitId)), d.produits, { remise: 0.1, margeMin: 0.25, hausse: 0.2, jours: 760 });
    expect(packs.length).toBeGreaterThan(3);
    packs.forEach((p) => { expect(p.marge / p.prixPack).toBeGreaterThanOrEqual(0.25); expect(p.lift).toBeGreaterThan(1); });
  });
  it('prévoit une série constante', () => expect(prevoir(Array(60).fill(4), 0, 5).map((v) => Math.round(v))).toEqual([4, 4, 4, 4, 4]));
});
describe('indicateurs', () => {
  const maintenant = new Date('2026-12-05T14:12:00Z').getTime();
  const d = generer(maintenant);
  it('stock jamais négatif et cohérent avec les écritures', () => {
    d.produits.forEach((p) => expect(p.stock).toBeGreaterThanOrEqual(0));
    expect(valeurStock(d, maintenant - 30 * 86400000, maintenant)).toBeGreaterThan(0);
  });
  it('le CA affiché est la somme des commandes de la période', () => {
    const b = bornes(30, maintenant);
    expect(indicateurs(d, { jours: 30, boutique: '' }, maintenant)[0].valeur).toBe(ca(entre(valides(d, ''), b.debut, b.fin)));
  });
  it('affiche un résumé', () => {
    console.log(d.commandes.length, 'commandes', indicateurs(d, { jours: 30, boutique: '' }, maintenant).map((k) => `${k.nom}: ${Math.round(k.valeur)} (avant ${Math.round(k.avant)})`));
    console.log(d.produits.map((p) => `${p.nom}=${p.stock}`).join(', '));
  });
});
