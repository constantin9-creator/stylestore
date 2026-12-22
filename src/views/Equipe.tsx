import { FormEvent, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { ROLES, useAuth } from '../lib/auth';
import { BOUTIQUES, Boutique } from '../lib/data';
import { useStore } from '../lib/store';
import { Badge, Carte, Modale, Segments, Tableau } from '../ui';

export default function Equipe() {
  const { user, comptes, creer, modifier } = useAuth();
  const { notifier } = useStore();
  const [filtre, setFiltre] = useState<'equipe' | 'client'>('equipe');
  const [nouveau, setNouveau] = useState<null | { nom: string; email: string; mdp: string; role: 'admin' | 'vendeur'; boutique: Boutique; remiseMax: number }>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const liste = comptes.filter((c) => (filtre === 'client') === (c.role === 'client'));
  const agir = (e: string | null, ok: string) => (e ? notifier(e) : notifier(ok));
  const soumettre = (e: FormEvent) => { e.preventDefault(); const r = creer(nouveau!); setErreur(r); if (!r) { setNouveau(null); notifier('Compte créé'); } };
  const maj = (k: string, v: string | number) => setNouveau({ ...nouveau!, [k]: v } as never);

  return (
    <Carte titre="Comptes et accès" sous="Seul l'administrateur crée les comptes d'équipe. Les clients s'inscrivent eux-mêmes."
      action={<div className="flex flex-wrap gap-2"><Segments nom="Type de compte" valeur={filtre} changer={setFiltre} options={[['equipe', 'Équipe'], ['client', 'Clients']]} />
        <button className="btn-or btn-petit" onClick={() => { setErreur(null); setNouveau({ nom: '', email: '', mdp: '', role: 'vendeur', boutique: BOUTIQUES[0], remiseMax: 10 }); }}><UserPlus size={14} />Nouveau compte</button></div>}>
      <Tableau lignes={liste} id={(c) => c.id} colonnes={[
        { cle: 'n', titre: 'Nom', valeur: (c) => c.nom, rendu: (c) => <span><b>{c.nom}</b>{c.id === user?.id && <span className="ml-2 text-xs text-gris">(vous)</span>}<span className="block text-xs text-gris">{c.email}</span></span> },
        { cle: 'r', titre: 'Rôle', valeur: (c) => c.role, rendu: (c) => <Badge ton={c.role === 'admin' ? 'or' : c.role === 'vendeur' ? 'bleu' : 'neutre'}>{ROLES[c.role]}</Badge> },
        { cle: 'b', titre: 'Boutique', rendu: (c) => c.role === 'vendeur' ? (
          <select aria-label={`Boutique de ${c.nom}`} className="champ !h-8 !w-auto text-xs" value={c.boutique} onChange={(e) => agir(modifier(c.id, { boutique: e.target.value as Boutique }), 'Boutique mise à jour')}>{BOUTIQUES.map((b) => <option key={b}>{b}</option>)}</select>) : <span className="text-gris">—</span> },
        { cle: 'm', titre: 'Remise max', rendu: (c) => c.role === 'vendeur' ? (
          <label className="flex items-center gap-1 text-xs"><input type="number" min={0} max={50} aria-label={`Remise maximale de ${c.nom}`} className="champ nombre !h-8 !w-16 !px-2" value={c.remiseMax ?? 0} onChange={(e) => agir(modifier(c.id, { remiseMax: Math.min(50, Math.max(0, Number(e.target.value))) }), 'Remise mise à jour')} />%</label>) : <span className="text-gris">—</span> },
        { cle: 'a', titre: 'Accès', rendu: (c) => (
          <button disabled={c.id === user?.id} aria-pressed={c.actif} onClick={() => agir(modifier(c.id, { actif: !c.actif }), c.actif ? 'Compte désactivé' : 'Compte réactivé')} className="disabled:opacity-40"><Badge ton={c.actif ? 'positif' : 'negatif'}>{c.actif ? 'Actif' : 'Désactivé'}</Badge></button>) },
      ]} />
      <p className="mt-3 text-[11px] text-gris">Maquette : les comptes sont gardés dans ce navigateur. Un compte désactivé ne peut plus se connecter.</p>
      {nouveau && (
        <Modale titre="Nouveau compte" fermer={() => setNouveau(null)}>
          <form onSubmit={soumettre} className="space-y-3" noValidate>
            <div><label htmlFor="r" className="mb-1 block text-xs font-bold text-gris">Rôle</label><select id="r" className="champ" value={nouveau.role} onChange={(e) => maj('role', e.target.value)}><option value="vendeur">Vendeur</option><option value="admin">Administrateur</option></select></div>
            <div><label htmlFor="n" className="mb-1 block text-xs font-bold text-gris">Nom complet</label><input id="n" className="champ" value={nouveau.nom} onChange={(e) => maj('nom', e.target.value)} /></div>
            <div><label htmlFor="e" className="mb-1 block text-xs font-bold text-gris">Adresse e-mail</label><input id="e" type="email" className="champ" autoComplete="off" value={nouveau.email} onChange={(e) => maj('email', e.target.value)} /></div>
            <div><label htmlFor="p" className="mb-1 block text-xs font-bold text-gris">Mot de passe temporaire (8 caractères minimum)</label><input id="p" type="password" className="champ" autoComplete="new-password" value={nouveau.mdp} onChange={(e) => maj('mdp', e.target.value)} /></div>
            {nouveau.role === 'vendeur' && <div className="grid grid-cols-2 gap-3"><div><label htmlFor="b" className="mb-1 block text-xs font-bold text-gris">Boutique</label><select id="b" className="champ" value={nouveau.boutique} onChange={(e) => maj('boutique', e.target.value)}>{BOUTIQUES.map((b) => <option key={b}>{b}</option>)}</select></div>
              <div><label htmlFor="rm" className="mb-1 block text-xs font-bold text-gris">Remise max (%)</label><input id="rm" type="number" min={0} max={50} className="champ" value={nouveau.remiseMax} onChange={(e) => maj('remiseMax', Math.min(50, Math.max(0, Number(e.target.value))))} /></div></div>}
            {erreur && <p role="alert" className="rounded-lg border border-negatif/40 bg-negatif/10 p-3 text-sm text-negatif">{erreur}</p>}
            <button className="btn-primaire w-full">Créer le compte</button>
          </form>
        </Modale>
      )}
    </Carte>
  );
}
