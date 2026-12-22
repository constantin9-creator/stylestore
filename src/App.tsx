import { useEffect, useState } from 'react';
import { LogOut, Bell, ChevronDown, Menu, Moon, Sun, LayoutDashboard, TrendingUp, ShoppingBag, Package, Boxes, Truck as Camion, Factory, Users, Megaphone, Wallet, MapPin, FileBarChart, FlaskConical, Settings, Palette, Hammer } from 'lucide-react';
import { useStore } from './lib/store';
import { BOUTIQUES, Boutique as Bq } from './lib/data';
import { rythme } from './lib/metrics';
import { dateHeure, fcfa, nf } from './lib/format';
import { Badge, Carte, ChampRecherche, Modale, Selecteur, Vide } from './ui';
import Visuel from './ui/Visuel';
import Admin from './views/Admin';
import Vendeur from './views/Vendeur';
import Boutique from './views/Boutique';
import Optimizer, { Module } from './views/Optimizer';
import Systeme from './views/Systeme';
import Login from './views/Login';
import Equipe from './views/Equipe';
import { Compte, ROLES, useAuth } from './lib/auth';

type Espace = 'admin' | 'vendeur' | 'boutique' | 'optimizer' | 'systeme';
const A_VENIR: Record<string, string> = {
  Ventes: 'Journal des ventes, filtres par vendeur et par paiement, annulations.', Commandes: 'Suivi complet des commandes, de la réception à la remise.', Stocks: 'Dashboard stocks (section 8) : variantes, quantités réservées, rotation.',
  Achats: 'Bons de commande, réceptions, écarts.', Fournisseurs: 'Fiches, délais réels, factures.', Clients: 'Historique, fidélité, créances.', Marketing: 'Promotions, campagnes, codes.',
  Finances: 'Dashboard financier (section 7) : trésorerie, résultat, charges, créances.', Livraisons: 'Tournées, statuts, preuves de remise.', Rapports: 'Rapports périodiques exportables.',
};
const NAV: [string, React.ElementType][] = [["Vue d'ensemble", LayoutDashboard], ['Ventes', TrendingUp], ['Commandes', ShoppingBag], ['Produits', Package], ['Stocks', Boxes], ['Achats', Camion], ['Fournisseurs', Factory], ['Clients', Users], ['Marketing', Megaphone], ['Finances', Wallet], ['Livraisons', MapPin], ['Rapports', FileBarChart], ['FASHION OPTIMIZER', FlaskConical], ['Paramètres', Settings]];
const ESPACES: [Espace, string][] = [['admin', 'Administrateur'], ['vendeur', 'Vendeur'], ['boutique', 'Boutique en ligne'], ['optimizer', 'Optimizer'], ['systeme', 'Design system']];

export default function App() {
  const { user } = useAuth();
  return user ? <Shell key={user.id} user={user} /> : <Login />;
}

