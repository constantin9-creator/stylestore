import { ReactNode, useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { FileSpreadsheet, FileText, Play, Save, ShieldCheck, GitCompareArrows } from 'lucide-react';
import { useStore } from '../lib/store';
import { Donnees, FOURNISSEURS, Produit } from '../lib/data';
import { performances, rythme, valides } from '../lib/metrics';
import { demandeA, erreurRetro, optimiserAchats, optimiserPacks, optimiserPrix, prevoir, FournisseurOffre, ResultatAchat } from '../lib/optim';
import { court, dateCourte, dateHeure, debutJour, fcfa, jourMs, nf, pct } from '../lib/format';
import { exporterExcel, exporterPdf, Feuille } from '../lib/export';
import { axe, Badge, Carte, Infobulle, Legende, Modale, Segments, Selecteur, Tableau, Vide } from '../ui';
import Visuel from '../ui/Visuel';

export interface Simulation {
  id: string; date: number; module: string; statut: 'calculée' | 'enregistrée' | 'validée';
  parametres: string[]; contraintes: string[]; objectif: string; indicateurs: [string, string][]; entetes: string[]; lignes: (string | number)[][];
}
export type Module = 'achats' | 'packs' | 'prix' | 'prevision';
const NOMS: Record<Module, string> = { achats: 'Achats', packs: 'Ventes et packs', prix: 'Prix', prevision: 'Prévision' };
const CLE = 'stylestore-simulations';
const lire = (): Simulation[] => { try { return JSON.parse(localStorage.getItem(CLE) ?? '[]'); } catch { return []; } };
const feuille = (s: Simulation): Feuille => ({ titre: `${s.id}, ${NOMS[s.module as Module]}`, sousTitre: [`Date : ${dateHeure(s.date)}. Statut : ${s.statut}.`, `Objectif : ${s.objectif}`, `Paramètres : ${s.parametres.join(' ; ')}`, `Contraintes : ${s.contraintes.join(' ; ')}`, ...s.indicateurs.map(([k, v]) => `${k} : ${v}`)], entetes: s.entetes, lignes: s.lignes });

type Brouillon = Omit<Simulation, 'id' | 'date' | 'statut' | 'module'>;
interface Hist { liste: Simulation[]; garder: (m: Module, b: Brouillon, statut: Simulation['statut'], id?: string) => string }

/** Barre commune à tous les modules : enregistrer, comparer, exporter, valider. */
function Actions({ module, brouillon, hist, valider, libelle }: { module: Module; brouillon: Brouillon; hist: Hist; valider?: () => void; libelle?: string }) {
  const { notifier } = useStore();
  const [id, setId] = useState<{ id: string; sig: string }>();
  const [comparer, setComparer] = useState(false);
  const sig = JSON.stringify(brouillon);
  const courant = id?.sig === sig ? id.id : undefined;
  const statut = hist.liste.find((s) => s.id === courant)?.statut;
  const sim = (): Simulation => ({ ...brouillon, id: courant ?? 'Simulation non enregistrée', date: Date.now(), module, statut: statut ?? 'calculée' });
  const garder = (st: Simulation['statut']) => { const n = hist.garder(module, brouillon, st, courant); setId({ id: n, sig }); return n; };
  const memes = hist.liste.filter((s) => s.module === module);
  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-ligne pt-4">
      <Badge ton={statut === 'validée' ? 'positif' : statut ? 'bleu' : 'neutre'}>{courant ? `${courant}, ${statut}` : 'Calculée, non enregistrée'}</Badge>
      <span className="flex-1" />
      <button className="btn-contour btn-petit" onClick={() => (memes.length ? setComparer(true) : notifier('Enregistrez d’abord un scénario'))}><GitCompareArrows size={14} />Comparer les scénarios</button>
      <button className="btn-contour btn-petit" onClick={() => notifier(`${garder(statut ?? 'enregistrée')} enregistrée`)}><Save size={14} />Enregistrer</button>
      <button className="btn-contour btn-petit" onClick={async () => notifier(await exporterPdf(`optimisation-${module}`, feuille(sim())))}><FileText size={14} />Exporter PDF</button>
      <button className="btn-contour btn-petit" onClick={async () => notifier(await exporterExcel(`optimisation-${module}`, feuille(sim())))}><FileSpreadsheet size={14} />Exporter Excel</button>
      {valider && <button className="btn-or btn-petit" disabled={statut === 'validée'} onClick={() => { garder('validée'); valider(); notifier(libelle ?? 'Recommandation validée'); }}><ShieldCheck size={14} />Valider la recommandation</button>}
      {comparer && (
        <Modale titre="Comparer les scénarios" large fermer={() => setComparer(false)}>
          <div className="overflow-x-auto"><table className="nombre w-full text-sm"><thead><tr className="border-b border-ligne text-left"><th className="py-2 pr-3 text-gris">Indicateur</th><th className="px-3">Actuel</th>{memes.slice(0, 3).map((s) => <th key={s.id} className="px-3">{s.id}<span className="block text-[11px] font-normal text-gris">{dateHeure(s.date)}, {s.statut}</span></th>)}</tr></thead>
            <tbody>{brouillon.indicateurs.map(([k, v]) => <tr key={k} className="border-b border-ligne/60"><td className="py-2 pr-3 text-gris">{k}</td><td className="px-3 font-bold">{v}</td>{memes.slice(0, 3).map((s) => <td key={s.id} className="px-3">{s.indicateurs.find((x) => x[0] === k)?.[1] ?? '—'}</td>)}</tr>)}
              <tr><td className="py-2 pr-3 align-top text-gris">Paramètres</td><td className="px-3 align-top text-xs">{brouillon.parametres.join(' ; ')}</td>{memes.slice(0, 3).map((s) => <td key={s.id} className="px-3 align-top text-xs">{s.parametres.join(' ; ')}</td>)}</tr></tbody></table></div>
        </Modale>
      )}
    </div>
  );
}

