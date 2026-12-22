import { ReactNode, useEffect, useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUp, ArrowDown, ArrowUpRight, Info, Search, X, Inbox } from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer } from 'recharts';
import { Indicateur, variation } from '../lib/metrics';
import { court, fcfa, nf, pct } from '../lib/format';

export function Carte({ titre, sous, action, children, className = '' }: { titre?: ReactNode; sous?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`carte min-w-0 p-4 sm:p-5 ${className}`}>
      {(titre || action) && (
        <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="font-titre text-xl leading-tight">{titre}</h2>{sous && <p className="mt-0.5 text-xs text-gris">{sous}</p>}</div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

const TONS = { neutre: 'bg-doux text-gris', or: 'bg-champagne/15 text-or', positif: 'bg-positif/10 text-positif', negatif: 'bg-negatif/10 text-negatif', bleu: 'bg-analytique/10 text-analytique' };
export type Ton = keyof typeof TONS;
export const Badge = ({ ton = 'neutre', children }: { ton?: Ton; children: ReactNode }) => <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-bold ${TONS[ton]}`}>{children}</span>;

export function Evolution({ valeur, avant, clair }: { valeur: number; avant: number; clair?: boolean }) {
  const v = variation(valeur, avant);
  if (v === null) return <span className="text-xs text-gris">Pas de comparaison</span>;
  const I = v >= 0 ? ArrowUpRight : ArrowDownRight;
  return <span className={`nombre inline-flex items-center gap-0.5 text-xs font-bold ${clair ? 'text-white' : v >= 0 ? 'text-positif' : 'text-negatif'}`}><I size={14} />{v >= 0 ? '+' : ''}{pct(v)}</span>;
}

export function Sparkline({ serie, ton = 'var(--s2)' }: { serie: number[]; ton?: string }) {
  return (
    <div className="h-9 w-full" aria-hidden="true">
      <ResponsiveContainer><AreaChart data={serie.map((v, i) => ({ i, v }))} margin={{ top: 3, bottom: 1, left: 0, right: 0 }}>
        <Area dataKey="v" stroke={ton} strokeWidth={1.75} fill={ton} fillOpacity={0.08} isAnimationActive={false} />
      </AreaChart></ResponsiveContainer>
    </div>
  );
}

export function CarteKpi({ k, Icone }: { k: Indicateur; Icone: React.ElementType }) {
  const [info, setInfo] = useState(false);
  const delta = k.valeur - k.avant;
  return (
    <article className="carte relative p-4 transition-colors hover:border-champagne" onMouseEnter={() => setInfo(true)} onMouseLeave={() => setInfo(false)}>
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-xs font-semibold text-gris"><Icone size={15} className="text-or" strokeWidth={1.75} />{k.nom}</span>
        <button aria-label={`Comment est calculé : ${k.nom}`} onClick={() => setInfo((x) => !x)} onFocus={() => setInfo(true)} onBlur={() => setInfo(false)} className="text-gris"><Info size={14} /></button>
      </div>
      <p className="nombre mt-3 font-titre text-[28px] leading-none" title={k.argent ? fcfa(k.valeur) : nf(k.valeur)}>
        {k.argent ? court(k.valeur) : nf(k.valeur)}{k.argent && <span className="ml-1 font-sans text-xs font-semibold text-gris">FCFA</span>}
      </p>
      <p className="mt-2 flex flex-wrap items-center gap-x-2"><Evolution valeur={k.valeur} avant={k.avant} />
        <span className="nombre text-[11px] text-gris">{delta >= 0 ? '+' : '−'}{court(Math.abs(delta))} vs période préc.</span></p>
      <div className="mt-2"><Sparkline serie={k.serie} /></div>
      {info && <div role="tooltip" className="apparait absolute inset-x-2 top-11 z-20 rounded-lg bg-noir p-3 text-xs leading-relaxed text-white shadow-lg">{k.aide}<br /><b className="nombre">{k.argent ? fcfa(k.valeur) : nf(k.valeur)}</b></div>}
    </article>
  );
}

export function Modale({ titre, fermer, children, large }: { titre: string; fermer: () => void; children: ReactNode; large?: boolean }) {
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && fermer(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [fermer]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-noir/60 sm:items-center sm:p-4" onClick={fermer}>
      <div role="dialog" aria-modal="true" aria-label={titre} onClick={(e) => e.stopPropagation()} className={`apparait max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-ligne bg-carte p-5 text-texte sm:rounded-2xl ${large ? 'sm:max-w-3xl' : 'sm:max-w-md'}`}>
        <div className="mb-4 flex items-start justify-between gap-3"><h3 className="font-titre text-2xl">{titre}</h3><button onClick={fermer} aria-label="Fermer" className="btn-contour btn-petit !w-8 !px-0"><X size={15} /></button></div>
        {children}
      </div>
    </div>
  );
}

export const Segments = <T extends string | number>({ options, valeur, changer, nom }: { options: [T, string][]; valeur: T; changer: (v: T) => void; nom: string }) => (
  <div role="group" aria-label={nom} className="inline-flex max-w-full overflow-x-auto rounded-lg border border-ligne bg-carte p-0.5">
    {options.map(([v, l]) => <button key={String(v)} aria-pressed={v === valeur} onClick={() => changer(v)} className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-bold ${v === valeur ? 'bg-texte text-inverse' : 'text-gris hover:text-texte'}`}>{l}</button>)}
  </div>
);

