import { createContext, ReactNode, useCallback, useContext, useRef, useState } from 'react';
import { Achat, Boutique, Commande, Donnees, generer, Ligne, Statut } from './data';
import { jourMs } from './format';

export interface Pack { id: string; nom: string; ids: string[]; prix: number; prixNormal: number }
interface Magasin {
  d: Donnees; packs: Pack[]; version: number;
  maj: (f: (d: Donnees) => void) => void;
  vendre: (v: { lignes: Ligne[]; remise: number; paiement: string; boutique: Boutique; canal: Commande['canal']; reception: Commande['reception']; client: string; frais?: number }) => Commande;
  statut: (id: string, s: Statut) => void;
  commander: (produitId: string, qte: number, fournisseur: string, cout: number) => void;
  ajouterPack: (p: Omit<Pack, 'id'>) => void;
  notifier: (m: string) => void; message: string | null;
}
const Ctx = createContext<Magasin>(null!);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }: { children: ReactNode }) {
  const ref = useRef<Donnees>();
  if (!ref.current) ref.current = generer();
  const [version, setV] = useState(0);
  const [packs, setPacks] = useState<Pack[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const minut = useRef<number>();
  const notifier = useCallback((m: string) => { clearTimeout(minut.current); setMessage(m); minut.current = window.setTimeout(() => setMessage(null), 3200); }, []);
  const maj = useCallback((f: (d: Donnees) => void) => {
    const d = ref.current!; f(d);
    // nouvelles références pour que les calculs mémorisés se relancent
    ref.current = { produits: [...d.produits], commandes: [...d.commandes], depenses: [...d.depenses], achats: [...d.achats], retours: [...d.retours] };
    setV((v) => v + 1);
  }, []);
  const vendre: Magasin['vendre'] = (v) => {
    const brut = v.lignes.reduce((s, l) => s + l.prix * l.qte, 0);
    const c: Commande = { id: `C-${String(ref.current!.commandes.length + 1).padStart(5, '0')}`, date: Date.now(), boutique: v.boutique, canal: v.canal,
      reception: v.reception, paiement: v.paiement, lignes: v.lignes, remise: v.remise, total: brut - v.remise + (v.frais ?? 0),
      statut: v.canal === 'en ligne' ? 'en attente' : 'terminée', client: v.client };
    maj((d) => { v.lignes.forEach((l) => { const p = d.produits.find((x) => x.id === l.produitId)!; p.stock = Math.max(0, p.stock - l.qte); }); d.commandes.push(c); });
    return c;
  };
  const statut = (id: string, s: Statut) => maj((d) => { const i = d.commandes.findIndex((c) => c.id === id); d.commandes[i] = { ...d.commandes[i], statut: s }; });
  const commander: Magasin['commander'] = (produitId, qte, fournisseur, cout) => maj((d) => {
    const a: Achat = { id: `A-${String(d.achats.length + 1).padStart(4, '0')}`, date: Date.now(), fournisseur, produitId, qte, cout, statut: 'commandé', payee: false, echeance: Date.now() + 30 * jourMs };
    d.achats.push(a);
  });
  const ajouterPack: Magasin['ajouterPack'] = (p) => setPacks((l) => (l.some((x) => x.nom === p.nom) ? l : [...l, { ...p, id: `K${l.length + 1}` }]));
  return <Ctx.Provider value={{ d: ref.current, packs, version, maj, vendre, statut, commander, ajouterPack, notifier, message }}>{children}</Ctx.Provider>;
}
