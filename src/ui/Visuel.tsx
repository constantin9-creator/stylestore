// Visuels provisoires originaux, en attendant les photographies de la boutique.
import { COULEURS, Forme, Produit } from '../lib/data';

const FORMES: Record<Forme, string> = {
  chemise: 'M38 20l-20 9-6 38 11 2 6-24v41h42V45l6 24 11-2-6-38-20-9-12 12zM50 32v54M38 20l12 12 12-12',
  tshirt: 'M37 21L16 32l7 17 10-4v39h34V45l10 4 7-17-21-11c-4 10-22 10-26 0z',
  robe: 'M39 12v15l5 13-19 45c15 7 35 7 50 0L56 40l5-13V12c-4 9-18 9-22 0zM44 40h12',
  pantalon: 'M32 14h36l5 72H57l-7-48-7 48H27zM32 22h36',
  veste: 'M37 18l-18 8-6 56 12 2 5-34v36h40V50l5 34 12-2-6-56-18-8-13 34zM37 18l13 34 13-34M50 52v34',
  basket: 'M12 55c0-8 3-16 7-20l15 8c6 3 12-1 14-7l9 8c8 7 19 8 28 12 5 3 6 8 4 12H14c-2 0-2-2-2-3zM12 72h77M45 42l-5 6M52 47l-5 6',
  escarpin: 'M12 40c14 18 30 24 46 20 10-3 20 3 30 8v5H62c-10 0-16-8-24-8l-14 3-4 17h-5l-1-30z',
  mocassin: 'M12 52c8-10 22-12 30-6 12 9 30 7 42 16 4 3 4 8 2 11H15c-4 0-5-15-3-21zM12 66h75M34 46c4 8 14 10 22 8',
  sandale: 'M14 70h72c0 6-4 9-10 9H22c-5 0-8-3-8-9zM30 70c2-18 14-28 24-28l10 28M44 46l24 24M22 70V52',
  sac: 'M22 40h56l6 44H16zM36 50V32c0-19 28-19 28 0v18',
  ceinture: 'M10 40h80v20H10zM24 34h24v32H24zM36 50h20M66 50h1M76 50h1',
  casquette: 'M18 62c0-22 14-34 32-34s30 14 30 34zM80 62c10 1 16 4 16 8-20 4-38-2-46-8M50 28v-5',
};
const fonce = (hex: string) => parseInt(hex.slice(1, 3), 16) * 0.3 + parseInt(hex.slice(3, 5), 16) * 0.59 + parseInt(hex.slice(5), 16) * 0.11 < 140;

export default function Visuel({ p, couleur, vue = 0, className = '' }: { p: Pick<Produit, 'forme' | 'couleurs' | 'nom' | 'photo'>; couleur?: string; vue?: number; className?: string }) {
  const nomCouleur = couleur ?? p.couleurs[0];
  if (p.photo) return <img src={p.photo} alt={p.nom} className={`object-cover ${className}`} />;
  const c = COULEURS[nomCouleur] ?? '#888888';
  const trait = fonce(c) ? '#C6A66B' : '#222222';
  const d = FORMES[p.forme];
  return (
    <svg viewBox={vue === 2 ? '25 25 50 50' : '0 0 100 100'} preserveAspectRatio="xMidYMid slice" className={className} role="img" aria-label={`${p.nom}, ${nomCouleur} (illustration)`}>
      <rect x="-20" y="-20" width="140" height="140" fill={vue === 1 ? '#D9D2C3' : '#EBE6DB'} />
      <path d="M-20 88H120V120H-20z" fill="#DDD6C7" />
      <ellipse cx="50" cy="88" rx="32" ry="3" fill="#000" opacity=".08" />
      <g transform={vue === 1 ? 'translate(100 0) scale(-1 1)' : undefined}>
        <path d={d} fill={c} stroke={trait} strokeWidth="0.9" strokeLinejoin="round" strokeLinecap="round" />
      </g>
    </svg>
  );
}
