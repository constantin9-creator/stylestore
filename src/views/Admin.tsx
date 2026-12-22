import { ReactNode, useMemo, useState } from 'react';
import { Area, Bar, BarChart, CartesianGrid, Cell, ComposedChart, LabelList, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Banknote, Percent, PiggyBank, ShoppingBag, ReceiptText, Boxes, AlertTriangle, Clock, FileWarning, Flame, Lightbulb, TrendingDown, Snail, Store, PackageCheck, CreditCard, Truck, ArrowLeftRight, RotateCcw } from 'lucide-react';
import { useStore } from '../lib/store';
import { FOURNISSEURS, TYPES } from '../lib/data';
import { bornes, ca, entre, indicateurs, marge, performances, Perf, rythme, valides, Filtre } from '../lib/metrics';
import { optimiserPacks } from '../lib/optim';
import { court, dateCourte, dateHeure, debutJour, fcfa, jourMs, nf, pct } from '../lib/format';
import { axe, Badge, Carte, CarteKpi, ChampRecherche, Infobulle, Legende, Modale, Segments, Selecteur, Tableau, Ton, Vide } from '../ui';
import Visuel from '../ui/Visuel';

const ICONES = { ca: Banknote, marge: Percent, net: PiggyBank, nb: ShoppingBag, panier: ReceiptText, stock: Boxes };
type Gran = 'jour' | 'semaine' | 'mois' | 'annee';