const Kpis = ({ items }: { items: [string, string, string?][] }) => (
  <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-ligne bg-ligne md:grid-cols-3 xl:grid-cols-6">{items.map(([k, v, ton]) => <div key={k} className="bg-carte p-4"><dt className="text-xs text-gris">{k}</dt><dd className={`nombre mt-1 font-titre text-2xl leading-tight ${ton ?? ''}`}>{v}</dd></div>)}</dl>
);
const Modele = ({ children }: { children: ReactNode }) => <p className="rounded-lg border-l-2 border-champagne bg-doux px-3 py-2 text-xs leading-relaxed text-gris">{children}</p>;
const Num = ({ v, changer, nom, pas = 1, w = 'w-24' }: { v: number; changer: (n: number) => void; nom: string; pas?: number; w?: string }) => <input type="number" min={0} step={pas} aria-label={nom} value={v} onChange={(e) => changer(Math.max(0, Number(e.target.value)))} className={`champ nombre !h-9 ${w}`} />;
const Curseur = ({ nom, v, changer, min, max, pas, rendu }: { nom: string; v: number; changer: (n: number) => void; min: number; max: number; pas: number; rendu: string }) => (
  <label className="block min-w-[200px] flex-1 text-sm"><span className="flex justify-between"><span className="text-gris">{nom}</span><b>{rendu}</b></span><input type="range" min={min} max={max} step={pas} value={v} onChange={(e) => changer(Number(e.target.value))} className="mt-1 w-full accent-[#C6A66B]" /></label>
);

/* ---------- Prévisions partagées ---------- */
function usePrevisions() {
  const { d } = useStore();
  return useMemo(() => {
    const auj = debutJour(Date.now()), N = 365, debut = auj - N * jourMs, js = new Date(debut).getDay();
    const series = new Map(d.produits.map((p) => [p.id, Array<number>(N).fill(0)]));
    d.commandes.forEach((c) => { const i = Math.floor((debutJour(c.date) - debut) / jourMs); if (c.statut !== 'annulée' && i >= 0 && i < N) c.lignes.forEach((l) => (series.get(l.produitId)![i] += l.qte)); });
    const produits = d.produits.map((p) => { const f = prevoir(series.get(p.id)!, js, 90); const s = (n: number) => Math.round(f.slice(0, n).reduce((a, b) => a + b, 0)); return { p, j7: s(7), j30: s(30), j90: s(90), serie: series.get(p.id)! }; });
    const total = Array.from({ length: N }, (_, i) => produits.reduce((s, x) => s + x.serie[i], 0));
    return { produits, total, js, debut };
  }, [d]);
}
type Prev = ReturnType<typeof usePrevisions>;

/* ---------- A. Achats ---------- */
const FACTEURS = [1, 1.07, 1.03, 0.93, 0.9];
function offresInitiales(d: Donnees): FournisseurOffre[] {
  return FOURNISSEURS.map((f, j) => ({ id: f.id, nom: f.nom, transport: f.transport, delai: f.delai, actif: true,
    offres: Object.fromEntries(d.produits.map((p, i) => {
      const attitre = p.fournisseur === f.id;
      if (!attitre && (i + j) % 3 === 0) return [p.id, undefined];
      return [p.id, { prix: Math.round((p.cout * (attitre ? 1 : FACTEURS[(i * 3 + j) % 5])) / 100) * 100, capacite: attitre ? 150 : 30 + ((i * 7 + j * 13) % 6) * 10 }];
    })) }));
}