export const Selecteur = ({ nom, valeur, changer, options, className = '' }: { nom: string; valeur: string | number; changer: (v: string) => void; options: [string | number, string][]; className?: string }) => (
  <select aria-label={nom} value={valeur} onChange={(e) => changer(e.target.value)} className={`champ !w-auto !pr-8 font-semibold ${className}`}>
    {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
  </select>
);

export const ChampRecherche = ({ valeur, changer, texte, className = '' }: { valeur: string; changer: (v: string) => void; texte: string; className?: string }) => (
  <label className={`relative block ${className}`}><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gris" />
    <input className="champ !pl-9" value={valeur} onChange={(e) => changer(e.target.value)} placeholder={texte} aria-label={texte} /></label>
);

export const Progression = ({ valeur, ton = 'bg-champagne' }: { valeur: number; ton?: string }) => (
  <div role="progressbar" aria-valuenow={Math.round(valeur * 100)} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-doux"><div className={`h-full rounded-full ${ton}`} style={{ width: `${Math.min(100, Math.max(0, valeur * 100))}%` }} /></div>
);

export const Vide = ({ titre, children }: { titre: string; children?: ReactNode }) => (
  <div className="flex flex-col items-center px-4 py-10 text-center"><Inbox size={30} strokeWidth={1.25} className="text-or" /><p className="mt-2 font-titre text-lg">{titre}</p><p className="mt-1 max-w-sm text-sm text-gris">{children}</p></div>
);

export interface Colonne<T> { cle: string; titre: string; valeur?: (l: T) => string | number; rendu: (l: T) => ReactNode; droite?: boolean }
export function Tableau<T>({ lignes, colonnes, id, parPage = 8, tri: triInitial, clic }: { lignes: T[]; colonnes: Colonne<T>[]; id: (l: T) => string; parPage?: number; tri?: [string, 1 | -1]; clic?: (l: T) => void }) {
  const [tri, setTri] = useState<[string, 1 | -1] | undefined>(triInitial);
  const [page, setPage] = useState(0);
  const triees = useMemo(() => {
    const c = colonnes.find((c) => c.cle === tri?.[0]);
    if (!c?.valeur || !tri) return lignes;
    return [...lignes].sort((a, b) => { const x = c.valeur!(a), y = c.valeur!(b); return (typeof x === 'number' ? x - (y as number) : x.localeCompare(y as string, 'fr')) * tri[1]; });
  }, [lignes, tri, colonnes]);
  const pages = Math.max(1, Math.ceil(triees.length / parPage)), p = Math.min(page, pages - 1);
  if (!lignes.length) return <Vide titre="Aucun résultat">Modifiez la recherche ou les filtres.</Vide>;
  return (
    <div>
      <div className="-mx-4 overflow-x-auto sm:-mx-5">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-ligne">{colonnes.map((c) => (
            <th key={c.cle} aria-sort={tri?.[0] === c.cle ? (tri[1] > 0 ? 'ascending' : 'descending') : undefined} className={`whitespace-nowrap px-3 py-2 text-xs font-bold text-gris first:pl-4 last:pr-4 sm:first:pl-5 sm:last:pr-5 ${c.droite ? 'text-right' : 'text-left'}`}>
              {c.valeur ? <button className="inline-flex items-center gap-1 hover:text-texte" onClick={() => setTri([c.cle, tri?.[0] === c.cle ? (tri[1] === 1 ? -1 : 1) : -1])}>{c.titre}{tri?.[0] === c.cle && (tri[1] > 0 ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}</button> : c.titre}
            </th>))}</tr></thead>
          <tbody>{triees.slice(p * parPage, (p + 1) * parPage).map((l) => (
            <tr key={id(l)} onClick={clic && (() => clic(l))} className={`border-b border-ligne/60 last:border-0 hover:bg-doux/60 ${clic ? 'cursor-pointer' : ''}`}>
              {colonnes.map((c) => <td key={c.cle} className={`px-3 py-2.5 first:pl-4 last:pr-4 sm:first:pl-5 sm:last:pr-5 ${c.droite ? 'nombre whitespace-nowrap text-right' : ''}`}>{c.rendu(l)}</td>)}
            </tr>))}</tbody>
        </table>
      </div>
      {pages > 1 && <div className="mt-3 flex items-center justify-between text-xs text-gris"><span>{triees.length} lignes, page {p + 1} sur {pages}</span>
        <span className="flex gap-2"><button className="btn-contour btn-petit" disabled={!p} onClick={() => setPage(p - 1)}>Précédent</button><button className="btn-contour btn-petit" disabled={p >= pages - 1} onClick={() => setPage(p + 1)}>Suivant</button></span></div>}
    </div>
  );
}

export const Infobulle = ({ active, payload, label, argent = true, suffixe = '' }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string; argent?: boolean; suffixe?: string }) =>
  !active || !payload?.length ? null : (
    <div className="rounded-lg border border-ligne bg-carte px-3 py-2 text-xs shadow-md">
      {label !== undefined && <p className="mb-1 font-bold">{label}</p>}
      {payload.map((p) => <p key={p.name} className="nombre flex items-center gap-2"><span className="h-2 w-2 rounded-full" style={{ background: p.color }} /><span className="text-gris">{p.name}</span><b className="ml-auto pl-3">{argent ? fcfa(p.value) : nf(p.value, 1) + suffixe}</b></p>)}
    </div>
  );
export const Legende = ({ items }: { items: [string, string, boolean?][] }) => (
  <p className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gris">{items.map(([n, c, tirets]) => <span key={n} className="flex items-center gap-1.5"><span className="w-4 border-t-2" style={{ borderColor: c, borderStyle: tirets ? 'dashed' : 'solid' }} />{n}</span>)}</p>
);
export const axe = { tick: { fill: 'var(--axe)', fontSize: 11 }, tickLine: false, axisLine: false } as const;
