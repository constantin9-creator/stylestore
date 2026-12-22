import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Line, ComposedChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Minus, Plus, Trash2, Check, LayoutDashboard, ScanLine } from 'lucide-react';
import { useStore } from '../lib/store';
import { Boutique, Commande, COULEURS, Produit, TYPES } from '../lib/data';
import { ca, entre, valides } from '../lib/metrics';
import { court, dateHeure, debutJour, fcfa, jourMs, nf, pct } from '../lib/format';
import { axe, Badge, Carte, ChampRecherche, Infobulle, Legende, Modale, Segments, Vide } from '../ui';
import Visuel from '../ui/Visuel';

export const stockVariante = (p: Produit, taille: string, couleur: string) => {
  // Répartition de démonstration du stock entre les variantes (la somme reste égale au stock).
  const cases = p.tailles.length * p.couleurs.length, i = p.tailles.indexOf(taille) * p.couleurs.length + p.couleurs.indexOf(couleur);
  return Math.floor(p.stock / cases) + (i < p.stock % cases ? 1 : 0);
};

interface L { cle: string; p: Produit; taille: string; couleur: string; qte: number }

export default function Vendeur({ boutique, remiseMax = 10 }: { boutique: Boutique; remiseMax?: number }) {
  const REMISE_MAX = remiseMax;
  const { d, vendre, statut, notifier, version } = useStore();
  const [onglet, setOnglet] = useState<'tableau' | 'caisse'>('tableau');
  const [objectif, setObjectif] = useState(300000);
  const [texte, setTexte] = useState(''), [type, setType] = useState('');
  const [choix, setChoix] = useState<Produit | null>(null);
  const [couleur, setCouleur] = useState('');
  const [panier, setPanier] = useState<L[]>([]);
  const [remise, setRemise] = useState(0);
  const [paiement, setPaiement] = useState('Espèces');
  const [recu, setRecu] = useState<Commande | null>(null);

  const stats = useMemo(() => {
    const maintenant = Date.now(), auj = debutJour(maintenant);
    const toutes = valides(d, boutique).filter((c) => c.canal === 'physique');
    const jour = entre(toutes, auj, maintenant);
    const memes = [1, 2, 3, 4].map((k) => entre(toutes, auj - 7 * k * jourMs, auj - 7 * k * jourMs + jourMs - 1));
    let cum = 0, cumRef = 0;
    const heures = Array.from({ length: 12 }, (_, i) => {
      const h = 9 + i;
      const de = (l: Commande[]) => ca(l.filter((c) => new Date(c.date).getHours() === h));
      cum += de(jour); cumRef += memes.reduce((s, l) => s + de(l), 0) / 4;
      return { x: `${h} h`, ventes: h <= new Date(maintenant).getHours() ? de(jour) : null, cumul: h <= new Date(maintenant).getHours() ? cum : null, habituel: Math.round(cumRef) };
    });
    return { jour, heures };
  }, [d, boutique, version]);
  const total = ca(stats.jour);
  const aPreparer = d.commandes.filter((c) => c.boutique === boutique && c.statut === 'en attente');
  const aRemettre = d.commandes.filter((c) => c.boutique === boutique && c.statut === 'prête');
  const alertes = d.produits.filter((p) => p.stock <= p.seuil).sort((a, b) => a.stock - b.stock);

  const dansPanier = (p: Produit, t: string, c: string) => panier.find((l) => l.cle === `${p.id}|${t}|${c}`)?.qte ?? 0;
  const ajouter = (p: Produit, taille: string, c: string) => {
    if (dansPanier(p, taille, c) >= stockVariante(p, taille, c)) return notifier('Stock insuffisant pour cette variante');
    const cle = `${p.id}|${taille}|${c}`;
    setPanier((l) => (l.some((x) => x.cle === cle) ? l.map((x) => (x.cle === cle ? { ...x, qte: x.qte + 1 } : x)) : [...l, { cle, p, taille, couleur: c, qte: 1 }]));
    setChoix(null);
  };
  const changer = (l: L, delta: number) => {
    if (delta > 0) return ajouter(l.p, l.taille, l.couleur);
    setPanier((x) => x.flatMap((y) => (y.cle !== l.cle ? [y] : y.qte > 1 ? [{ ...y, qte: y.qte - 1 }] : [])));
  };
  const brut = panier.reduce((s, l) => s + (l.p.promo ?? l.p.prix) * l.qte, 0);
  const montantRemise = Math.round((brut * remise) / 100);
  const encaisser = () => {
    const c = vendre({ boutique, canal: 'physique', reception: 'sur place', paiement, client: 'Client comptoir', remise: montantRemise,
      lignes: panier.map((l) => ({ produitId: l.p.id, taille: l.taille, couleur: l.couleur, qte: l.qte, prix: l.p.promo ?? l.p.prix, cout: l.p.cout })) });
    setRecu(c); setPanier([]); setRemise(0);
  };

  const tuile = (nom: string, valeur: string, detail?: string) => <div className="carte p-4"><p className="text-xs font-semibold text-gris">{nom}</p><p className="nombre mt-2 font-titre text-3xl leading-none">{valeur}</p>{detail && <p className="mt-2 text-xs text-gris">{detail}</p>}</div>;
  const file = (titre: string, liste: Commande[], action: string, suivant: 'prête' | 'terminée') => (
    <Carte titre={titre} sous={`${liste.length} commande(s)`}>
      {!liste.length ? <Vide titre="Rien en attente">Les commandes en ligne arriveront ici.</Vide> : (
        <ul className="max-h-72 divide-y divide-ligne overflow-y-auto">{liste.map((c) => (
          <li key={c.id} className="flex items-center gap-3 py-2.5"><span className="min-w-0 flex-1 text-sm"><b>{c.client}</b> <span className="text-gris">{c.id}</span><span className="block truncate text-xs text-gris">{c.lignes.map((l) => `${d.produits.find((p) => p.id === l.produitId)!.nom} (${l.taille})`).join(', ')}</span></span>
            <button className="btn-contour !h-11" onClick={() => { statut(c.id, suivant); notifier(suivant === 'prête' ? 'Commande prête' : 'Commande remise au client'); }}>{action}</button></li>))}</ul>
      )}
    </Carte>
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:w-[420px]">
        {([['tableau', 'Ma journée', LayoutDashboard], ['caisse', 'Point de vente', ScanLine]] as const).map(([v, l, I]) => (
          <button key={v} aria-pressed={onglet === v} onClick={() => setOnglet(v)} className={`btn !h-14 !text-base ${onglet === v ? 'bg-texte text-inverse' : 'border border-ligne bg-carte'}`}><I size={20} />{l}</button>))}
      </div>

      {onglet === 'tableau' ? (<>
        <div className="grid gap-3 lg:grid-cols-4">
          <div className="rounded-xl bg-noir p-5 text-white lg:col-span-2">
            <p className="text-xs font-semibold text-white/70">Ventes du jour, {boutique}</p>
            <p className="nombre mt-2 font-titre text-4xl">{fcfa(total)}</p>
            <div className="mt-4"><div className="h-2 overflow-hidden rounded-full bg-white/15"><div className="h-full bg-champagne" style={{ width: `${Math.min(100, (total / objectif) * 100)}%` }} /></div>
              <p className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm"><span><b className="text-champagne">{pct(total / objectif, 0)}</b> de l'objectif</span>
                <label className="flex items-center gap-2 text-white/70">Objectif quotidien<input type="number" step={10000} min={10000} value={objectif} onChange={(e) => setObjectif(Math.max(10000, Number(e.target.value)))} className="h-9 w-28 rounded-lg border border-white/20 bg-transparent px-2 text-white" /></label></p></div>
          </div>
          {tuile('Transactions', nf(stats.jour.length), "Ventes au comptoir aujourd'hui")}
          {tuile('Panier moyen', stats.jour.length ? court(total / stats.jour.length) : '0', 'FCFA par transaction')}
        </div>
        <Carte titre="Performance de la journée" sous="Ventes cumulées, comparées à la moyenne des 4 mêmes jours précédents">
          <Legende items={[["Aujourd'hui (cumul)", 'var(--s2)'], ['Habituel (cumul)', 'var(--axe)', true]]} />
          <ResponsiveContainer width="100%" height={230}><ComposedChart data={stats.heures} margin={{ left: -8 }}><CartesianGrid stroke="var(--grille)" vertical={false} /><XAxis dataKey="x" {...axe} /><YAxis {...axe} tickFormatter={court} width={56} /><Tooltip content={<Infobulle />} />
            <Line dataKey="habituel" name="Habituel" stroke="var(--axe)" strokeDasharray="4 4" dot={false} isAnimationActive={false} />
            <Line dataKey="cumul" name="Aujourd'hui" stroke="var(--s2)" strokeWidth={2.5} dot={{ r: 3 }} isAnimationActive={false} /></ComposedChart></ResponsiveContainer>
          <p className="mb-1 mt-3 text-xs font-bold text-gris">Ventes par heure</p>
          <ResponsiveContainer width="100%" height={90}><BarChart data={stats.heures} margin={{ left: -8 }}><XAxis dataKey="x" {...axe} /><YAxis {...axe} tickFormatter={court} width={56} tickCount={3} /><Tooltip content={<Infobulle />} cursor={{ fill: 'var(--grille)' }} /><Bar dataKey="ventes" name="Ventes" fill="var(--s2)" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} /></BarChart></ResponsiveContainer>
        </Carte>
        <div className="grid gap-4 xl:grid-cols-3">
          {file('À préparer', aPreparer, 'Prête', 'prête')}
          {file('À remettre', aRemettre, 'Remise', 'terminée')}
          <Carte titre="Alertes de stock" sous={`${alertes.length} article(s) sous le seuil`}>
            {!alertes.length ? <Vide titre="Stock suffisant" /> : <ul className="max-h-72 divide-y divide-ligne overflow-y-auto">{alertes.map((p) => <li key={p.id} className="flex items-center gap-3 py-2"><Visuel p={p} className="h-11 w-9 rounded" /><span className="flex-1 text-sm font-semibold">{p.nom}</span><Badge ton={p.stock <= p.seuil / 2 ? 'negatif' : 'or'}>{p.stock} restants</Badge></li>)}</ul>}
          </Carte>
        </div>
      </>) : (
        <div className="grid items-start gap-4 lg:grid-cols-[1fr_380px]">
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2"><ChampRecherche className="min-w-[220px] flex-1 [&_input]:!h-12 [&_input]:!text-base" valeur={texte} changer={setTexte} texte="Nom ou référence" />
              <Segments nom="Catégorie" valeur={type} changer={setType} options={[['', 'Tout'], ...TYPES.map((t) => [t, t] as [string, string])]} /></div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
              {d.produits.filter((p) => (!type || p.type === type) && `${p.nom} ${p.ref}`.toLowerCase().includes(texte.toLowerCase())).map((p) => (
                <button key={p.id} disabled={!p.stock} onClick={() => { setChoix(p); setCouleur(p.couleurs[0]); }} className="carte overflow-hidden text-left transition-colors hover:border-champagne disabled:opacity-50">
                  <Visuel p={p} className="aspect-[4/3] w-full" />
                  <span className="block p-3"><b className="block text-sm leading-snug">{p.nom}</b>
                    <span className="nombre mt-1 block font-titre text-lg">{fcfa(p.promo ?? p.prix)}</span>
                    <span className="mt-1 flex items-center justify-between gap-2"><span className="flex gap-1">{p.couleurs.map((c) => <span key={c} title={c} className="h-3 w-3 rounded-full border border-ligne" style={{ background: COULEURS[c] }} />)}</span><Badge ton={p.stock <= p.seuil ? 'or' : 'positif'}>{p.stock} dispo</Badge></span></span>
                </button>))}
            </div>
          </div>
          <aside className="carte p-4 lg:sticky lg:top-20">
            <h2 className="font-titre text-xl">Panier</h2>
            {!panier.length ? <Vide titre="Panier vide">Touchez un article pour l'ajouter.</Vide> : (<>
              <ul className="max-h-[38vh] divide-y divide-ligne overflow-y-auto">{panier.map((l) => (
                <li key={l.cle} className="py-3"><div className="flex justify-between gap-2 text-sm"><b>{l.p.nom}</b><b className="nombre whitespace-nowrap">{fcfa((l.p.promo ?? l.p.prix) * l.qte)}</b></div>
                  <div className="mt-1 flex items-center justify-between"><span className="text-xs text-gris">{l.taille}, {l.couleur}</span><span className="flex items-center gap-1">
                    <button aria-label="Moins" onClick={() => changer(l, -1)} className="btn-contour !h-10 !w-10 !px-0">{l.qte === 1 ? <Trash2 size={15} /> : <Minus size={15} />}</button><b className="w-7 text-center">{l.qte}</b>
                    <button aria-label="Plus" onClick={() => changer(l, 1)} className="btn-contour !h-10 !w-10 !px-0"><Plus size={15} /></button></span></div></li>))}</ul>
              {REMISE_MAX > 0 ? <label className="mt-3 block text-sm"><span className="flex justify-between text-gris"><span>Remise (maximum autorisé {REMISE_MAX} %)</span><b className="text-texte">{remise} %</b></span><input type="range" min={0} max={REMISE_MAX} value={remise} onChange={(e) => setRemise(Math.min(REMISE_MAX, Number(e.target.value)))} className="mt-1 w-full accent-[#C6A66B]" /></label> : <p className="mt-3 text-xs text-gris">Les remises ne sont pas autorisées pour votre compte.</p>}
              <dl className="nombre mt-3 space-y-1 border-t border-ligne pt-3 text-sm"><div className="flex justify-between"><dt className="text-gris">Sous-total</dt><dd>{fcfa(brut)}</dd></div>{montantRemise > 0 && <div className="flex justify-between"><dt className="text-gris">Remise</dt><dd>−{fcfa(montantRemise)}</dd></div>}
                <div className="flex items-baseline justify-between font-titre text-2xl"><dt>Total</dt><dd>{fcfa(brut - montantRemise)}</dd></div></dl>
              <div className="mt-3 grid grid-cols-3 gap-2">{['Espèces', 'Mobile Money', 'Carte'].map((m) => <button key={m} aria-pressed={paiement === m} onClick={() => setPaiement(m)} className={`btn !h-12 !px-1 !text-xs ${paiement === m ? 'border-2 border-champagne bg-champagne/10' : 'border border-ligne'}`}>{m}</button>)}</div>
              <button onClick={encaisser} className="btn-or mt-3 !h-14 w-full !text-base"><Check size={18} />Valider la vente</button>
            </>)}
          </aside>
        </div>
      )}

      {choix && (
        <Modale titre={choix.nom} fermer={() => setChoix(null)}>
          <p className="mb-2 text-xs font-bold text-gris">Couleur : {couleur}</p>
          <div className="flex gap-3">{choix.couleurs.map((c) => <button key={c} aria-label={c} aria-pressed={c === couleur} onClick={() => setCouleur(c)} className={`h-11 w-11 rounded-full border-2 ${c === couleur ? 'border-champagne ring-2 ring-champagne/40' : 'border-ligne'}`} style={{ background: COULEURS[c] }} />)}</div>
          <p className="mb-2 mt-4 text-xs font-bold text-gris">Taille : touchez pour ajouter</p>
          <div className="grid grid-cols-3 gap-2">{choix.tailles.map((t) => { const n = stockVariante(choix, t, couleur); return <button key={t} disabled={!n} onClick={() => ajouter(choix, t, couleur)} className="btn-contour !h-16 flex-col !gap-0"><span className="text-base">{t}</span><span className="text-[11px] font-normal text-gris">{n ? `${n} en stock` : 'épuisé'}</span></button>; })}</div>
        </Modale>
      )}
      {recu && (
        <Modale titre="Vente enregistrée" fermer={() => setRecu(null)}>
          <p className="text-sm text-gris">{recu.id}, {dateHeure(recu.date)}, {recu.paiement}</p>
          <ul className="my-3 divide-y divide-ligne text-sm">{recu.lignes.map((l, i) => <li key={i} className="flex justify-between py-2"><span>{l.qte} × {d.produits.find((p) => p.id === l.produitId)!.nom} ({l.taille})</span><span className="nombre">{fcfa(l.prix * l.qte)}</span></li>)}</ul>
          <p className="nombre flex justify-between font-titre text-2xl"><span>Total</span><span>{fcfa(recu.total)}</span></p>
          <button className="btn-primaire mt-4 !h-12 w-full" onClick={() => setRecu(null)}>Nouvelle vente</button>
        </Modale>
      )}
    </div>
  );
}