/** Points courants et période de comparaison pour la courbe du chiffre d'affaires. */
function comparaison(gran: Gran, maintenant: number) {
  const auj = new Date(debutJour(maintenant));
  const j = (t: number) => ({ a: t, z: t + jourMs - 1 });
  if (gran === 'annee') return { courant: 'Cette année', avant: 'Année précédente', points: Array.from({ length: 12 }, (_, m) => {
    const y = auj.getFullYear();
    return { x: new Date(y, m, 1).toLocaleDateString('fr-FR', { month: 'short' }), c: { a: new Date(y, m, 1).getTime(), z: new Date(y, m + 1, 1).getTime() - 1 }, p: { a: new Date(y - 1, m, 1).getTime(), z: new Date(y - 1, m + 1, 1).getTime() - 1 } };
  }) };
  if (gran === 'mois') {
    const y = auj.getFullYear(), m = auj.getMonth(), n = new Date(y, m + 1, 0).getDate();
    return { courant: 'Ce mois', avant: 'Mois précédent', points: Array.from({ length: n }, (_, i) => ({ x: String(i + 1), c: j(new Date(y, m, i + 1).getTime()),
      p: i < new Date(y, m, 0).getDate() ? j(new Date(y, m - 1, i + 1).getTime()) : null })) };
  }
  if (gran === 'semaine') {
    const lundi = auj.getTime() - ((auj.getDay() + 6) % 7) * jourMs;
    return { courant: 'Cette semaine', avant: 'Semaine précédente', points: ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'].map((x, i) => ({ x, c: j(lundi + i * jourMs), p: j(lundi + (i - 7) * jourMs) })) };
  }
  return { courant: '30 derniers jours', avant: '30 jours précédents', points: Array.from({ length: 30 }, (_, i) => { const t = auj.getTime() - (29 - i) * jourMs; return { x: dateCourte(t), c: j(t), p: j(t - 30 * jourMs) }; }) };
}

interface Alerte { id: string; Icone: React.ElementType; ton: Ton; type: string; titre: string; detail: string; action: string; faire: () => void }

export default function Admin({ filtre, allerOptimizer, ouvrirProduit }: { filtre: Filtre; allerOptimizer: (m: string) => void; ouvrirProduit: (id: string) => void }) {
  const store = useStore(), { d, version } = store;
  const maintenant = useMemo(() => Date.now(), [version, filtre]);
  const kpis = useMemo(() => indicateurs(d, filtre, maintenant), [d, filtre, maintenant]);
  const perf = useMemo(() => performances(d, filtre, maintenant), [d, filtre, maintenant]);
  const commandes = useMemo(() => valides(d, filtre.boutique), [d, filtre.boutique]);
  const b = bornes(filtre.jours, maintenant);
  const periode = useMemo(() => entre(commandes, b.debut, b.fin), [commandes, b.debut, b.fin]);
  const [gran, setGran] = useState<Gran>('jour');
  const [recherche, setRecherche] = useState('');
  const [type, setType] = useState('');
  const [modale, setModale] = useState<{ titre: string; contenu: ReactNode } | null>(null);
  const [traitees, setTraitees] = useState<string[]>([]);

  const courbe = useMemo(() => {
    const cmp = comparaison(gran, maintenant);
    const somme = (x: { a: number; z: number } | null) => (!x || x.a > maintenant ? null : ca(entre(commandes, x.a, x.z)));
    return { ...cmp, data: cmp.points.map((p) => ({ x: p.x, courant: somme(p.c), avant: somme(p.p) })) };
  }, [commandes, gran, maintenant]);

  const repartition = useMemo(() => TYPES.map((t, i) => ({ nom: t, v: Math.round(perf.filter((p) => p.type === t).reduce((s, p) => s + p.revenu, 0)), couleur: `var(--s${i + 1})` })), [perf]);
  const totalRep = repartition.reduce((s, x) => s + x.v, 0);
  const canaux = [['En boutique', periode.filter((c) => c.canal === 'physique')], ['En ligne', periode.filter((c) => c.canal === 'en ligne')]] as const;
  const receptions = [['Sur place', periode.filter((c) => c.reception === 'sur place')], ['Retraits', periode.filter((c) => c.reception === 'retrait')], ['Livraisons', periode.filter((c) => c.reception === 'livraison')]] as const;
  const marges = useMemo(() => {
    const pas = filtre.jours <= 7 ? 1 : filtre.jours <= 30 ? 3 : filtre.jours <= 90 ? 7 : 30;
    return Array.from({ length: Math.ceil(filtre.jours / pas) }, (_, i) => {
      const a = b.debut + i * pas * jourMs, l = entre(commandes, a, a + pas * jourMs - 1), m = marge(l), t = ca(l);
      return { x: dateCourte(a), marge: Math.round(m), taux: t ? (m / t) * 100 : null };
    });
  }, [commandes, b.debut, filtre.jours]);

  const faire = (id: string, texte: string) => { setTraitees((t) => [...t, id]); setModale(null); store.notifier(texte); };
  const alertes = useMemo(() => {
    const out: Alerte[] = [];
    const ry = new Map(d.produits.map((p) => [p.id, rythme(d, p.id, 30, maintenant)]));
    const enRoute = (id: string) => d.achats.some((a) => a.produitId === id && a.statut === 'commandé');
    const proposer = (id: string) => {
      const p = d.produits.find((x) => x.id === id)!, f = FOURNISSEURS.find((x) => x.id === p.fournisseur)!;
      const q = Math.max(10, Math.ceil((ry.get(id)! * (f.delai + 30) - p.stock) / 5) * 5);
      setModale({ titre: 'Bon de commande', contenu: (<><p className="text-sm">{q} × {p.nom} chez <b>{f.nom}</b></p><p className="mt-1 text-sm text-gris">Coût {fcfa(q * p.cout)}, délai {f.delai} jours. Quantité = ventes prévues sur délai + 30 jours, moins le stock.</p>
        <button className="btn-primaire mt-4 w-full" onClick={() => { store.commander(id, q, f.id, q * p.cout); faire(`rupt-${id}`, 'Commande fournisseur créée'); }}>Passer la commande</button></>) });
    };
    d.produits.map((p) => ({ p, couv: ry.get(p.id)! > 0 ? p.stock / ry.get(p.id)! : Infinity }))
      .filter(({ p, couv }) => couv < FOURNISSEURS.find((f) => f.id === p.fournisseur)!.delai + 7 && !enRoute(p.id))
      .sort((a, z) => a.couv - z.couv).slice(0, 2)
      .forEach(({ p, couv }) => out.push({ id: `rupt-${p.id}`, Icone: AlertTriangle, ton: 'negatif', type: 'Rupture imminente', titre: p.nom, detail: `${p.stock} en stock, environ ${nf(couv)} jours de vente.`, action: 'Réapprovisionner', faire: () => proposer(p.id) }));
    const lent = d.produits.filter((p) => p.stock > 0 && p.stock / (ry.get(p.id)! || 0.001) > 90 && !p.promo).sort((a, z) => z.stock * z.cout - a.stock * a.cout)[0];
    if (lent) out.push({ id: `lent-${lent.id}`, Icone: Snail, ton: 'or', type: 'Faible rotation', titre: lent.nom, detail: `${lent.stock} unités, ${fcfa(lent.stock * lent.cout)} immobilisés.`, action: 'Mettre en promotion', faire: () => {
      const prix = Math.round((lent.prix * 0.85) / 500) * 500;
      setModale({ titre: 'Promotion à −15 %', contenu: (<><p className="text-sm">{lent.nom} : {fcfa(lent.prix)} puis <b>{fcfa(prix)}</b>. Marge unitaire restante {fcfa(prix - lent.cout)}.</p>
        <button className="btn-primaire mt-4 w-full" onClick={() => { store.maj((x) => { const i = x.produits.findIndex((p) => p.id === lent.id); x.produits[i] = { ...x.produits[i], promo: prix }; }); faire(`lent-${lent.id}`, 'Promotion publiée en boutique et en caisse'); }}>Publier la promotion</button></>) });
    } });
    const attente = d.commandes.filter((c) => c.statut === 'en attente' && (!filtre.boutique || c.boutique === filtre.boutique));
    if (attente.length) out.push({ id: 'attente', Icone: Clock, ton: 'bleu', type: 'Commandes en attente', titre: `${attente.length} commande(s) à préparer`, detail: `${fcfa(ca(attente))} à honorer.`, action: 'Marquer prêtes', faire: () =>
      setModale({ titre: 'Commandes à préparer', contenu: (<><ul className="max-h-60 divide-y divide-ligne overflow-y-auto text-sm">{attente.map((c) => <li key={c.id} className="flex justify-between py-2"><span>{c.id}, {c.client} ({c.reception})</span><b className="nombre">{fcfa(c.total)}</b></li>)}</ul>
        <button className="btn-primaire mt-4 w-full" onClick={() => { attente.forEach((c) => store.statut(c.id, 'prête')); faire('attente', 'Commandes marquées prêtes'); }}>Marquer les {attente.length} commandes prêtes</button></>) }) });
    const dues = d.achats.filter((a) => a.statut === 'reçu' && !a.payee);
    if (dues.length) { const total = dues.reduce((s, a) => s + a.cout, 0), retard = dues.filter((a) => a.echeance < maintenant).length;
      out.push({ id: 'factures', Icone: FileWarning, ton: retard ? 'negatif' : 'or', type: 'Factures fournisseurs', titre: `${fcfa(total)} à régler`, detail: `${dues.length} facture(s), dont ${retard} échue(s).`, action: 'Régler', faire: () =>
        setModale({ titre: 'Factures à régler', contenu: (<><ul className="max-h-60 divide-y divide-ligne overflow-y-auto text-sm">{dues.map((a) => <li key={a.id} className="flex justify-between gap-3 py-2"><span>{FOURNISSEURS.find((f) => f.id === a.fournisseur)!.nom}<br /><span className="text-xs text-gris">{a.id}, échéance {dateCourte(a.echeance)}</span></span><b className="nombre">{fcfa(a.cout)}</b></li>)}</ul>
          <button className="btn-primaire mt-4 w-full" onClick={() => { store.maj((x) => { x.achats = x.achats.map((a) => (dues.some((q) => q.id === a.id) ? { ...a, payee: true } : a)); }); faire('factures', 'Paiements enregistrés'); }}>Enregistrer le paiement de {fcfa(total)}</button></>) }) }); }
    const inhabituelle = d.depenses.filter((x) => x.date > maintenant - 30 * jourMs && !x.verifiee && (!filtre.boutique || x.boutique === filtre.boutique)).map((x) => {
      const ref = d.depenses.filter((y) => y.categorie === x.categorie && y.boutique === x.boutique && y.id !== x.id).map((y) => y.montant);
      const m = ref.reduce((a, c) => a + c, 0) / (ref.length || 1), e = Math.sqrt(ref.reduce((a, c) => a + (c - m) ** 2, 0) / (ref.length || 1));
      return { x, m, z: e ? (x.montant - m) / e : 0 };
    }).filter((q) => q.z > 3).sort((a, c) => c.z - a.z)[0];
    if (inhabituelle) out.push({ id: `dep-${inhabituelle.x.id}`, Icone: Flame, ton: 'negatif', type: 'Dépense inhabituelle', titre: inhabituelle.x.libelle, detail: `${fcfa(inhabituelle.x.montant)} contre ${fcfa(inhabituelle.m)} en moyenne.`, action: 'Vérifier', faire: () =>
      setModale({ titre: 'Vérifier la dépense', contenu: (<><p className="text-sm">{inhabituelle.x.libelle}, {inhabituelle.x.categorie}, {inhabituelle.x.boutique}, le {dateCourte(inhabituelle.x.date)} : <b>{fcfa(inhabituelle.x.montant)}</b>.</p>
        <button className="btn-primaire mt-4 w-full" onClick={() => { store.maj((x) => { x.depenses = x.depenses.map((y) => (y.id === inhabituelle.x.id ? { ...y, verifiee: true } : y)); }); faire(`dep-${inhabituelle.x.id}`, 'Dépense marquée comme vérifiée'); }}>Marquer comme vérifiée</button></>) }) });
    const pack = optimiserPacks(entre(d.commandes, maintenant - 180 * jourMs, maintenant).map((c) => c.lignes.map((l) => l.produitId)), d.produits, { remise: 0.08, margeMin: 0.3, hausse: 0.2, jours: 180 })[0];
    if (pack) out.push({ id: 'opport', Icone: Lightbulb, ton: 'positif', type: 'Opportunité', titre: pack.nom, detail: `Achetés ensemble ${nf(pack.lift, 1)} fois plus souvent que le hasard.`, action: 'Étudier le pack', faire: () => allerOptimizer('packs') });
    const baisse = perf.filter((p) => p.venduAvant >= 8 && p.vendu < p.venduAvant * 0.75).sort((a, c) => a.vendu / a.venduAvant - c.vendu / c.venduAvant)[0];
    if (baisse) out.push({ id: `baisse-${baisse.id}`, Icone: TrendingDown, ton: 'or', type: 'Baisse de performance', titre: baisse.nom, detail: `${baisse.vendu} vendus contre ${baisse.venduAvant} la période précédente.`, action: 'Analyser le prix', faire: () => allerOptimizer('prix') });
    return out.filter((a) => !traitees.includes(a.id));
  }, [d, perf, filtre, traitees, maintenant]); // eslint-disable-line react-hooks/exhaustive-deps

  const activite = useMemo(() => {
    const bq = (x: string) => !filtre.boutique || x === filtre.boutique;
    const nom = (id: string) => d.produits.find((p) => p.id === id)!.nom;
    return [
      ...d.commandes.slice(-40).filter((c) => bq(c.boutique)).map((c) => ({ t: c.date, Icone: c.canal === 'physique' ? Store : ShoppingBag, titre: c.canal === 'physique' ? 'Vente enregistrée' : 'Commande reçue', detail: `${c.id}, ${c.client}`, montant: fcfa(c.total) })),
      ...d.commandes.slice(-12).filter((c) => bq(c.boutique) && c.paiement !== 'À la réception').slice(-3).map((c) => ({ t: c.date + 1, Icone: CreditCard, titre: 'Paiement confirmé', detail: `${c.id}, ${c.paiement}`, montant: fcfa(c.total) })),
      ...d.achats.filter((a) => a.statut === 'reçu').slice(-3).map((a) => ({ t: a.date + FOURNISSEURS.find((f) => f.id === a.fournisseur)!.delai * jourMs, Icone: Truck, titre: 'Réception fournisseur', detail: `${a.qte} × ${nom(a.produitId)}`, montant: fcfa(a.cout) })),
      ...d.achats.filter((a) => a.statut === 'commandé').slice(-3).map((a) => ({ t: a.date, Icone: PackageCheck, titre: 'Commande fournisseur', detail: `${a.qte} × ${nom(a.produitId)}`, montant: fcfa(a.cout) })),
      ...d.commandes.slice(-2).map((c) => ({ t: c.date - 1, Icone: ArrowLeftRight, titre: 'Mouvement de stock', detail: `Sortie ${c.lignes.map((l) => `${l.qte} × ${nom(l.produitId)}`).join(', ')}`, montant: '' })),
      ...d.retours.filter((r) => bq(r.boutique)).slice(-3).map((r) => ({ t: r.date, Icone: RotateCcw, titre: 'Retour client', detail: `${r.commandeId}, ${r.motif}`, montant: '' })),
    ].sort((a, z) => z.t - a.t).slice(0, 9);
  }, [d, filtre.boutique]);

  const lignes = perf.filter((p) => (!type || p.type === type) && `${p.nom} ${p.ref} ${p.categorie}`.toLowerCase().includes(recherche.toLowerCase()));
  const barres = (donnees: readonly (readonly [string, typeof periode])[], titre: string) => (
    <div>
      <p className="mb-1 text-xs font-bold text-gris">{titre}</p>
      <ResponsiveContainer width="100%" height={donnees.length * 36}>
        <BarChart layout="vertical" data={donnees.map(([nom, l]) => ({ nom, v: Math.round(ca(l)), n: l.length }))} margin={{ left: 0, right: 52 }}>
          <XAxis type="number" hide /><YAxis type="category" dataKey="nom" width={84} {...axe} />
          <Tooltip content={<Infobulle />} cursor={{ fill: 'var(--grille)', opacity: 0.5 }} />
          <Bar dataKey="v" name="Chiffre d'affaires" fill="var(--s2)" radius={[0, 4, 4, 0]} barSize={16} isAnimationActive={false}>
            <LabelList dataKey="v" position="right" formatter={(v: number) => court(v)} style={{ fill: 'var(--axe)', fontSize: 11 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">{kpis.map((k) => <CarteKpi key={k.cle} k={k} Icone={ICONES[k.cle as keyof typeof ICONES]} />)}</div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Carte className="xl:col-span-2" titre="Évolution du chiffre d'affaires" sous="En FCFA, comparé à la période équivalente"
          action={<Segments nom="Granularité" valeur={gran} changer={setGran} options={[['jour', 'Jour'], ['semaine', 'Semaine'], ['mois', 'Mois'], ['annee', 'Année']]} />}>
          <Legende items={[[courbe.courant, 'var(--s1)'], [courbe.avant, 'var(--axe)', true]]} />
          <ResponsiveContainer width="100%" height={270}>
            <LineChart data={courbe.data} margin={{ left: -8, right: 8, top: 4 }}>
              <CartesianGrid stroke="var(--grille)" vertical={false} /><XAxis dataKey="x" {...axe} minTickGap={20} /><YAxis {...axe} tickFormatter={court} width={56} />
              <Tooltip content={<Infobulle />} cursor={{ stroke: 'var(--axe)' }} />
              <Line dataKey="avant" name={courbe.avant} stroke="var(--axe)" strokeDasharray="4 4" strokeWidth={1.5} dot={false} isAnimationActive={false} />
              <Line dataKey="courant" name={courbe.courant} stroke="var(--s1)" strokeWidth={2.25} dot={false} activeDot={{ r: 5 }} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </Carte>
        <Carte titre="Répartition des ventes" sous="Part du chiffre d'affaires, remises déduites">
          {!totalRep ? <Vide titre="Aucune vente">Aucune vente sur la période.</Vide> : (<>
            <div className="relative h-48">
              <ResponsiveContainer><PieChart><Pie data={repartition} dataKey="v" nameKey="nom" innerRadius={62} outerRadius={86} stroke="rgb(var(--carte))" strokeWidth={2} isAnimationActive={false}>
                {repartition.map((r) => <Cell key={r.nom} fill={r.couleur} />)}</Pie><Tooltip content={<Infobulle />} /></PieChart></ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><span className="nombre font-titre text-2xl">{court(totalRep)}</span><span className="text-[11px] text-gris">FCFA</span></div>
            </div>
            <ul className="mt-3 space-y-2 text-sm">{repartition.map((r) => <li key={r.nom} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: r.couleur }} />{r.nom}<span className="nombre ml-auto text-gris">{court(r.v)}</span><b className="nombre w-14 text-right">{pct(r.v / totalRep)}</b></li>)}</ul>
          </>)}
        </Carte>
        <Carte titre="Performance commerciale" sous="Deux lectures de la même période : où la vente est faite, comment elle est remise">
          <div className="space-y-4">{barres(canaux, 'Canal de vente')}{barres(receptions, 'Mode de réception')}</div>
        </Carte>
        <Carte className="xl:col-span-2" titre="Évolution des marges" sous="Marge brute en FCFA et taux de marge, sur deux échelles séparées">
          <div className="grid gap-4 md:grid-cols-2">
            <div><p className="mb-1 text-xs font-bold text-gris">Marge brute</p>
              <ResponsiveContainer width="100%" height={190}><ComposedChart data={marges} margin={{ left: -8 }}><CartesianGrid stroke="var(--grille)" vertical={false} /><XAxis dataKey="x" {...axe} minTickGap={20} /><YAxis {...axe} tickFormatter={court} width={56} /><Tooltip content={<Infobulle />} />
                <Area dataKey="marge" name="Marge brute" stroke="var(--s2)" strokeWidth={2} fill="var(--s2)" fillOpacity={0.1} isAnimationActive={false} /></ComposedChart></ResponsiveContainer></div>
            <div><p className="mb-1 text-xs font-bold text-gris">Taux de marge</p>
              <ResponsiveContainer width="100%" height={190}><LineChart data={marges} margin={{ left: -16 }}><CartesianGrid stroke="var(--grille)" vertical={false} /><XAxis dataKey="x" {...axe} minTickGap={20} /><YAxis {...axe} domain={['dataMin - 3', 'dataMax + 3']} tickFormatter={(v) => `${Math.round(v)} %`} width={52} /><Tooltip content={<Infobulle argent={false} suffixe=" %" />} />
                <Line dataKey="taux" name="Taux" stroke="var(--s1)" strokeWidth={2} dot={marges.length < 8} isAnimationActive={false} /></LineChart></ResponsiveContainer></div>
          </div>
        </Carte>
      </div>

      <div id="produits"><Carte titre="Performance des produits" sous="Quantités, revenus et marges sur la période choisie. Cliquez sur une ligne pour le détail."
        action={<div className="flex flex-wrap gap-2"><ChampRecherche valeur={recherche} changer={setRecherche} texte="Rechercher un produit" /><Selecteur nom="Catégorie" valeur={type} changer={setType} options={[['', 'Toutes les catégories'], ...TYPES.map((t) => [t, t] as [string, string])]} /></div>}>
        <Tableau<Perf> lignes={lignes} id={(p) => p.id} tri={['revenu', -1]} clic={(p) => ouvrirProduit(p.id)} colonnes={[
          { cle: 'nom', titre: 'Produit', valeur: (p) => p.nom, rendu: (p) => <span className="flex min-w-[210px] items-center gap-3"><Visuel p={p} className="h-12 w-10 shrink-0 rounded-md" /><span><b className="block font-semibold">{p.nom}</b><span className="text-xs text-gris">{p.ref}</span></span></span> },
          { cle: 'cat', titre: 'Catégorie', valeur: (p) => p.categorie, rendu: (p) => <span className="text-gris">{p.categorie}</span> },
          { cle: 'prix', titre: 'Prix de vente', droite: true, valeur: (p) => p.promo ?? p.prix, rendu: (p) => nf(p.promo ?? p.prix) },
          { cle: 'cout', titre: "Coût d'achat", droite: true, valeur: (p) => p.cout, rendu: (p) => nf(p.cout) },
          { cle: 'vendu', titre: 'Qté vendue', droite: true, valeur: (p) => p.vendu, rendu: (p) => nf(p.vendu) },
          { cle: 'revenu', titre: "Chiffre d'affaires", droite: true, valeur: (p) => p.revenu, rendu: (p) => <b>{nf(p.revenu)}</b> },
          { cle: 'marge', titre: 'Marge', droite: true, valeur: (p) => p.margeTotale, rendu: (p) => <>{nf(p.margeTotale)}<span className="block text-[11px] text-positif">{p.revenu ? pct(p.margeTotale / p.revenu, 0) : '—'}</span></> },
          { cle: 'stock', titre: 'Stock', droite: true, valeur: (p) => p.stock, rendu: (p) => <Badge ton={p.stock === 0 ? 'negatif' : p.stock <= p.seuil ? 'or' : 'neutre'}>{p.stock === 0 ? 'Rupture' : p.stock}</Badge> },
        ]} />
        <p className="mt-2 text-[11px] text-gris">Montants en FCFA.</p>
      </Carte></div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Carte className="xl:col-span-2" titre="Alertes et décisions" sous={`${alertes.length} point(s) à traiter`}>
          {!alertes.length ? <Vide titre="Tout est à jour">Aucune alerte pour le moment.</Vide> : (
            <div className="grid gap-3 md:grid-cols-2">{alertes.map((a) => (
              <article key={a.id} className="apparait flex flex-col rounded-lg border border-ligne p-3.5">
                <Badge ton={a.ton}><a.Icone size={12} />{a.type}</Badge>
                <p className="mt-2 font-bold">{a.titre}</p><p className="text-sm text-gris">{a.detail}</p>
                <button onClick={a.faire} className="btn-contour btn-petit mt-3 self-start">{a.action}</button>
              </article>))}</div>
          )}
        </Carte>
        <Carte titre="Activité récente">
          <ol className="relative space-y-3 before:absolute before:bottom-2 before:left-[15px] before:top-2 before:w-px before:bg-ligne">{activite.map((a, i) => (
            <li key={i} className="relative flex gap-3"><span className="z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-ligne bg-carte text-or"><a.Icone size={14} /></span>
              <span className="min-w-0 flex-1 text-sm"><b className="block font-semibold">{a.titre}</b><span className="block truncate text-xs text-gris">{a.detail}</span><span className="text-[11px] text-gris">{dateHeure(a.t)}</span></span>
              <span className="nombre text-xs font-bold">{a.montant}</span></li>))}</ol>
        </Carte>
      </div>
      {modale && <Modale titre={modale.titre} fermer={() => setModale(null)}>{modale.contenu}</Modale>}
    </div>
  );
}
