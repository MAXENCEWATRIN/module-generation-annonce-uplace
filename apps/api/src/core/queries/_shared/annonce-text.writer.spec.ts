import { describe, expect, it } from 'vitest';
import { Annonce } from '../../domain/dpe-annonce/annonce.js';
import { DpeReport } from '../../domain/dpe-annonce/dpe-report.js';
import { Money } from '../../domain/dpe-annonce/money.js';
import { RentalTerms } from '../../domain/dpe-annonce/rental-terms.js';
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

describe('AnnonceTextWriter — accroche (hookOverride)', () => {
  it("remplace l'accroche déterministe par le hookOverride quand il est fourni", () => {
    const writer = new AnnonceTextWriter();
    const annonce = makeAnnonce({
      municipality: { value: 'Lyon', confidence: 1, source: 'ademe', raw: 'Lyon' },
    });

    const withoutAi = writer.write(annonce);
    const withAi = writer.write(annonce, { hookOverride: 'Coup de cœur assuré à Lyon !' });

    const sections = withAi.split('\n\n');
    expect(sections[1]).toBe('Coup de cœur assuré à Lyon !'); // section 1 = accroche
    expect(withAi).not.toContain('À vendre :'); // l'accroche déterministe a disparu
    expect(withoutAi).toContain('À vendre :'); // sanity : sans override, elle est là
  });

  it('ignore un hookOverride vide ou blanc (repli accroche déterministe)', () => {
    const writer = new AnnonceTextWriter();
    const annonce = makeAnnonce();

    expect(writer.write(annonce, { hookOverride: '   ' })).toContain('À vendre :');
    expect(writer.write(annonce, { hookOverride: null })).toContain('À vendre :');
  });

  it('ne touche pas aux autres sections (description, clôture) avec un override', () => {
    const writer = new AnnonceTextWriter();
    const text = writer.write(makeAnnonce(), { hookOverride: 'Accroche IA.' });

    expect(text).toContain("représentant(e) de l'agence"); // introduction intacte
    expect(text).toContain("N'hésitez pas à nous contacter"); // clôture intacte
  });
});

describe('AnnonceTextWriter — mentions légales obligatoires', () => {
  const writer = new AnnonceTextWriter();

  it('inclut systématiquement la mention Géorisques (vente comme location)', () => {
    const georisques =
      'Les informations sur les risques auxquels ce bien est exposé sont ' +
      'disponibles sur le site Géorisques : www.georisques.gouv.fr.';

    expect(writer.write(makeAnnonce())).toContain(georisques); // vente
    const rental = new Annonce(
      'RENTAL',
      DpeReport.fromExtracted(emptyExtractedDpeData()),
      rentalTerms(),
    );
    expect(writer.write(rental)).toContain(georisques); // location
  });

  it("place la mention Géorisques juste avant la clôture", () => {
    const sections = writer.write(makeAnnonce()).split('\n\n');
    expect(sections.at(-2)).toContain('Géorisques');
    expect(sections.at(-1)).toContain("N'hésitez pas à nous contacter");
  });

  it('utilise le libellé exact « pour un usage standard » pour les dépenses d\'énergie', () => {
    const annonce = makeAnnonce({
      annualEnergyCostMinEur: { value: 1500, confidence: 1 },
      annualEnergyCostMaxEur: { value: 2100, confidence: 1 },
      energyPriceReferenceYear: { value: 2021, confidence: 1 },
    });
    expect(writer.write(annonce)).toContain(
      "Montant estimé des dépenses annuelles d'énergie pour un usage standard :",
    );
  });

  it('affiche le libellé légal exact pour une passoire thermique (F/G), sans « passoire »', () => {
    const annonce = makeAnnonce({ energyClass: { value: 'G', confidence: 1 } });
    const text = writer.write(annonce);
    expect(text).toContain('Logement à consommation énergétique excessive.');
    expect(text).not.toContain('passoire');
  });

  it('mentionne le loyer en « /mois » et « charges comprises (CC) », charges en « /mois »', () => {
    const rental = new Annonce(
      'RENTAL',
      DpeReport.fromExtracted(emptyExtractedDpeData()),
      rentalTerms(),
    );
    const text = writer.write(rental);
    expect(text).toContain('/mois hors charges, soit');
    expect(text).toContain('/mois charges comprises (CC).');
    expect(text).toContain('/mois (forfait de charges).');
  });
});

/** Conditions locatives minimales pour les tests de mentions légales. */
function rentalTerms(): RentalTerms {
  return new RentalTerms(
    'UNFURNISHED',
    Money.fromEuros(950, 'loyer'),
    { amount: Money.fromEuros(80, 'charges'), settlementMode: 'LUMP_SUM' },
    Money.fromEuros(600, 'honoraires agence'),
    null,
    null,
  );
}
