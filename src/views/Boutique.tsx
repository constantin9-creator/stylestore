// Boutique en ligne : un univers éditorial, distinct des écrans de gestion.
import { useMemo, useState } from 'react';
import { ArrowLeft, Check, Minus, Plus, Ruler, ShoppingBag, ZoomIn, Camera, Search } from 'lucide-react';
import { useStore } from '../lib/store';
import { COULEURS, Produit, TYPES, Commande } from '../lib/data';
import { performances } from '../lib/metrics';
import { fcfa } from '../lib/format';
import { Modale, Vide } from '../ui';
import Visuel from '../ui/Visuel';
import { stockVariante } from './Vendeur';

interface Art { cle: string; p: Produit; taille: string; couleur: string; qte: number }
type Page = { v: 'accueil' } | { v: 'catalogue'; type: string; promo?: boolean } | { v: 'produit'; id: string } | { v: 'panier' } | { v: 'confirmation'; c: Commande };
const FRAIS = 2000;

export default function Boutique({ nom = '' }: { nom?: string }) {
  const { d, packs, vendre, notifier } = useStore();
  const [page, setPage] = useState<Page>({ v: 'accueil' });
  const [panier, setPanier] = useState<Art[]>([]);
  const [vus, setVus] = useState<string[]>([]);
  const [texte, setTexte] = useState('');
  const aller = (p: Page) => { setPage(p); if (p.v === 'produit') setVus((x) => [p.id, ...x.filter((i) => i !== p.id)].slice(0, 4)); window.scrollTo({ top: 0 }); };
  const meilleurs = useMemo(() => performances(d, { jours: 30, boutique: '' }).sort((a, b) => b.vendu - a.vendu).slice(0, 4), [d]);
  const prix = (p: Produit) => p.promo ?? p.prix;
  const ajouter = (p: Produit, taille: string, couleur: string, qte: number) => {
    const cle = `${p.id}|${taille}|${couleur}`, deja = panier.find((a) => a.cle === cle)?.qte ?? 0;
    const q = Math.min(qte, stockVariante(p, taille, couleur) - deja);
    if (q <= 0) return notifier('Plus de stock pour cette taille et cette couleur');
    setPanier((l) => (deja ? l.map((a) => (a.cle === cle ? { ...a, qte: a.qte + q } : a)) : [...l, { cle, p, taille, couleur, qte: q }]));
    notifier(q < qte ? `Seulement ${q} ajouté(s), stock limité` : 'Ajouté au panier');
  };
  const nb = panier.reduce((s, a) => s + a.qte, 0);

  const carte = (p: Produit) => (
    <article key={p.id} className="group">
      <button onClick={() => aller({ v: 'produit', id: p.id })} className="block w-full text-left">
        <div className="overflow-hidden"><Visuel p={p} className="aspect-[4/5] w-full transition-transform duration-500 group-hover:scale-[1.04]" /></div>
        <h3 className="mt-3 font-titre text-lg leading-tight">{p.nom}</h3>
        <p className="mt-1 text-sm">{p.promo ? <><b className="text-negatif">{fcfa(p.promo)}</b> <s className="text-gris">{fcfa(p.prix)}</s></> : <b>{fcfa(p.prix)}</b>}</p>
        <p className="mt-1.5 flex items-center justify-between gap-2 text-xs text-gris"><span className="flex gap-1.5">{p.couleurs.map((c) => <span key={c} title={c} className="h-3.5 w-3.5 rounded-full border border-ligne" style={{ background: COULEURS[c] }} />)}</span>
          <span>{p.stock === 0 ? 'Épuisé' : p.stock <= p.seuil ? 'Dernières pièces' : 'Disponible'}</span></p>
        <span className="mt-2 inline-block border-b border-champagne pb-0.5 text-sm font-semibold">Voir l'article</span>
      </button>
    </article>
  );
  const rayon = (titre: string, liste: Produit[]) => liste.length > 0 && (
    <section className="mt-14"><h2 className="mb-5 font-titre text-3xl">{titre}</h2><div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">{liste.map(carte)}</div></section>
  );

  const nouveautes = d.produits.filter((p) => p.nouveau);
  const promos = d.produits.filter((p) => p.promo);
  // Recommandations : articles le plus souvent achetés avec ceux déjà consultés.
  const recommandes = useMemo(() => {
    const base = vus.length ? vus : meilleurs.slice(0, 2).map((p) => p.id);
    const score = new Map<string, number>();
    d.commandes.slice(-2500).forEach((c) => { const ids = c.lignes.map((l) => l.produitId); if (ids.some((i) => base.includes(i))) ids.forEach((i) => !base.includes(i) && score.set(i, (score.get(i) ?? 0) + 1)); });
    return [...score].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id]) => d.produits.find((p) => p.id === id)!);
  }, [d, vus, meilleurs]);

  return (
    <div className="mx-auto max-w-6xl">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-ligne pb-4">
        <button onClick={() => aller({ v: 'accueil' })} className="font-titre text-3xl tracking-tight">StyleStore</button>
        <nav className="order-3 flex w-full gap-5 overflow-x-auto text-sm font-semibold sm:order-none sm:w-auto">
          {TYPES.map((t) => <button key={t} onClick={() => aller({ v: 'catalogue', type: t })} className="hover:text-or">{t}</button>)}
          <button onClick={() => aller({ v: 'catalogue', type: '', promo: true })} className="text-negatif">Offres</button>
        </nav>
        <div className="flex items-center gap-2">
          <label className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gris" /><input className="champ !w-36 !rounded-full !pl-9 sm:!w-48" placeholder="Rechercher" aria-label="Rechercher un article" value={texte} onChange={(e) => { setTexte(e.target.value); if (page.v !== 'catalogue' || page.type || page.promo) setPage({ v: 'catalogue', type: '' }); }} /></label>
          <button onClick={() => aller({ v: 'panier' })} aria-label={`Panier, ${nb} article(s)`} className="btn-primaire !rounded-full"><ShoppingBag size={16} />{nb}</button>
        </div>
      </header>

      {page.v === 'accueil' && (<>
        <section className="grid overflow-hidden bg-noir text-white md:grid-cols-2">
          <div className="flex flex-col justify-center p-7 sm:p-12">
            <h1 className="font-titre text-5xl leading-[1.02] sm:text-6xl">La saison des fêtes, en matières vraies</h1>
            <p className="mt-4 max-w-sm text-white/70">Lin, indigo et cuir. Livraison à Lomé ou retrait en boutique.</p>
            <button onClick={() => aller({ v: 'catalogue', type: 'Vêtements' })} className="btn-or mt-7 !h-12 self-start !rounded-none !px-8">Découvrir la collection</button>
          </div>
          <div className="grid grid-cols-2">{nouveautes.slice(0, 2).map((p) => <button key={p.id} onClick={() => aller({ v: 'produit', id: p.id })} aria-label={p.nom}><Visuel p={p} className="h-full min-h-[260px] w-full" /></button>)}</div>
        </section>
        <section className="mt-6 grid gap-3 sm:grid-cols-3">{TYPES.map((t) => { const p = d.produits.find((x) => x.type === t)!; return (
          <button key={t} onClick={() => aller({ v: 'catalogue', type: t })} className="relative overflow-hidden text-left"><Visuel p={p} className="aspect-[16/9] w-full sm:aspect-[4/3]" /><span className="absolute bottom-0 left-0 bg-fond py-2 pr-6 font-titre text-2xl">{t}</span></button>); })}</section>
        {rayon('Nouvelles collections', nouveautes)}
        {rayon('Les plus vendus ce mois-ci', meilleurs)}
        {packs.length > 0 && <section className="mt-14"><h2 className="mb-5 font-titre text-3xl">Nos ensembles</h2><div className="grid gap-4 md:grid-cols-2">{packs.map((k) => (
          <article key={k.id} className="flex border border-ligne bg-carte">{k.ids.map((i) => <Visuel key={i} p={d.produits.find((p) => p.id === i)!} className="w-24 sm:w-32" />)}<div className="p-4"><h3 className="font-titre text-lg">{k.nom}</h3><p className="mt-1 text-sm"><b>{fcfa(k.prix)}</b> <s className="text-gris">{fcfa(k.prixNormal)}</s></p>
            <button className="btn-contour btn-petit mt-3" onClick={() => { const taux = k.prix / k.prixNormal; k.ids.forEach((i) => { const p = d.produits.find((x) => x.id === i)!; let t = '', c = ''; for (const tt of p.tailles) for (const cc of p.couleurs) if (!t && stockVariante(p, tt, cc) > 0) { t = tt; c = cc; } if (t) ajouter({ ...p, promo: Math.round((prix(p) * taux) / 100) * 100 }, t, c, 1); }); aller({ v: 'panier' }); }}>Ajouter l'ensemble</button></div></article>))}</div></section>}
        {rayon('Offres du moment', promos)}
        {rayon('Recommandés pour vous', recommandes)}
        {rayon('Vus récemment', vus.map((i) => d.produits.find((p) => p.id === i)!))}
      </>)}

      {page.v === 'catalogue' && (() => {
        const l = d.produits.filter((p) => (!page.type || p.type === page.type) && (!page.promo || p.promo) && p.nom.toLowerCase().includes(texte.toLowerCase()));
        return (<>
          <h1 className="mb-6 font-titre text-4xl">{page.promo ? 'Offres du moment' : page.type || 'Tous les articles'}</h1>
          {l.length ? <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">{l.map(carte)}</div> : <Vide titre="Aucun article">Essayez un autre mot.</Vide>}
        </>);
      })()}

      {page.v === 'produit' && <Fiche key={page.id} id={page.id} ajouter={ajouter} aller={aller} carte={carte} />}
      {page.v === 'panier' && <Panier nom={nom} panier={panier} setPanier={setPanier} retour={() => aller({ v: 'accueil' })} commander={(o) => {
        const c = vendre({ boutique: 'Lomé Centre', canal: 'en ligne', reception: o.reception, paiement: o.paiement, client: o.nom, remise: 0, frais: o.reception === 'livraison' ? FRAIS : 0,
          lignes: panier.map((a) => ({ produitId: a.p.id, taille: a.taille, couleur: a.couleur, qte: a.qte, prix: prix(a.p), cout: a.p.cout })) });
        setPanier([]); aller({ v: 'confirmation', c });
      }} />}
      {page.v === 'confirmation' && (
        <div className="mx-auto max-w-md py-12 text-center"><span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-champagne text-noir"><Check /></span>
          <h1 className="mt-4 font-titre text-4xl">Commande confirmée</h1><p className="mt-2 text-gris">Référence {page.c.id}, {fcfa(page.c.total)}. {page.c.reception === 'livraison' ? 'Nous vous appelons avant la livraison.' : 'Nous vous prévenons dès qu’elle est prête en boutique.'}</p>
          <button className="btn-primaire mt-6" onClick={() => aller({ v: 'accueil' })}>Retour à la boutique</button></div>
      )}
    </div>
  );
}

function Fiche({ id, ajouter, aller, carte }: { id: string; ajouter: (p: Produit, t: string, c: string, q: number) => void; aller: (p: Page) => void; carte: (p: Produit) => JSX.Element }) {
  const { d, maj, notifier } = useStore();
  const p = d.produits.find((x) => x.id === id)!;
  const [couleur, setCouleur] = useState(p.couleurs[0]);
  const [taille, setTaille] = useState('');
  const [qte, setQte] = useState(1);
  const [vue, setVue] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [guide, setGuide] = useState(false);
  const dispo = taille ? stockVariante(p, taille, couleur) : p.stock;
  const complements = useMemo(() => {
    const s = new Map<string, number>();
    d.commandes.slice(-3000).forEach((c) => { const ids = c.lignes.map((l) => l.produitId); if (ids.includes(id)) ids.forEach((i) => i !== id && s.set(i, (s.get(i) ?? 0) + 1)); });
    return [...s].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([i]) => d.produits.find((x) => x.id === i)!);
  }, [d, id]);
  const photo = (f?: File) => { if (!f) return; const r = new FileReader(); r.onload = () => { maj((x) => { const i = x.produits.findIndex((q) => q.id === id); x.produits[i] = { ...x.produits[i], photo: String(r.result) }; }); notifier('Photo appliquée pour cette session'); }; r.readAsDataURL(f); };
  const chaussure = p.type === 'Chaussures';

  return (<>
    <button onClick={() => aller({ v: 'catalogue', type: p.type })} className="mb-4 flex items-center gap-1 text-sm text-gris"><ArrowLeft size={15} />{p.type}</button>
    <div className="grid gap-8 md:grid-cols-2">
      <div>
        <button onClick={() => setZoom(true)} className="relative block w-full" aria-label="Agrandir la photo"><Visuel p={p} couleur={couleur} vue={vue} className="aspect-[4/5] w-full" /><span className="absolute bottom-3 right-3 rounded-full bg-white p-2 text-noir"><ZoomIn size={17} /></span></button>
        <div className="mt-2 grid grid-cols-4 gap-2">{[0, 1, 2].map((v) => <button key={v} onClick={() => setVue(v)} aria-label={['Face', 'Profil', 'Détail'][v]} className={`border-2 ${vue === v ? 'border-champagne' : 'border-transparent'}`}><Visuel p={p} couleur={couleur} vue={v} className="aspect-square w-full" /></button>)}
          <label className="flex cursor-pointer flex-col items-center justify-center gap-1 border border-dashed border-ligne p-1 text-center text-[11px] text-gris"><Camera size={16} />Essayer votre photo<input type="file" accept="image/*" className="sr-only" onChange={(e) => photo(e.target.files?.[0])} /></label></div>
      </div>
      <div>
        <h1 className="font-titre text-4xl leading-tight">{p.nom}</h1><p className="mt-1 text-xs text-gris">Réf. {p.ref}</p>
        <p className="mt-4 text-2xl">{p.promo ? <><b className="text-negatif">{fcfa(p.promo)}</b> <s className="text-base text-gris">{fcfa(p.prix)}</s></> : <b>{fcfa(p.prix)}</b>}</p>
        <p className="mt-6 text-sm font-semibold">Couleur : {couleur}</p>
        <div className="mt-2 flex gap-3">{p.couleurs.map((c) => <button key={c} aria-label={c} aria-pressed={c === couleur} onClick={() => setCouleur(c)} className={`h-9 w-9 rounded-full border border-ligne ${c === couleur ? 'ring-2 ring-champagne ring-offset-2 ring-offset-fond' : ''}`} style={{ background: COULEURS[c] }} />)}</div>
        <div className="mt-6 flex items-center justify-between"><p className="text-sm font-semibold">{chaussure ? 'Pointure' : 'Taille'}</p><button onClick={() => setGuide(true)} className="flex items-center gap-1 text-xs underline"><Ruler size={13} />Guide des tailles</button></div>
        <div className="mt-2 flex flex-wrap gap-2">{p.tailles.map((t) => <button key={t} disabled={!stockVariante(p, t, couleur)} aria-pressed={t === taille} onClick={() => { setTaille(t); setQte(1); }} className={`h-11 min-w-[44px] border px-3 text-sm font-semibold disabled:line-through disabled:opacity-35 ${t === taille ? 'border-texte bg-texte text-inverse' : 'border-ligne bg-carte'}`}>{t}</button>)}</div>
        <p className="mt-3 text-sm text-gris">{!taille ? `${p.stock} pièces toutes tailles confondues` : dispo ? `${dispo} disponible(s) en ${taille}` : 'Épuisé dans cette taille'}</p>
        <div className="mt-5 flex gap-3">
          <div className="flex items-center border border-ligne bg-carte"><button aria-label="Moins" className="h-12 w-11" onClick={() => setQte(Math.max(1, qte - 1))}><Minus size={14} className="mx-auto" /></button><b className="w-7 text-center">{qte}</b><button aria-label="Plus" className="h-12 w-11" onClick={() => setQte(Math.min(dispo, qte + 1))}><Plus size={14} className="mx-auto" /></button></div>
          <button className="btn-primaire !h-12 flex-1 !rounded-none" disabled={!taille || !dispo} onClick={() => ajouter(p, taille, couleur, qte)}>{taille ? 'Ajouter au panier' : 'Choisissez une taille'}</button>
        </div>
        <h2 className="mt-8 font-titre text-xl">Description</h2><p className="mt-1 text-sm leading-relaxed text-gris">{p.description}</p>
      </div>
    </div>
    {complements.length > 0 && <section className="mt-14"><h2 className="mb-5 font-titre text-3xl">Souvent portés avec</h2><div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">{complements.map(carte)}</div></section>}
    {zoom && <Modale titre={p.nom} fermer={() => setZoom(false)} large><ZoomImage p={p} couleur={couleur} vue={vue} /></Modale>}
    {guide && <Modale titre="Guide des tailles" fermer={() => setGuide(false)}>
      <p className="mb-3 text-sm text-gris">Repères indicatifs, à remplacer par les mesures de vos fournisseurs.</p>
      <table className="nombre w-full text-sm"><thead><tr className="border-b border-ligne text-left text-gris"><th className="py-2">{chaussure ? 'Pointure' : 'Taille'}</th><th>{chaussure ? 'Longueur du pied' : 'Tour de poitrine / taille'}</th></tr></thead>
        <tbody>{(chaussure ? ['36', '38', '40', '42', '44'] : ['S', 'M', 'L', 'XL', 'XXL']).map((t, i) => <tr key={t} className="border-b border-ligne/60"><td className="py-2 font-bold">{t}</td><td>{chaussure ? `${23 + i * 1.3 | 0} à ${24.3 + i * 1.3 | 0} cm` : `${88 + i * 6} à ${93 + i * 6} cm`}</td></tr>)}</tbody></table>
    </Modale>}
  </>);
}

function ZoomImage({ p, couleur, vue }: { p: Produit; couleur: string; vue: number }) {
  const [o, setO] = useState('50% 50%');
  return <div className="overflow-hidden" onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setO(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`); }}>
    <div style={{ transform: 'scale(2)', transformOrigin: o }}><Visuel p={p} couleur={couleur} vue={vue} className="aspect-square w-full" /></div></div>;
}

function Panier({ nom, panier, setPanier, commander, retour }: { nom: string; panier: Art[]; setPanier: (f: (l: Art[]) => Art[]) => void; retour: () => void; commander: (o: { nom: string; reception: 'retrait' | 'livraison'; paiement: string }) => void }) {
  const [reception, setReception] = useState<'retrait' | 'livraison'>('livraison');
  const [paiement, setPaiement] = useState('À la réception');
  const [f, setF] = useState({ nom, tel: '', adresse: '' });
  const sous = panier.reduce((s, a) => s + (a.p.promo ?? a.p.prix) * a.qte, 0), frais = reception === 'livraison' ? FRAIS : 0;
  if (!panier.length) return <div className="py-10"><Vide titre="Votre panier est vide">Choisissez un article pour commencer.</Vide><div className="text-center"><button className="btn-primaire" onClick={retour}>Voir la boutique</button></div></div>;
  const choix = (actif: boolean) => `border p-4 text-left text-sm ${actif ? 'border-champagne bg-champagne/10' : 'border-ligne bg-carte'}`;
  return (
    <form className="grid gap-8 lg:grid-cols-[1fr_340px]" onSubmit={(e) => { e.preventDefault(); commander({ nom: f.nom, reception, paiement }); }}>
      <div>
        <h1 className="mb-4 font-titre text-4xl">Votre commande</h1>
        <ul className="divide-y divide-ligne border-y border-ligne">{panier.map((a) => (
          <li key={a.cle} className="flex gap-4 py-4"><Visuel p={a.p} couleur={a.couleur} className="h-24 w-20" />
            <div className="flex-1"><p className="font-titre text-lg">{a.p.nom}</p><p className="text-xs text-gris">{a.taille}, {a.couleur}</p>
              <div className="mt-2 flex items-center gap-2"><button type="button" aria-label="Moins" className="btn-contour btn-petit !w-8 !px-0" onClick={() => setPanier((l) => l.flatMap((x) => (x.cle !== a.cle ? [x] : x.qte > 1 ? [{ ...x, qte: x.qte - 1 }] : [])))}><Minus size={13} /></button><b>{a.qte}</b>
                <button type="button" aria-label="Plus" className="btn-contour btn-petit !w-8 !px-0" disabled={a.qte >= stockVariante(a.p, a.taille, a.couleur)} onClick={() => setPanier((l) => l.map((x) => (x.cle === a.cle ? { ...x, qte: x.qte + 1 } : x)))}><Plus size={13} /></button>
                <button type="button" className="ml-2 text-xs text-gris underline" onClick={() => setPanier((l) => l.filter((x) => x.cle !== a.cle))}>Retirer</button></div></div>
            <b className="nombre">{fcfa((a.p.promo ?? a.p.prix) * a.qte)}</b></li>))}</ul>
        <h2 className="mb-2 mt-8 font-titre text-2xl">Mode de réception</h2>
        <div className="grid gap-3 sm:grid-cols-2">{([['livraison', 'Livraison à domicile', fcfa(FRAIS)], ['retrait', 'Retrait en boutique', 'Gratuit, Lomé Centre']] as const).map(([v, n, s]) => <button type="button" key={v} aria-pressed={reception === v} onClick={() => setReception(v)} className={choix(reception === v)}><b className="block">{n}</b><span className="text-gris">{s}</span></button>)}</div>
        <h2 className="mb-2 mt-8 font-titre text-2xl">Vos coordonnées</h2>
        <div className="grid gap-3 sm:grid-cols-2"><input required className="champ" placeholder="Nom complet" aria-label="Nom complet" value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} /><input required type="tel" className="champ" placeholder="Téléphone" aria-label="Téléphone" value={f.tel} onChange={(e) => setF({ ...f, tel: e.target.value })} />
          {reception === 'livraison' && <input required className="champ sm:col-span-2" placeholder="Adresse : quartier et repères" aria-label="Adresse" value={f.adresse} onChange={(e) => setF({ ...f, adresse: e.target.value })} />}</div>
        <h2 className="mb-2 mt-8 font-titre text-2xl">Paiement</h2>
        <div className="grid gap-3 sm:grid-cols-2">{[['À la réception', 'Espèces ou Mobile Money'], ['Mobile Money', 'Simulé dans cette maquette']].map(([v, s]) => <button type="button" key={v} aria-pressed={paiement === v} onClick={() => setPaiement(v)} className={choix(paiement === v)}><b className="block">{v}</b><span className="text-gris">{s}</span></button>)}</div>
      </div>
      <aside className="h-fit border border-ligne bg-carte p-5 lg:sticky lg:top-20">
        <h2 className="font-titre text-2xl">Récapitulatif</h2>
        <dl className="nombre mt-3 space-y-2 text-sm"><div className="flex justify-between"><dt>Articles</dt><dd>{fcfa(sous)}</dd></div><div className="flex justify-between"><dt>Livraison</dt><dd>{frais ? fcfa(frais) : 'Gratuit'}</dd></div><div className="flex justify-between border-t border-ligne pt-3 font-titre text-2xl"><dt>Total</dt><dd>{fcfa(sous + frais)}</dd></div></dl>
        <button className="btn-primaire mt-4 !h-12 w-full !rounded-none">Confirmer la commande</button>
      </aside>
    </form>
  );
}
