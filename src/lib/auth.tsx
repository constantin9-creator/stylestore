// Comptes et connexion de la maquette. Tout reste dans le navigateur : ce n'est PAS une
// sécurité réelle. La vraie authentification viendra avec Supabase (droits appliqués en base).
import { createContext, ReactNode, useCallback, useContext, useState } from 'react';
import { Boutique } from './data';

export type Role = 'admin' | 'vendeur' | 'client';
export const ROLES: Record<Role, string> = { admin: 'Administrateur', vendeur: 'Vendeur', client: 'Client' };
export interface Compte { id: string; nom: string; email: string; role: Role; actif: boolean; boutique?: Boutique; remiseMax?: number; hash: string }

// Empreinte non cryptographique : suffit pour ne pas stocker les mots de passe en clair dans la démo.
const empreinte = (s: string) => {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(16);
};
const norm = (e: string) => e.trim().toLowerCase();
const h = (email: string, mdp: string) => empreinte(`${norm(email)}|${mdp}`);

export const DEMO = [
  { role: 'admin' as Role, nom: 'Afi Mensah', email: 'admin@stylestore.tg', mdp: 'Admin2026!' },
  { role: 'vendeur' as Role, nom: 'Essi Lawson', email: 'essi@stylestore.tg', mdp: 'Vendeur2026!', boutique: 'Lomé Centre' as Boutique, remiseMax: 10 },
  { role: 'client' as Role, nom: 'Ama Dossou', email: 'ama@example.com', mdp: 'Client2026!' },
];
const graine = (): Compte[] => DEMO.map((c, i) => ({ id: `u${i + 1}`, nom: c.nom, email: c.email, role: c.role, actif: true, boutique: c.boutique, remiseMax: c.remiseMax, hash: h(c.email, c.mdp) }));

const CLE = 'stylestore-comptes', SESSION = 'stylestore-session';
const lire = (): Compte[] => { try { const l = JSON.parse(localStorage.getItem(CLE) ?? 'null'); if (Array.isArray(l) && l.length) return l; } catch { /* données absentes */ } return graine(); };
const ecrire = (l: Compte[]) => { try { localStorage.setItem(CLE, JSON.stringify(l)); } catch { /* mémoire seule */ } };

interface Auth {
  user: Compte | null; comptes: Compte[];
  connexion: (email: string, mdp: string) => string | null;
  inscription: (nom: string, email: string, mdp: string) => string | null;
  deconnexion: () => void;
  creer: (c: { nom: string; email: string; mdp: string; role: 'admin' | 'vendeur'; boutique: Boutique; remiseMax: number }) => string | null;
  modifier: (id: string, f: Partial<Compte>) => string | null;
}
const Ctx = createContext<Auth>(null!);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [comptes, setComptes] = useState<Compte[]>(lire);
  const [id, setId] = useState<string | null>(() => { try { return localStorage.getItem(SESSION); } catch { return null; } });
  const [essais, setEssais] = useState<{ n: number; jusqua: number }>({ n: 0, jusqua: 0 });
  const user = comptes.find((c) => c.id === id && c.actif) ?? null;
  const ouvrir = (c: Compte) => { setId(c.id); try { localStorage.setItem(SESSION, c.id); } catch { /* ignoré */ } };
  const maj = (l: Compte[]) => { setComptes(l); ecrire(l); };

  const connexion: Auth['connexion'] = (email, mdp) => {
    if (Date.now() < essais.jusqua) return `Trop d'essais. Réessayez dans ${Math.ceil((essais.jusqua - Date.now()) / 1000)} secondes.`;
    const c = comptes.find((x) => norm(x.email) === norm(email));
    if (!c || c.hash !== h(email, mdp)) {
      const n = essais.n + 1;
      setEssais({ n: n % 5, jusqua: n >= 5 ? Date.now() + 30000 : 0 });
      return 'E-mail ou mot de passe incorrect.';
    }
    if (!c.actif) return 'Ce compte est désactivé. Contactez l’administrateur.';
    setEssais({ n: 0, jusqua: 0 }); ouvrir(c); return null;
  };
  const verifier = (email: string, mdp: string) =>
    !/^\S+@\S+\.\S+$/.test(email.trim()) ? 'Saisissez une adresse e-mail valide.' : mdp.length < 8 ? 'Le mot de passe doit contenir au moins 8 caractères.'
      : comptes.some((c) => norm(c.email) === norm(email)) ? 'Cette adresse e-mail est déjà utilisée.' : null;
  const inscription: Auth['inscription'] = (nom, email, mdp) => {
    const e = verifier(email, mdp) ?? (nom.trim() ? null : 'Saisissez votre nom.');
    if (e) return e;
    const c: Compte = { id: `u${Date.now()}`, nom: nom.trim(), email: norm(email), role: 'client', actif: true, hash: h(email, mdp) };
    maj([...comptes, c]); ouvrir(c); return null;
  };
  const deconnexion = useCallback(() => { setId(null); try { localStorage.removeItem(SESSION); } catch { /* ignoré */ } }, []);
  const creer: Auth['creer'] = (n) => {
    if (user?.role !== 'admin') return 'Action réservée à l’administrateur.';
    const e = verifier(n.email, n.mdp) ?? (n.nom.trim() ? null : 'Saisissez le nom.');
    if (e) return e;
    maj([...comptes, { id: `u${Date.now()}`, nom: n.nom.trim(), email: norm(n.email), role: n.role, actif: true, boutique: n.boutique, remiseMax: n.role === 'vendeur' ? n.remiseMax : undefined, hash: h(n.email, n.mdp) }]);
    return null;
  };
  const modifier: Auth['modifier'] = (cible, f) => {
    if (user?.role !== 'admin') return 'Action réservée à l’administrateur.';
    if (cible === user.id && (f.actif === false || (f.role && f.role !== 'admin'))) return 'Vous ne pouvez pas désactiver votre propre compte.';
    maj(comptes.map((c) => (c.id === cible ? { ...c, ...f } : c))); return null;
  };
  return <Ctx.Provider value={{ user, comptes, connexion, inscription, deconnexion, creer, modifier }}>{children}</Ctx.Provider>;
}
