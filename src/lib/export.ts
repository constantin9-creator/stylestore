import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import writeXlsxFile from 'write-excel-file/browser';

export interface Feuille { titre: string; sousTitre: string[]; entetes: string[]; lignes: (string | number)[][] }

async function enregistrer(filename: string, data: Blob): Promise<string> {
  const claude = (window as unknown as { claude?: { use: (n: string) => Promise<{ save: (r: { filename: string; data: Blob }) => Promise<unknown> } | null> } }).claude;
  try {
    if (claude) {
      const dl = await claude.use('downloads');
      if (!dl) return 'Le téléchargement n’est pas disponible dans cette vue.';
      await dl.save({ filename, data });
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(data); a.download = filename; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
    return `Fichier ${filename} enregistré`;
  } catch (e) {
    return (e as { code?: string }).code === 'declined' ? 'Export annulé' : 'Export impossible dans cette vue.';
  }
}
// Les polices PDF standard ne connaissent pas les espaces fines insécables.
const propre = (v: string | number) => String(typeof v === 'number' ? v.toLocaleString('fr-FR') : v).replace(/[  ]/g, ' ').replace(/→/g, '->').replace(/≤/g, '<=');

export function exporterPdf(nom: string, f: Feuille) {
  const doc = new jsPDF();
  doc.setFontSize(16); doc.text(propre(f.titre), 14, 18);
  doc.setFontSize(9);
  let y = 26;
  f.sousTitre.forEach((s) => { const l = doc.splitTextToSize(propre(s), 182) as string[]; doc.text(l, 14, y); y += l.length * 4.5; });
  autoTable(doc, { startY: y + 2, head: [f.entetes.map(propre)], body: f.lignes.map((l) => l.map(propre)), styles: { fontSize: 8 }, headStyles: { fillColor: [17, 17, 17] } });
  return enregistrer(`${nom}.pdf`, doc.output('blob'));
}
export async function exporterExcel(nom: string, f: Feuille) {
  const cell = (v: string | number) => (typeof v === 'number' ? { value: v, type: Number } : { value: String(v), type: String });
  const data = [[{ value: f.titre, fontWeight: 'bold' as const }], ...f.sousTitre.map((s) => [cell(s)]), [],
    f.entetes.map((e) => ({ value: e, fontWeight: 'bold' as const })), ...f.lignes.map((l) => l.map(cell))];
  const blob = await writeXlsxFile(data as never).toBlob();
  return enregistrer(`${nom}.xlsx`, blob);
}
