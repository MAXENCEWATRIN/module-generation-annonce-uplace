import pdfParse from 'pdf-parse';

/** En-tête magique d'un fichier PDF. */
export function looksLikePdf(buffer: Buffer): boolean {
  return buffer.length >= 5 && buffer.subarray(0, 5).toString('latin1') === '%PDF-';
}

/**
 * Extrait la couche texte d'un PDF (technique T1).
 * Seul point d'I/O de l'extraction : isolé pour que le parsing reste pur et testable.
 * Renvoie une chaîne vide si le PDF n'a pas de couche texte (ex. scan -> relève de l'OCR T6).
 */
export async function readPdfText(buffer: Buffer): Promise<string> {
  const result = await pdfParse(buffer);
  return result.text ?? '';
}
