import { describe, expect, it } from 'vitest';
import { Annonce } from '../../domain/dpe-annonce/annonce.js';
import { DpeReport } from '../../domain/dpe-annonce/dpe-report.js';
import {
  emptyExtractedDpeData,
  ExtractedDpeData,
} from '../../domain/_ports/pdf-dpe-extractor.port.js';
import { AnnonceTextWriter } from './annonce-text.writer.js';

function makeAnnonce(overrides: Partial<ExtractedDpeData> = {}): Annonce {
  const data: ExtractedDpeData = { ...emptyExtractedDpeData(), ...overrides };
  return new Annonce('SALE', DpeReport.fromExtracted(data), null);
}

describe('AnnonceTextWriter — introduction & clôture', () => {
  it('laisse les crochets à compléter quand agent/agence sont absents', () => {
    const writer = new AnnonceTextWriter();
    const text = writer.write(makeAnnonce());

    expect(text).toContain(
      "[NOM prénom] représentant(e) de l'agence [agence] a le plaisir de vous " +
        'présenter aujourd\'hui un tout nouveau bien disponible de suite à la vente.',
    );
    expect(text).toContain(
      "N'hésitez pas à nous contacter pour une visite au plus tôt, à bientôt chez [agence].",
    );
  });

  it('substitue agent/agence quand ils sont fournis', () => {
    const writer = new AnnonceTextWriter();
    const text = writer.write(makeAnnonce(), {
      agentName: 'Julie Martin',
      agencyName: 'Immo Soleil',
    });

    expect(text).toContain(
      "Julie Martin représentant(e) de l'agence Immo Soleil a le plaisir",
    );
    expect(text).toContain('à bientôt chez Immo Soleil.');
    expect(text).not.toContain('[NOM prénom]');
  });

  it("utilise « la location » pour une annonce de location", () => {
    const data: ExtractedDpeData = emptyExtractedDpeData();
    const annonce = new Annonce('RENTAL', DpeReport.fromExtracted(data), null);
    const writer = new AnnonceTextWriter();

    expect(writer.write(annonce)).toContain('disponible de suite à la location.');
  });

  it('place l’introduction en premier et la clôture en dernier', () => {
    const writer = new AnnonceTextWriter();
    const sections = writer.write(makeAnnonce()).split('\n\n');

    expect(sections[0]).toContain("représentant(e) de l'agence");
    expect(sections.at(-1)).toContain("N'hésitez pas à nous contacter");
  });
});