function Achats({ prev, hist }: { prev: Prev; hist: Hist }) {
  const { d, commander } = useStore();
  const besoinsInit = useMemo(() => Object.fromEntries(prev.produits.map((x) => [x.p.id, Math.max(0, Math.ceil((x.j30 + x.p.seuil - x.p.stock) / 5) * 5)])), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [qtes, setQtes] = useState<Record<string, number>>(besoinsInit);
  const [fournisseurs, setF] = useState(() => offresInitiales(d));
  const [budget, setBudget] = useState(3500000);
  const [delaiMax, setDelai] = useState(14);
  const [maxF, setMax] = useState(3);
  const [res, setRes] = useState<{ r: ResultatAchat; sig: string } | null>(null);
  const [ajout, setAjout] = useState('');
  const lignes = d.produits.filter((p) => (qtes[p.id] ?? 0) > 0);
  const sig = JSON.stringify([qtes, fournisseurs, budget, delaiMax, maxF]);
  const r = res?.sig === sig ? res.r : null;
  const majF = (id: string, f: (x: FournisseurOffre) => FournisseurOffre) => setF((l) => l.map((x) => (x.id === id ? f(x) : x)));
  const lancer = () => setRes({ sig, r: optimiserAchats({ budget, delaiMax, maxFournisseurs: maxF, fournisseurs, besoins: lignes.map((p) => ({ id: p.id, nom: p.nom, qte: qtes[p.id], habituel: p.fournisseur })) }) });
  const eco = r?.faisable && !r.reference.manquant ? r.reference.total - r.optimal.total : null;
  const brouillon: Brouillon | null = r?.faisable ? {
    parametres: [`Budget ${fcfa(budget)}`, `${lignes.length} produits, ${lignes.reduce((s, p) => s + qtes[p.id], 0)} unités`, `${fournisseurs.filter((f) => f.actif).length} fournisseurs proposés`],
    contraintes: ['Capacités par fournisseur et par article', `Délai maximal ${delaiMax} jours`, `${maxF} fournisseurs au maximum`, 'Coût total inférieur au budget'],
    objectif: 'Minimiser le coût des achats plus les frais de transport',
    indicateurs: [['Coût total', fcfa(r.optimal.total)], ['Achats', fcfa(r.optimal.achats)], ['Transport', fcfa(r.optimal.transport)], ['Budget restant', fcfa(r.budgetRestant)], ['Économie estimée', eco === null ? 'Référence infaisable' : fcfa(eco)]],
    entetes: ['Produit', 'Fournisseur', 'Quantité', 'Prix unitaire', 'Montant'],
    lignes: r.optimal.lignes.map((l) => [l.produit, l.fournisseur, l.qte, l.prix, l.qte * l.prix]),
  } : null;

  return (
    <div className="space-y-4">
      <Kpis items={[['Budget disponible', court(budget)], ["Besoin d'approvisionnement", `${nf(lignes.reduce((s, p) => s + qtes[p.id], 0))} u.`], ['Fournisseurs', String(fournisseurs.filter((f) => f.actif).length)],
        ['Coût actuel estimé', r ? court(r.reference.total) : 'À calculer'], ['Coût optimal calculé', r?.faisable ? court(r.optimal.total) : 'À calculer'], ['Économie potentielle', eco === null ? 'À calculer' : court(eco), eco ? 'text-positif' : '']]} />
      <div className="grid gap-4 xl:grid-cols-2">
        <Carte titre="Produits à acheter" sous="Quantités proposées : prévision à 30 jours + seuil de sécurité − stock">
          {!lignes.length ? <Vide titre="Aucun besoin">Ajoutez un produit ci-dessous.</Vide> : <ul className="max-h-72 divide-y divide-ligne overflow-y-auto">{lignes.map((p) => <li key={p.id} className="flex items-center gap-3 py-2"><Visuel p={p} className="h-10 w-9 rounded" /><span className="flex-1 text-sm"><b>{p.nom}</b><span className="block text-xs text-gris">Stock {p.stock}</span></span><Num nom={`Quantité ${p.nom}`} v={qtes[p.id]} changer={(n) => setQtes({ ...qtes, [p.id]: Math.round(n) })} /></li>)}</ul>}
          <Selecteur nom="Ajouter un produit" className="mt-3 !w-full" valeur={ajout} changer={(v) => { if (v) setQtes({ ...qtes, [v]: 10 }); setAjout(''); }} options={[['', 'Ajouter un produit…'], ...d.produits.filter((p) => !(qtes[p.id] > 0)).map((p) => [p.id, p.nom] as [string, string])]} />
        </Carte>
        <Carte titre="Contraintes">
          <div className="space-y-4">
            <label className="flex items-center justify-between gap-3 text-sm">Budget (FCFA)<Num nom="Budget" v={budget} changer={setBudget} pas={50000} w="!w-40" /></label>
            <Curseur nom="Délai de livraison maximal" v={delaiMax} changer={setDelai} min={3} max={20} pas={1} rendu={`${delaiMax} jours`} />
            <Curseur nom="Nombre maximal de fournisseurs" v={maxF} changer={setMax} min={1} max={5} pas={1} rendu={String(maxF)} />
          </div>
        </Carte>
      </div>
      <Carte titre="Fournisseurs, prix et capacités" sous="Données de démonstration, toutes modifiables">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{fournisseurs.map((f) => (
          <fieldset key={f.id} className={`rounded-lg border p-3 ${f.actif ? 'border-ligne' : 'border-dashed border-ligne opacity-60'}`}>
            <label className="flex items-center justify-between font-bold">{f.nom}<input type="checkbox" checked={f.actif} onChange={(e) => majF(f.id, (x) => ({ ...x, actif: e.target.checked }))} className="h-4 w-4 accent-[#C6A66B]" /></label>
            <div className="mt-2 flex gap-2 text-xs text-gris"><label>Transport<Num nom={`Transport ${f.nom}`} v={f.transport} changer={(n) => majF(f.id, (x) => ({ ...x, transport: n }))} pas={5000} w="!w-28" /></label><label>Délai (j)<Num nom={`Délai ${f.nom}`} v={f.delai} changer={(n) => majF(f.id, (x) => ({ ...x, delai: n }))} w="!w-20" /></label></div>
            <details className="mt-2 text-xs"><summary className="cursor-pointer font-semibold text-or">Prix unitaires et capacités</summary>
              <table className="mt-2 w-full"><thead><tr className="text-left text-gris"><th>Article</th><th>Prix</th><th>Capacité</th></tr></thead><tbody>{lignes.map((p) => { const o = f.offres[p.id]; return <tr key={p.id}><td className="pr-1">{p.nom}</td>{o ? <><td><Num nom={`Prix ${p.nom} ${f.nom}`} v={o.prix} pas={100} w="!w-20 !px-1" changer={(n) => majF(f.id, (x) => ({ ...x, offres: { ...x.offres, [p.id]: { ...o, prix: n } } }))} /></td><td><Num nom={`Capacité ${p.nom} ${f.nom}`} v={o.capacite} w="!w-16 !px-1" changer={(n) => majF(f.id, (x) => ({ ...x, offres: { ...x.offres, [p.id]: { ...o, capacite: n } } }))} /></td></> : <td colSpan={2} className="text-gris">non proposé</td>}</tr>; })}</tbody></table></details>
          </fieldset>))}</div>
        <button onClick={lancer} className="btn-or mt-4 !h-12 w-full !text-base !tracking-wide"><Play size={17} />LANCER L'OPTIMISATION</button>
      </Carte>

      {r && !r.faisable && <div role="alert" className="apparait rounded-xl border border-negatif/40 bg-negatif/10 p-4 text-sm"><b className="text-negatif">Aucune solution sous ces contraintes.</b> {r.raison}</div>}
      {r?.faisable && brouillon && (
        <Carte titre="Répartition optimale" sous={`${r.combinaisons} combinaisons de fournisseurs évaluées. Fournisseurs retenus : ${r.optimal.retenus.map((i) => fournisseurs.find((f) => f.id === i)!.nom).join(', ')}.`} className="apparait">
          <Kpis items={[['Coût total', court(r.optimal.total)], ['Achats', court(r.optimal.achats)], ['Frais de transport', court(r.optimal.transport)], ['Budget restant', court(r.budgetRestant)], ['Économie estimée', eco === null ? '—' : court(eco), 'text-positif'], ['Fournisseurs retenus', String(r.optimal.retenus.length)]]} />
          <div className="mt-5 grid gap-5 xl:grid-cols-2">
            <div><p className="mb-1 text-xs font-bold text-gris">Scénario initial (fournisseurs habituels) et scénario optimisé</p>
              {r.reference.manquant > 0 && <p className="text-xs text-negatif">Attention : le scénario initial ne couvre pas {r.reference.manquant} unité(s), la comparaison n'est donc pas chiffrée.</p>}
              <Legende items={[['Initial', 'var(--s3)'], ['Optimisé', 'var(--s2)']]} />
              <ResponsiveContainer width="100%" height={230}><BarChart data={[{ x: 'Achats', i: r.reference.achats, o: r.optimal.achats }, { x: 'Transport', i: r.reference.transport, o: r.optimal.transport }, { x: 'Total', i: r.reference.total, o: r.optimal.total }]} barGap={2} margin={{ left: -4 }}>
                <CartesianGrid stroke="var(--grille)" vertical={false} /><XAxis dataKey="x" {...axe} /><YAxis {...axe} tickFormatter={court} width={56} /><Tooltip content={<Infobulle />} cursor={{ fill: 'var(--grille)' }} />
                <Bar dataKey="i" name="Initial" fill="var(--s3)" radius={[4, 4, 0, 0]} maxBarSize={32} isAnimationActive={false} /><Bar dataKey="o" name="Optimisé" fill="var(--s2)" radius={[4, 4, 0, 0]} maxBarSize={32} isAnimationActive={false} /></BarChart></ResponsiveContainer></div>
            <Tableau lignes={r.optimal.lignes} id={(l) => l.produitId + l.fournisseurId} parPage={7} colonnes={[
              { cle: 'p', titre: 'Produit', valeur: (l) => l.produit, rendu: (l) => l.produit }, { cle: 'f', titre: 'Fournisseur', valeur: (l) => l.fournisseur, rendu: (l) => <span className="text-gris">{l.fournisseur}</span> },
              { cle: 'q', titre: 'Qté', droite: true, valeur: (l) => l.qte, rendu: (l) => l.qte }, { cle: 'm', titre: 'Montant', droite: true, valeur: (l) => l.qte * l.prix, rendu: (l) => nf(l.qte * l.prix) }]} />
          </div>
          <div className="mt-4"><Actions module="achats" brouillon={brouillon} hist={hist} libelle="Commandes fournisseurs créées" valider={() => r.optimal.lignes.forEach((l) => commander(l.produitId, l.qte, l.fournisseurId, l.qte * l.prix))} /></div>
        </Carte>
      )}
      <Modele><b>Modèle.</b> Variables : quantité de chaque article chez chaque fournisseur. Objectif : coût d'achat + transport fixe de chaque fournisseur utilisé. La solution est exacte : tous les ensembles de fournisseurs sont évalués. Non modélisés pour l'instant : minimum de commande, remises par volume, délai par article.</Modele>
    </div>
  );
}

/* ---------- B. Packs ---------- */
function Packs({ hist }: { hist: Hist }) {
  const { d, ajouterPack, packs: publies } = useStore();
  const [remise, setRemise] = useState(10), [margeMin, setMarge] = useState(30), [hausse, setHausse] = useState(20);
  const [choisi, setChoisi] = useState<string[]>([]);
  const paniers = useMemo(() => valides(d, '').filter((c) => c.date > Date.now() - 180 * jourMs).map((c) => c.lignes.map((l) => l.produitId)), [d]);
  const packs = useMemo(() => optimiserPacks(paniers, d.produits.map((p) => ({ ...p, prix: p.promo ?? p.prix })), { remise: remise / 100, margeMin: margeMin / 100, hausse: hausse / 100, jours: 180 }).slice(0, 6), [paniers, d, remise, margeMin, hausse]);
  const rentables = useMemo(() => performances(d, { jours: 30, boutique: '' }).sort((a, b) => b.margeTotale - a.margeTotale).slice(0, 6), [d]);
  const cle = (ids: string[]) => ids.join('+');
  const retenus = choisi.length ? packs.filter((p) => choisi.includes(cle(p.ids))) : packs.slice(0, 3);
  const brouillon: Brouillon = {
    parametres: [`Remise ${remise} %`, `Hausse de ventes supposée ${hausse} %`, 'Paniers des 180 derniers jours'],
    contraintes: [`Marge minimale ${margeMin} %`, 'Association plus fréquente que le hasard (lift > 1)', 'Au moins 5 achats conjoints', 'Ventes limitées par le stock'],
    objectif: 'Classer les packs par bénéfice attendu sur 30 jours',
    indicateurs: [['Packs retenus', String(retenus.length)], ['Bénéfice attendu (30 j)', fcfa(retenus.reduce((s, p) => s + p.benefice, 0))]],
    entetes: ['Pack', 'Prix normal', 'Prix pack', 'Marge', 'Ventes attendues', 'Bénéfice'], lignes: retenus.map((p) => [p.nom, p.prixNormal, p.prixPack, p.marge, p.ventesAttendues, p.benefice]),
  };
  return (
    <div className="space-y-4">
      <Carte titre="Produits les plus rentables" sous="30 derniers jours">
        <Tableau lignes={rentables} id={(p) => p.id} parPage={6} colonnes={[{ cle: 'n', titre: 'Produit', valeur: (p) => p.nom, rendu: (p) => <b>{p.nom}</b> }, { cle: 'u', titre: 'Marge unitaire', droite: true, valeur: (p) => (p.promo ?? p.prix) - p.cout, rendu: (p) => nf((p.promo ?? p.prix) - p.cout) },
          { cle: 't', titre: 'Marge totale', droite: true, valeur: (p) => p.margeTotale, rendu: (p) => nf(p.margeTotale) }, { cle: 's', titre: 'Stock', droite: true, valeur: (p) => p.stock, rendu: (p) => p.stock }]} />
      </Carte>
      <Carte titre="Packs recommandés" sous="Associations observées dans vos paniers. Touchez un pack pour composer le scénario.">
        <div className="mb-4 flex flex-wrap gap-5"><Curseur nom="Remise sur le pack" v={remise} changer={setRemise} min={0} max={30} pas={1} rendu={`${remise} %`} /><Curseur nom="Marge minimale" v={margeMin} changer={setMarge} min={0} max={55} pas={5} rendu={`${margeMin} %`} /><Curseur nom="Hausse de ventes (hypothèse)" v={hausse} changer={setHausse} min={0} max={60} pas={5} rendu={`+${hausse} %`} /></div>
        {!packs.length ? <Vide titre="Aucun pack admissible">Baissez la marge minimale ou la remise.</Vide> : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{packs.map((p) => { const [a, b] = p.ids.map((i) => d.produits.find((x) => x.id === i)!) as Produit[]; const pris = retenus.some((x) => cle(x.ids) === cle(p.ids)); return (
            <article key={cle(p.ids)} className={`overflow-hidden rounded-lg border ${pris ? 'border-champagne' : 'border-ligne'}`}>
              <button className="block w-full text-left" aria-pressed={pris} onClick={() => setChoisi(() => { const base = choisi.length ? choisi : retenus.map((x) => cle(x.ids)); return base.includes(cle(p.ids)) ? base.filter((k) => k !== cle(p.ids)) : [...base, cle(p.ids)]; })}>
                <div className="grid grid-cols-2 gap-px bg-ligne"><Visuel p={a} className="aspect-[4/3] w-full" /><Visuel p={b} className="aspect-[4/3] w-full" /></div>
                <div className="p-3.5"><h3 className="min-h-[2.6rem] text-sm font-bold">{p.nom}</h3>
                  <p className="nombre mt-1"><span className="font-titre text-2xl">{fcfa(p.prixPack)}</span> <s className="text-xs text-gris">{fcfa(p.prixNormal)}</s></p>
                  <dl className="nombre mt-2 grid grid-cols-2 gap-y-1 text-xs"><dt className="text-gris">Marge estimée</dt><dd className="text-right">{fcfa(p.marge)}</dd><dt className="text-gris">Bénéfice attendu 30 j</dt><dd className="text-right font-bold">{fcfa(p.benefice)}</dd><dt className="text-gris">Disponibles</dt><dd className="text-right">{p.disponibles}</dd><dt className="text-gris">Achetés ensemble</dt><dd className="text-right">{p.ensemble} fois (lift {nf(p.lift, 1)})</dd></dl></div>
              </button>
              <button className="w-full border-t border-ligne py-2 text-xs font-bold text-or disabled:text-gris" disabled={publies.some((x) => x.nom === p.nom)} onClick={() => ajouterPack({ nom: p.nom, ids: p.ids, prix: p.prixPack, prixNormal: p.prixNormal })}>{publies.some((x) => x.nom === p.nom) ? 'En vente dans la boutique' : 'Publier dans la boutique'}</button>
            </article>); })}</div>
        )}
        <div className="mt-4"><Actions module="packs" brouillon={brouillon} hist={hist} libelle="Packs publiés dans la boutique" valider={() => retenus.forEach((p) => ajouterPack({ nom: p.nom, ids: p.ids, prix: p.prixPack, prixNormal: p.prixNormal }))} /></div>
      </Carte>
      <Modele><b>Modèle.</b> Les associations viennent des paniers réellement enregistrés (ici, la démonstration). La hausse de ventes est une hypothèse que vous choisissez, pas une mesure. Le bénéfice n'intègre pas les ventes à l'unité que le pack remplacerait.</Modele>
    </div>
  );
}

/* ---------- C. Prix ---------- */
function Prix({ hist }: { hist: Hist }) {
  const { d, maj } = useStore();
  const [e, setE] = useState(18), [marge, setMarge] = useState(25), [sel, setSel] = useState('p2');
  const el = e / 10;
  const lignes = useMemo(() => d.produits.map((p) => { const prix = p.promo ?? p.prix, demande30 = Math.round(rythme(d, p.id, 60) * 30); return { p, prix, demande30, c: optimiserPrix({ prix, cout: p.cout, stock: p.stock, demande30 }, el, marge / 100) }; }), [d, el, marge]);
  const x = lignes.find((l) => l.p.id === sel)!;
  const courbe = useMemo(() => { const a = x.c.plancher, z = Math.max(x.prix * 1.3, x.c.conseille * 1.1); return Array.from({ length: 41 }, (_, i) => { const prix = Math.round((a + ((z - a) * i) / 40) / 100) * 100; return { prix, b: Math.round((prix - x.p.cout) * Math.min(x.p.stock, demandeA(prix, x.prix, x.demande30, el))) }; }); }, [x, el]);
  const actuel = lignes.reduce((s, l) => s + l.c.beneficeActuel, 0), optimal = lignes.reduce((s, l) => s + l.c.benefice, 0);
  const brouillon: Brouillon = {
    parametres: [`Élasticité-prix ${nf(el, 1)}`, 'Demande observée sur 60 jours'], contraintes: [`Marge minimale ${marge} % (prix plancher)`, 'Hausse limitée à +30 %', 'Ventes limitées par le stock', 'Pas de 100 FCFA'],
    objectif: 'Maximiser (prix − coût) × demande prévue sur 30 jours, article par article',
    indicateurs: [['Bénéfice au prix actuel', fcfa(actuel)], ['Bénéfice au prix conseillé', fcfa(optimal)], ['Gain estimé', fcfa(optimal - actuel)]],
    entetes: ['Produit', 'Prix actuel', 'Prix conseillé', 'Plancher', 'Demande 30 j', 'Marge unitaire', 'Bénéfice estimé'],
    lignes: lignes.map((l) => [l.p.nom, l.prix, l.c.conseille, l.c.plancher, Math.round(l.c.demande), l.c.margeUnitaire, Math.round(l.c.benefice)]),
  };
  return (
    <div className="space-y-4">
      <Carte titre="Hypothèses">
        <div className="flex flex-wrap gap-6"><Curseur nom="Élasticité-prix de la demande" v={e} changer={setE} min={5} max={40} pas={1} rendu={nf(el, 1)} /><Curseur nom="Marge minimale" v={marge} changer={setMarge} min={5} max={50} pas={5} rendu={`${marge} %`} /></div>
        <p className="mt-2 text-xs text-gris">Élasticité {nf(el, 1)} : une hausse de prix de 10 % ferait baisser la demande de {nf(el * 10)} %. C'est une hypothèse, vos données ne permettent pas encore de la mesurer.</p>
      </Carte>
      <Carte titre="Simulation" sous="Bénéfice attendu sur 30 jours selon le prix de vente" action={<Selecteur nom="Produit simulé" valeur={sel} changer={setSel} options={d.produits.map((p) => [p.id, p.nom])} />}>
        <ResponsiveContainer width="100%" height={240}><LineChart data={courbe} margin={{ left: -4, right: 16, top: 16 }}><CartesianGrid stroke="var(--grille)" vertical={false} /><XAxis dataKey="prix" type="number" domain={['dataMin', 'dataMax']} {...axe} tickFormatter={court} /><YAxis {...axe} tickFormatter={court} width={56} />
          <Tooltip content={({ active, payload }) => active && payload?.length ? <div className="rounded-lg border border-ligne bg-carte px-3 py-2 text-xs"><p>Prix {fcfa(payload[0].payload.prix)}</p><b>Bénéfice {fcfa(payload[0].payload.b)}</b></div> : null} />
          <ReferenceLine x={x.prix} stroke="var(--axe)" strokeDasharray="4 4" label={{ value: 'actuel', fill: 'var(--axe)', fontSize: 11, position: 'insideTopRight' }} /><ReferenceLine x={x.c.conseille} stroke="var(--s2)" label={{ value: 'conseillé', fill: 'var(--axe)', fontSize: 11, position: 'insideTopLeft' }} />
          <Line dataKey="b" stroke="var(--s1)" strokeWidth={2} dot={false} isAnimationActive={false} /></LineChart></ResponsiveContainer>
      </Carte>
      <Carte titre="Prix conseillés" sous="Cliquez sur une ligne pour la simuler">
        <Tableau lignes={lignes} id={(l) => l.p.id} clic={(l) => setSel(l.p.id)} colonnes={[
          { cle: 'n', titre: 'Produit', valeur: (l) => l.p.nom, rendu: (l) => <b>{l.p.nom}</b> }, { cle: 'a', titre: 'Prix actuel', droite: true, valeur: (l) => l.prix, rendu: (l) => nf(l.prix) },
          { cle: 'c', titre: 'Prix conseillé', droite: true, valeur: (l) => l.c.conseille, rendu: (l) => <b className={l.c.conseille > l.prix ? 'text-positif' : l.c.conseille < l.prix ? 'text-negatif' : ''}>{nf(l.c.conseille)}</b> },
          { cle: 'p', titre: 'Plancher', droite: true, valeur: (l) => l.c.plancher, rendu: (l) => nf(l.c.plancher) }, { cle: 'd', titre: 'Demande 30 j', droite: true, valeur: (l) => l.c.demande, rendu: (l) => nf(l.c.demande) },
          { cle: 'm', titre: 'Marge unitaire', droite: true, valeur: (l) => l.c.margeUnitaire, rendu: (l) => nf(l.c.margeUnitaire) }, { cle: 'b', titre: 'Bénéfice estimé', droite: true, valeur: (l) => l.c.benefice, rendu: (l) => nf(l.c.benefice) }]} />
        <div className="mt-4"><Actions module="prix" brouillon={brouillon} hist={hist} libelle="Nouveaux prix appliqués" valider={() => maj((q) => { q.produits = q.produits.map((p) => { const l = lignes.find((l) => l.p.id === p.id)!; return l.c.conseille === l.prix ? p : { ...p, prix: l.c.conseille, promo: null }; }); })} /></div>
      </Carte>
    </div>
  );
}

/* ---------- D. Prévision ---------- */
function Prevision({ prev, hist }: { prev: Prev; hist: Hist }) {
  const { d, commander, notifier } = useStore();
  const [h, setH] = useState<7 | 30 | 90>(30);
  const total = useMemo(() => prevoir(prev.total, prev.js, 90), [prev]);
  const somme = (n: number) => Math.round(total.slice(0, n).reduce((a, b) => a + b, 0));
  const erreur = useMemo(() => erreurRetro(prev.total, prev.js), [prev]);
  const semaines = useMemo(() => {
    const passe = Array.from({ length: 16 }, (_, k) => { const a = prev.total.length - (16 - k) * 7; return { x: dateCourte(prev.debut + a * jourMs), reel: prev.total.slice(a, a + 7).reduce((s, v) => s + v, 0), prevu: null as number | null }; });
    passe[15].prevu = passe[15].reel;
    const n = Math.ceil(h / 7);
    return [...passe, ...Array.from({ length: Math.max(1, Math.min(n, 12)) }, (_, k) => ({ x: dateCourte(prev.debut + (prev.total.length + k * 7) * jourMs), reel: null, prevu: Math.round(total.slice(k * 7, k * 7 + 7).reduce((s, v) => s + v, 0)) }))];
  }, [prev, total, h]);
  const champ = h === 7 ? 'j7' : h === 30 ? 'j30' : 'j90';
  const delai = (p: Produit) => FOURNISSEURS.find((f) => f.id === p.fournisseur)!.delai;
  const risques = prev.produits.filter((x) => x.p.stock < (x.j30 / 30) * (delai(x.p) + 7));
  const excedents = prev.produits.filter((x) => x.p.stock > x.j90 && x.p.stock > 10);
  const tailles = useMemo(() => {
    const m = { Vêtements: new Map<string, number>(), Pointures: new Map<string, number>() };
    d.commandes.filter((c) => c.date > Date.now() - 90 * jourMs).forEach((c) => c.lignes.forEach((l) => { const p = d.produits.find((x) => x.id === l.produitId)!; const cible = p.type === 'Chaussures' ? m.Pointures : /^(S|M|L|XL|XXL)$/.test(l.taille) ? m.Vêtements : null; cible?.set(l.taille, (cible.get(l.taille) ?? 0) + l.qte); }));
    return Object.entries(m).map(([nom, v]) => ({ nom, data: [...v].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([t, q]) => ({ t, q })) }));
  }, [d]);
  const reappro = risques.map((x) => ({ x, q: Math.max(5, Math.ceil((x.j30 + x.p.seuil - x.p.stock) / 5) * 5) })).filter((r) => !d.achats.some((a) => a.produitId === r.x.p.id && a.statut === 'commandé'));
  const brouillon: Brouillon = {
    parametres: [`Horizon ${h} jours`, "Historique : 112 derniers jours"], contraintes: ['Prévision jamais négative', 'Tendance amortie'], objectif: 'Estimer les ventes futures en unités et signaler les ruptures',
    indicateurs: [['Prévision 7 jours', `${somme(7)} u.`], ['Prévision 30 jours', `${somme(30)} u.`], ['Prévision 90 jours', `${somme(90)} u.`], ['Erreur sur les 30 derniers jours', pct(erreur)]],
    entetes: ['Produit', 'Stock', 'Prévu 7 j', 'Prévu 30 j', 'Prévu 90 j'], lignes: prev.produits.map((x) => [x.p.nom, x.p.stock, x.j7, x.j30, x.j90]),
  };
  const liste = (titre: string, l: Prev['produits'], detail: (x: Prev['produits'][number]) => string, ton: 'negatif' | 'or') => (
    <Carte titre={titre} sous={`${l.length} article(s)`}>{!l.length ? <Vide titre="Aucun article" /> : <ul className="divide-y divide-ligne">{l.slice(0, 6).map((x) => <li key={x.p.id} className="flex items-center justify-between gap-2 py-2 text-sm"><b className="font-semibold">{x.p.nom}</b><Badge ton={ton}>{detail(x)}</Badge></li>)}</ul>}</Carte>
  );
  return (
    <div className="space-y-4">
      <Kpis items={[['Prévision à 7 jours', `${nf(somme(7))} u.`], ['Prévision à 30 jours', `${nf(somme(30))} u.`], ['Prévision à 90 jours', `${nf(somme(90))} u.`], ['Risques de rupture', String(risques.length), risques.length ? 'text-negatif' : ''], ['Stocks excédentaires', String(excedents.length)], ['Erreur rétrospective', pct(erreur)]]} />
      <Carte titre="Ventes historiques et prévision" sous="Unités vendues par semaine" action={<Segments nom="Horizon" valeur={h} changer={setH} options={[[7, '7 jours'], [30, '30 jours'], [90, '90 jours']]} />}>
        <Legende items={[['Réalisé', 'var(--s1)'], ['Prévu', 'var(--s2)', true]]} />
        <ResponsiveContainer width="100%" height={250}><LineChart data={semaines} margin={{ left: -16, right: 8 }}><CartesianGrid stroke="var(--grille)" vertical={false} /><XAxis dataKey="x" {...axe} minTickGap={16} /><YAxis {...axe} width={52} /><Tooltip content={<Infobulle argent={false} suffixe=" u." />} />
          <Line dataKey="reel" name="Réalisé" stroke="var(--s1)" strokeWidth={2} dot={false} isAnimationActive={false} /><Line dataKey="prevu" name="Prévu" stroke="var(--s2)" strokeWidth={2} strokeDasharray="5 4" dot={{ r: 3 }} isAnimationActive={false} /></LineChart></ResponsiveContainer>
      </Carte>
      <div className="grid gap-4 xl:grid-cols-3">
        {liste('Risque de rupture', risques, (x) => `${x.p.stock} en stock, ${x[champ]} prévus`, 'negatif')}
        {liste('Stock excédentaire', excedents, (x) => `${x.p.stock} en stock, ${x.j90} sur 90 j`, 'or')}
        <Carte titre="Tailles les plus demandées" sous="Unités sur 90 jours">{tailles.map((g) => <div key={g.nom} className="mb-2"><p className="text-xs font-bold text-gris">{g.nom}</p><ResponsiveContainer width="100%" height={110}><BarChart data={g.data} margin={{ left: -24, top: 6 }}><XAxis dataKey="t" {...axe} /><YAxis {...axe} width={52} tickCount={3} /><Tooltip content={<Infobulle argent={false} suffixe=" u." />} cursor={{ fill: 'var(--grille)' }} /><Bar dataKey="q" name="Vendus" fill="var(--s2)" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} /></BarChart></ResponsiveContainer></div>)}</Carte>
      </div>
      <Actions module="prevision" brouillon={brouillon} hist={hist} libelle={reappro.length ? 'Commandes de réapprovisionnement créées' : 'Prévision validée'} valider={() => { reappro.forEach(({ x, q }) => commander(x.p.id, q, x.p.fournisseur, q * x.p.cout)); if (!reappro.length) notifier('Aucune nouvelle commande nécessaire'); }} />
      <Modele><b>Modèle.</b> Niveau récent + tendance amortie × effet du jour de semaine. Les fêtes et promotions ne sont pas anticipées. L'erreur affichée compare le total prévu et réalisé sur les 30 derniers jours, que le calcul n'avait pas vus.</Modele>
    </div>
  );
}

