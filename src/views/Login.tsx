import { FormEvent, useState } from 'react';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { DEMO, ROLES, useAuth } from '../lib/auth';

export default function Login() {
  const { connexion, inscription } = useAuth();
  const [mode, setMode] = useState<'connexion' | 'inscription'>('connexion');
  const [f, setF] = useState({ nom: '', email: '', mdp: '' });
  const [voir, setVoir] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const insc = mode === 'inscription';
  const envoyer = (e: FormEvent) => { e.preventDefault(); setErreur(insc ? inscription(f.nom, f.email, f.mdp) : connexion(f.email, f.mdp)); };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <aside className="relative flex flex-col justify-between bg-noir p-8 text-white sm:p-12" style={{ backgroundImage: 'linear-gradient(rgba(198,166,107,.09) 1px, transparent 1px), linear-gradient(90deg, rgba(198,166,107,.09) 1px, transparent 1px)', backgroundSize: '32px 32px' }}>
        <p className="font-titre text-3xl">StyleStore <span className="text-champagne">360</span></p>
        <div className="my-10 max-w-md lg:my-0">
          <h1 className="font-titre text-4xl leading-[1.05] sm:text-5xl">Vêtements, chaussures et accessoires, au même endroit.</h1>
          <p className="mt-4 text-white/70">Connectez-vous pour gérer la boutique, encaisser en magasin ou commander en ligne.</p>
        </div>
        <p className="hidden text-xs text-white/50 lg:block">Maquette de démonstration</p>
      </aside>
      <main className="flex items-center justify-center bg-fond p-6 sm:p-12">
        <div className="w-full max-w-sm">
          <h2 className="font-titre text-3xl">{insc ? 'Créer un compte client' : 'Connexion'}</h2>
          <form onSubmit={envoyer} className="mt-6 space-y-4" noValidate>
            {insc && <div><label htmlFor="nom" className="mb-1 block text-xs font-bold text-gris">Nom complet</label><input id="nom" className="champ" autoComplete="name" value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} /></div>}
            <div><label htmlFor="email" className="mb-1 block text-xs font-bold text-gris">Adresse e-mail</label><input id="email" type="email" className="champ" autoComplete="username" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
            <div><label htmlFor="mdp" className="mb-1 block text-xs font-bold text-gris">Mot de passe</label>
              <div className="relative"><input id="mdp" type={voir ? 'text' : 'password'} className="champ !pr-11" autoComplete={insc ? 'new-password' : 'current-password'} value={f.mdp} onChange={(e) => setF({ ...f, mdp: e.target.value })} />
                <button type="button" aria-label={voir ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} onClick={() => setVoir(!voir)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gris">{voir ? <EyeOff size={16} /> : <Eye size={16} />}</button></div>
              {insc && <p className="mt-1 text-xs text-gris">8 caractères au minimum.</p>}</div>
            {erreur && <p role="alert" className="rounded-lg border border-negatif/40 bg-negatif/10 p-3 text-sm text-negatif">{erreur}</p>}
            <button className="btn-primaire !h-11 w-full"><LogIn size={16} />{insc ? 'Créer mon compte' : 'Se connecter'}</button>
          </form>
          <p className="mt-4 text-center text-sm text-gris">{insc ? 'Déjà un compte ?' : 'Pas encore de compte ?'}{' '}
            <button className="font-bold text-texte underline" onClick={() => { setMode(insc ? 'connexion' : 'inscription'); setErreur(null); }}>{insc ? 'Se connecter' : 'Créer un compte client'}</button></p>
          {!insc && (
            <section className="mt-8 rounded-xl border border-dashed border-champagne p-4" aria-label="Comptes de démonstration">
              <p className="text-xs font-bold text-or">Comptes de démonstration</p>
              <p className="mt-1 text-xs text-gris">Touchez un rôle pour remplir le formulaire. Les comptes d'équipe sont créés par l'administrateur.</p>
              <div className="mt-3 grid grid-cols-3 gap-2">{DEMO.map((c) => <button key={c.role} type="button" onClick={() => { setF({ nom: '', email: c.email, mdp: c.mdp }); setErreur(null); }} className="btn-contour btn-petit">{ROLES[c.role]}</button>)}</div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