function Shell({ user }: { user: Compte }) {
  const { d, message } = useStore();
  const { deconnexion } = useAuth();
  const admin = user.role === 'admin';
  const [espace, setEspace] = useState<Espace>(admin ? 'admin' : user.role === 'vendeur' ? 'vendeur' : 'boutique');
  const [rubrique, setRubrique] = useState("Vue d'ensemble");
  const [module, setModule] = useState<Module>('achats');
  const [jours, setJours] = useState(30);
  const [boutique, setBoutique] = useState('');
  const [sombre, setSombre] = useState(() => { try { return localStorage.getItem('theme') === 'sombre'; } catch { return false; } });
  const [menu, setMenu] = useState(false), [notifs, setNotifs] = useState(false), [profil, setProfil] = useState(false);
  const [q, setQ] = useState(''), [produit, setProduit] = useState<string | null>(null), [charge, setCharge] = useState(true);
  useEffect(() => { document.documentElement.classList.toggle('sombre', sombre); try { localStorage.setItem('theme', sombre ? 'sombre' : 'clair'); } catch { /* ignoré */ } }, [sombre]);
  useEffect(() => { setCharge(true); const t = setTimeout(() => setCharge(false), 250); return () => clearTimeout(t); }, [espace, jours, boutique]);

  const choisirEspace = (e: Espace) => {
    if (!admin) return; setEspace(e); setRubrique(e === 'optimizer' ? 'FASHION OPTIMIZER' : "Vue d'ensemble"); setMenu(false); setProfil(false); window.scrollTo({ top: 0 }); };
  const optimiser = (m: string) => { setModule(m as Module); setEspace('optimizer'); setRubrique('FASHION OPTIMIZER'); window.scrollTo({ top: 0 }); };
  const naviguer = (n: string) => {
    setMenu(false); setRubrique(n);
    if (n === 'FASHION OPTIMIZER') { setEspace('optimizer'); window.scrollTo({ top: 0 }); return; }
    setEspace('admin');
    if (n === 'Produits') setTimeout(() => document.getElementById('produits')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300); else window.scrollTo({ top: 0 });
  };
  const gestion = admin && espace === 'admin' || espace === 'optimizer' || espace === 'systeme';
  const faibles = d.produits.filter((p) => p.stock <= p.seuil), attente = d.commandes.filter((c) => c.statut === 'en attente');
  const resultats = q.length > 1 ? { p: d.produits.filter((p) => `${p.nom} ${p.ref}`.toLowerCase().includes(q.toLowerCase())).slice(0, 5), c: d.commandes.filter((c) => `${c.id} ${c.client}`.toLowerCase().includes(q.toLowerCase())).slice(-4).reverse() } : null;
  const fiche = d.produits.find((p) => p.id === produit);

  const lateral = (
    <nav aria-label="Navigation principale" className="flex h-full w-60 flex-col overflow-y-auto bg-noir px-3 py-4 text-white">
      <p className="px-3 font-titre text-2xl">StyleStore <span className="text-champagne">360</span></p>
      <ul className="mt-5 space-y-0.5">{NAV.map(([n, I]) => { const actif = rubrique === n && espace !== 'systeme'; return (
        <li key={n}><button onClick={() => naviguer(n)} aria-current={actif ? 'page' : undefined} className={`flex w-full items-center gap-3 rounded-lg border-l-2 px-3 py-2 text-left text-[13px] ${actif ? 'border-champagne bg-noir2 font-bold text-champagne' : 'border-transparent text-white/70 hover:bg-noir2 hover:text-white'} ${n === 'FASHION OPTIMIZER' ? 'mt-3 !border-champagne tracking-wide' : ''}`}><I size={16} strokeWidth={1.7} />{n}{A_VENIR[n] && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-white/25" title="Après validation" />}</button></li>); })}</ul>
      <button onClick={() => choisirEspace('systeme')} className="mt-auto flex items-center gap-3 px-3 py-2 pt-5 text-[13px] text-white/60 hover:text-white"><Palette size={16} />Design system</button>
    </nav>
  );

  return (
    <div className="min-h-screen">
      {admin && <div className="flex flex-wrap items-center gap-x-1 gap-y-1 border-b border-champagne/40 bg-noir2 px-3 py-1.5 text-xs text-white">
        <span className="mr-2 text-champagne">Administrateur : aperçu des autres espaces, données de démonstration</span>
        {ESPACES.map(([e, n]) => <button key={e} aria-pressed={espace === e} onClick={() => choisirEspace(e)} className={`rounded px-2.5 py-1 font-semibold ${espace === e ? 'bg-champagne text-noir' : 'text-white/70 hover:text-white'}`}>{n}</button>)}
      </div>}
      <div className="flex">
        {gestion && <div className="sticky top-0 hidden h-screen shrink-0 lg:block">{lateral}</div>}
        {menu && <div className="fixed inset-0 z-40 flex bg-noir/60 lg:hidden" onClick={() => setMenu(false)}><div onClick={(e) => e.stopPropagation()}>{lateral}</div></div>}
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex flex-wrap items-center gap-2 border-b border-ligne bg-fond/95 px-3 py-2.5 backdrop-blur sm:px-5">
            {gestion ? (<>
              <button className="btn-contour !w-10 !px-0 lg:!hidden" aria-label="Menu" onClick={() => setMenu(true)}><Menu size={17} /></button>
              <div className="relative min-w-[150px] max-w-sm flex-1">
                <ChampRecherche valeur={q} changer={setQ} texte="Produit, commande, client" />
                {resultats && <div className="apparait absolute inset-x-0 top-12 z-40 max-h-80 overflow-y-auto rounded-xl border border-ligne bg-carte p-2 text-sm shadow-lg">
                  {!resultats.p.length && !resultats.c.length && <p className="p-2 text-gris">Aucun résultat pour « {q} ».</p>}
                  {resultats.p.map((p) => <button key={p.id} className="flex w-full items-center gap-2 rounded-lg p-2 text-left hover:bg-doux" onClick={() => { setProduit(p.id); setQ(''); }}><Visuel p={p} className="h-9 w-8 rounded" />{p.nom}<span className="ml-auto text-xs text-gris">{p.ref}</span></button>)}
                  {resultats.c.map((c) => <p key={c.id} className="flex justify-between gap-2 p-2"><span>{c.id}, {c.client}<span className="block text-xs text-gris">{dateHeure(c.date)}, {c.statut}</span></span><b className="nombre">{fcfa(c.total)}</b></p>)}
                </div>}
              </div>
              <span className="hidden flex-1 md:block" />
              <Selecteur nom="Période" valeur={jours} changer={(v) => setJours(Number(v))} options={[[1, "Aujourd'hui"], [7, '7 jours'], [30, '30 jours'], [90, '90 jours'], [365, '12 mois']]} />
              <Selecteur nom="Boutique" valeur={boutique} changer={setBoutique} options={[['', 'Toutes les boutiques'], ...BOUTIQUES.map((b) => [b, b] as [string, string])]} />
            </>) : (<>
              <b className="font-titre text-xl">{espace === 'vendeur' ? 'Espace vendeur' : admin ? 'Aperçu de la boutique' : 'Bienvenue'}</b><span className="flex-1" />
              {espace === 'vendeur' && admin && <Selecteur nom="Boutique" valeur={boutique || BOUTIQUES[0]} changer={setBoutique} options={BOUTIQUES.map((b) => [b, b])} />}
              {espace === 'vendeur' && !admin && <Badge ton="or">{user.boutique}</Badge>}
              {!admin && <span className="hidden text-sm sm:inline">{user.nom}</span>}
            </>)}
            <button className="btn-contour !w-10 !px-0" aria-label={sombre ? 'Mode clair' : 'Mode sombre'} onClick={() => setSombre(!sombre)}>{sombre ? <Sun size={16} /> : <Moon size={16} />}</button>
            {!admin && <button className="btn-contour btn-petit !h-10" onClick={deconnexion}><LogOut size={15} />Se déconnecter</button>}
            {gestion && (<>
              <div className="relative"><button className="btn-contour relative !w-10 !px-0" aria-label="Notifications" aria-expanded={notifs} onClick={() => { setNotifs(!notifs); setProfil(false); }}><Bell size={16} />{faibles.length + attente.length > 0 && <span className="absolute -right-1 -top-1 min-w-[17px] rounded-full bg-champagne px-1 text-[10px] font-bold text-noir">{faibles.length + attente.length}</span>}</button>
                {notifs && <div className="apparait absolute right-0 top-12 z-40 max-h-80 w-72 overflow-y-auto rounded-xl border border-ligne bg-carte p-2 text-sm shadow-lg">
                  {!faibles.length && !attente.length && <p className="p-2 text-gris">Aucune notification.</p>}
                  {attente.length > 0 && <button className="block w-full rounded-lg p-2 text-left hover:bg-doux" onClick={() => { setNotifs(false); choisirEspace('vendeur'); }}><b>{attente.length} commande(s) à préparer</b><span className="block text-xs text-gris">Ouvrir l'espace vendeur</span></button>}
                  {faibles.map((p) => <button key={p.id} className="block w-full rounded-lg p-2 text-left hover:bg-doux" onClick={() => { setNotifs(false); setProduit(p.id); }}><b>{p.nom}</b><span className="block text-xs text-gris">Stock faible : {p.stock}</span></button>)}
                </div>}</div>
              <div className="relative"><button className="btn-contour !px-2" aria-expanded={profil} onClick={() => { setProfil(!profil); setNotifs(false); }}><span className="flex h-6 w-6 items-center justify-center rounded-full bg-champagne text-xs font-bold text-noir">{user.nom[0]}</span><span className="hidden xl:inline">{user.nom}</span><ChevronDown size={13} /></button>
                {profil && <div className="apparait absolute right-0 top-12 z-40 w-56 rounded-xl border border-ligne bg-carte p-2 text-sm shadow-lg"><p className="px-2 py-1"><b>{user.nom}</b><span className="block text-xs text-gris">{ROLES[user.role]}</span></p>{ESPACES.map(([e, n]) => <button key={e} className="block w-full rounded-lg p-2 text-left hover:bg-doux" onClick={() => choisirEspace(e)}>Voir : {n}</button>)}<button className="mt-1 flex w-full items-center gap-2 rounded-lg border-t border-ligne p-2 text-left font-semibold hover:bg-doux" onClick={deconnexion}><LogOut size={14} />Se déconnecter</button></div>}</div>
            </>)}
          </header>

          <main className="p-3 sm:p-5">
            {charge ? <div className="grid gap-3 md:grid-cols-3" aria-label="Chargement">{Array.from({ length: 6 }, (_, i) => <div key={i} className="squelette h-36" />)}</div> : <>
              {espace === 'admin' && (rubrique === 'Paramètres' ? <><h1 className="mb-4 font-titre text-3xl">Paramètres</h1><Equipe /></> : A_VENIR[rubrique]
                ? <Carte><div className="py-12 text-center"><Hammer className="mx-auto text-or" size={30} strokeWidth={1.4} /><h1 className="mt-3 font-titre text-3xl">{rubrique}</h1><p className="mx-auto mt-2 max-w-md text-sm text-gris">{A_VENIR[rubrique]}</p><p className="mt-1 text-sm text-gris">Cet écran sera construit après validation de la direction artistique.</p><button className="btn-primaire mt-5" onClick={() => naviguer("Vue d'ensemble")}>Revenir à la vue d'ensemble</button></div></Carte>
                : <><h1 className="mb-4 font-titre text-3xl">Vue d'ensemble</h1><Admin filtre={{ jours, boutique }} allerOptimizer={optimiser} ouvrirProduit={setProduit} /></>)}
              {espace === 'vendeur' && <Vendeur boutique={(admin ? boutique || BOUTIQUES[0] : user.boutique ?? BOUTIQUES[0]) as Bq} remiseMax={admin ? 10 : user.remiseMax ?? 0} />}
              {espace === 'boutique' && <Boutique nom={user.role === 'client' ? user.nom : ''} />}
              {admin && espace === 'optimizer' && <><p className="mb-2 text-xs text-gris">Le laboratoire travaille sur toutes les boutiques et fixe ses propres périodes.</p><Optimizer module={module} setModule={setModule} /></>}
              {admin && espace === 'systeme' && <Systeme />}
            </>}
          </main>
        </div>
      </div>
      {fiche && <Modale titre={fiche.nom} fermer={() => setProduit(null)}>
        <Visuel p={fiche} className="h-52 w-full rounded-lg" />
        <div className="mt-3 flex gap-2"><Badge>{fiche.ref}</Badge><Badge ton={fiche.stock <= fiche.seuil ? 'or' : 'positif'}>{fiche.stock} en stock</Badge></div>
        <dl className="nombre mt-3 grid grid-cols-2 gap-y-1 text-sm"><dt className="text-gris">Prix de vente</dt><dd className="text-right">{fcfa(fiche.promo ?? fiche.prix)}</dd><dt className="text-gris">Coût d'achat</dt><dd className="text-right">{fcfa(fiche.cout)}</dd><dt className="text-gris">Ventes par jour (30 j)</dt><dd className="text-right">{nf(rythme(d, fiche.id), 1)}</dd></dl>
        <button className="btn-contour mt-4 w-full" onClick={() => { setProduit(null); optimiser('prix'); }}>Analyser son prix</button>
      </Modale>}
      {message && <div role="status" className="apparait fixed bottom-4 left-1/2 z-[60] w-max max-w-[90vw] -translate-x-1/2 rounded-lg border border-champagne bg-noir px-4 py-2.5 text-sm font-semibold text-white shadow-lg">{message}</div>}
    </div>
  );
}
