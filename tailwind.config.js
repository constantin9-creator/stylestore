const v = (n) => `rgb(var(--${n}) / <alpha-value>)`;
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: { extend: {
    colors: { fond: v('fond'), carte: v('carte'), doux: v('doux'), texte: v('texte'), gris: v('gris'), ligne: v('ligne'),
      champagne: v('champagne'), or: v('or'), positif: v('positif'), negatif: v('negatif'), analytique: v('analytique'),
      inverse: v('inverse'), noir: '#111111', noir2: '#1C1C1C', ivoire: '#F8F6F1' },
    fontFamily: { titre: ['"DM Serif Display"', 'Georgia', 'serif'], sans: ['"Manrope Variable"', 'system-ui', 'sans-serif'] },
  } },
  plugins: [],
};
