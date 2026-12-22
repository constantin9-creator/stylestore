export const nf = (n: number, d = 0) => n.toLocaleString('fr-FR', { maximumFractionDigits: d, minimumFractionDigits: 0 });
export const fcfa = (n: number) => `${nf(Math.round(n))} FCFA`;
export const court = (n: number) => {
  const a = Math.abs(n);
  return a >= 1e6 ? `${nf(n / 1e6, 1)} M` : a >= 1e3 ? `${nf(n / 1e3, 0)} k` : nf(n);
};
export const pct = (n: number, d = 1) => `${nf(n * 100, d)} %`;
export const jourMs = 86_400_000;
export const debutJour = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const dateCourte = (t: number) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
export const dateHeure = (t: number) => new Date(t).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