/* ---------- Page du laboratoire ---------- */
export default function Optimizer({ module, setModule }: { module: Module; setModule: (m: Module) => void }) {
  const prev = usePrevisions();
  const [liste, setListe] = useState<Simulation[]>(lire);
  const [detail, setDetail] = useState<Simulation | null>(null);
  const hist: Hist = { liste, garder: (m, b, statut, id) => {
    const n = id ?? `SIM-${String(liste.reduce((x, s) => Math.max(x, Number(s.id.slice(4))), 0) + 1).padStart(4, '0')}`;
    const s: Simulation = { ...b, id: n, module: m, statut, date: Date.now() };
    const l = [s, ...liste.filter((x) => x.id !== n)];
    setListe(l); try { localStorage.setItem(CLE, JSON.stringify(l)); } catch { /* mémoire seule */ }
    return n;
  } };
  const modules: [Module, string, string][] = [['achats', 'Optimisation des achats', 'Qui commander, en quelle quantité, au moindre coût'], ['packs', 'Ventes et packs', 'Quels articles vendre ensemble'], ['prix', 'Optimisation des prix', 'Quel prix pour quel bénéfice'], ['prevision', 'Prévision et réapprovisionnement', 'Ce qui se vendra à 7, 30 et 90 jours']];
  return (
    <div className="space-y-4">
      <header className="relative overflow-hidden rounded-2xl bg-noir p-6 text-white sm:p-8" style={{ backgroundImage: 'linear-gradient(rgba(198,166,107,.09) 1px, transparent 1px), linear-gradient(90deg, rgba(198,166,107,.09) 1px, transparent 1px)', backgroundSize: '28px 28px' }}>
        <h1 className="font-titre text-3xl tracking-[.08em] sm:text-4xl">FASHION OPTIMIZER</h1>
        <p className="mt-1 text-champagne">Laboratoire d'optimisation commerciale et décisionnelle.</p>
        <nav className="mt-6 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">{modules.map(([m, n, s], i) => <button key={m} aria-pressed={module === m} onClick={() => setModule(m)} className={`rounded-lg border p-3.5 text-left transition-colors ${module === m ? 'border-champagne bg-champagne text-noir' : 'border-white/15 bg-noir hover:border-champagne'}`}><b className="block text-sm">{'ABCD'[i]}. {n}</b><span className={`text-xs ${module === m ? 'text-noir/70' : 'text-white/60'}`}>{s}</span></button>)}</nav>
      </header>
      {module === 'achats' && <Achats prev={prev} hist={hist} />}
      {module === 'packs' && <Packs hist={hist} />}
      {module === 'prix' && <Prix hist={hist} />}
      {module === 'prevision' && <Prevision prev={prev} hist={hist} />}
      <Carte titre="Historique des simulations" sous="Conservé sur cet appareil">
        {!liste.length ? <Vide titre="Aucune simulation enregistrée">Enregistrez un scénario pour le retrouver et le comparer.</Vide> : <Tableau lignes={liste} id={(s) => s.id} clic={setDetail} parPage={5} colonnes={[
          { cle: 'i', titre: 'Identifiant', valeur: (s) => s.id, rendu: (s) => <b>{s.id}</b> }, { cle: 'd', titre: 'Date', valeur: (s) => s.date, rendu: (s) => dateHeure(s.date) }, { cle: 'm', titre: 'Module', valeur: (s) => s.module, rendu: (s) => NOMS[s.module as Module] },
          { cle: 's', titre: 'Statut', valeur: (s) => s.statut, rendu: (s) => <Badge ton={s.statut === 'validée' ? 'positif' : 'bleu'}>{s.statut}</Badge> }, { cle: 'r', titre: 'Résultat principal', rendu: (s) => <span className="text-gris">{s.indicateurs[0].join(' : ')}</span> }]} />}
      </Carte>
      {detail && <Modale titre={detail.id} large fermer={() => setDetail(null)}>
        <p className="text-sm text-gris">{NOMS[detail.module as Module]}, {dateHeure(detail.date)}, {detail.statut}</p>
        {([['Fonction objectif', [detail.objectif]], ['Paramètres', detail.parametres], ['Contraintes', detail.contraintes], ['Indicateurs', detail.indicateurs.map((x) => x.join(' : '))]] as const).map(([t, l]) => <div key={t} className="mt-3"><p className="text-xs font-bold text-gris">{t}</p><ul className="text-sm">{l.map((x) => <li key={x}>{x}</li>)}</ul></div>)}
        <p className="mb-1 mt-3 text-xs font-bold text-gris">Résultats</p>
        <div className="max-h-56 overflow-auto"><table className="nombre w-full text-xs"><thead><tr className="text-left">{detail.entetes.map((e) => <th key={e} className="py-1 pr-2">{e}</th>)}</tr></thead><tbody>{detail.lignes.map((l, i) => <tr key={i} className="border-t border-ligne/60">{l.map((c, j) => <td key={j} className="py-1 pr-2">{typeof c === 'number' ? nf(c) : c}</td>)}</tr>)}</tbody></table></div>
      </Modale>}
    </div>
  );
}
