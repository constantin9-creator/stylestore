import { useState } from 'react';
import { Banknote, Bell } from 'lucide-react';
import { useStore } from '../lib/store';
import { Badge, Carte, CarteKpi, ChampRecherche, Modale, Progression, Segments, Selecteur, Vide } from '../ui';

const COUL = [['Noir profond', '#111111'], ['Noir secondaire', '#1C1C1C'], ['Ivoire', '#F8F6F1'], ['Blanc', '#FFFFFF'], ['Champagne', '#C6A66B'], ['Gris texte', '#777777'], ['Vert positif', '#238B62'], ['Rouge négatif', '#D65A5A'], ['Bleu analytique', '#527DAA']];

export default function Systeme() {
  const { notifier } = useStore();
  const [m, setM] = useState(false), [s, setS] = useState('j'), [t, setT] = useState(''), [sel, setSel] = useState('7'), [date, setDate] = useState('2026-12-05'), [charge, setCharge] = useState(false);
  return (
    <div className="space-y-4">
      <h1 className="font-titre text-3xl">Design system</h1>
      <Carte titre="Palette" sous="Vos neuf couleurs. En texte, le gris, le vert, le rouge et le champagne sont ajustés pour rester lisibles.">
        <div className="grid grid-cols-3 gap-2 md:grid-cols-5 xl:grid-cols-9">{COUL.map(([n, h]) => <button key={h} onClick={() => { navigator.clipboard?.writeText(h).then(() => notifier(`${h} copié`), () => notifier(h)); }} className="text-left"><span className="block h-16 rounded-lg border border-ligne" style={{ background: h }} /><b className="mt-1 block text-xs">{n}</b><span className="text-xs text-gris">{h}</span></button>)}</div>
      </Carte>
      <div className="grid gap-4 xl:grid-cols-2">
        <Carte titre="Typographie"><p className="font-titre text-4xl">DM Serif Display, 1 234 567</p><p className="mt-2 text-sm">Manrope pour les tableaux, formulaires et données. <span className="nombre">0123456789</span></p></Carte>
        <Carte titre="Boutons et statuts"><div className="flex flex-wrap gap-2"><button className="btn-primaire" onClick={() => notifier('Notification de succès')}><Bell size={15} />Notifier</button><button className="btn-or" onClick={() => setM(true)}>Ouvrir une modale</button><button className="btn-contour" onClick={() => { setCharge(true); setTimeout(() => setCharge(false), 1500); }}>Voir le chargement</button><button className="btn-contour" disabled>Désactivé</button></div>
          <div className="mt-3 flex flex-wrap gap-2"><Badge>Neutre</Badge><Badge ton="or">Stock faible</Badge><Badge ton="positif">Payée</Badge><Badge ton="negatif">Rupture</Badge><Badge ton="bleu">En préparation</Badge></div></Carte>
        <Carte titre="Filtres, formulaires, calendrier"><div className="flex flex-wrap gap-2"><ChampRecherche valeur={t} changer={setT} texte="Rechercher" /><Selecteur nom="Période" valeur={sel} changer={setSel} options={[['7', '7 jours'], ['30', '30 jours']]} /><input type="date" aria-label="Date" value={date} onChange={(e) => setDate(e.target.value)} className="champ !w-auto" /><Segments nom="Vue" valeur={s} changer={setS} options={[['j', 'Jour'], ['s', 'Semaine'], ['m', 'Mois']]} /></div><p className="mb-1 mt-4 text-xs text-gris">Progression 68 %</p><Progression valeur={0.68} /></Carte>
        <Carte titre="États"><div className="grid grid-cols-2 gap-3">{charge ? <div className="space-y-2"><div className="squelette h-4 w-24" /><div className="squelette h-8 w-36" /><div className="squelette h-10" /></div> : <CarteKpi Icone={Banknote} k={{ cle: 'x', nom: 'Carte KPI', valeur: 1250000, avant: 1100000, serie: [3, 5, 4, 6, 7, 6, 9], argent: true, aide: 'Exemple de carte avec son explication.' }} />}<Vide titre="État vide">Une phrase qui dit quoi faire.</Vide></div></Carte>
      </div>
      {m && <Modale titre="Modale" fermer={() => setM(false)}><p className="text-sm text-gris">Se ferme avec Échap, la croix ou un clic à l'extérieur.</p></Modale>}
    </div>
  );
}
