import { describe, expect, it } from 'vitest';
import { parseDpeText } from './dpe-text.parser.js';

const SAMPLE_DPE = `
Diagnostic de performance énergétique (DPE)
Numéro DPE : 2287E0334980E
Date de réalisation : 12/03/2023
Type de bien : Appartement
Surface habitable : 64,5 m²
Adresse du bien : 12 rue des Lilas 75011 Paris
Classe énergie : D
Consommation : 191 kWh/m²/an
Classe GES : B
Émissions : 9 kg CO2/m²/an
Le coût annuel estimé est compris entre 760 € et 1 030 € par an
Prix moyens des énergies indexés au 1er janvier 2021
Type de chauffage : chauffage individuel
Énergie principale de chauffage : gaz naturel
`;

describe('parseDpeText', () => {
  it('extrait les champs principaux d’un DPE standard', () => {
    const r = parseDpeText(SAMPLE_DPE);

    expect(r.dpeNumber?.value).toBe('2287E0334980E');
    expect(r.issueDate?.value).toBe('2023-03-12');
    expect(r.propertyType?.value).toBe('APARTMENT');
    expect(r.livableSurfaceM2?.value).toBe(64.5);
    expect(r.municipality?.value).toBe('Paris');
    expect(r.energyClass?.value).toBe('D');
    expect(r.energyConsumptionKwhM2Year?.value).toBe(191);
    expect(r.gesClass?.value).toBe('B');
    expect(r.gesEmissionsKgCo2M2Year?.value).toBe(9);
    expect(r.annualEnergyCostMinEur?.value).toBe(760);
    expect(r.annualEnergyCostMaxEur?.value).toBe(1030);
    expect(r.energyPriceReferenceYear?.value).toBe(2021);
    expect(r.mainEnergy?.value).toBe('gaz naturel');
  });

  it('renvoie des champs null (confiance 0) quand le texte est vide', () => {
    const r = parseDpeText('texte sans aucune donnée DPE');
    expect(r.dpeNumber?.value).toBeNull();
    expect(r.energyClass?.value).toBeNull();
    expect(r.livableSurfaceM2?.confidence).toBe(0);
  });

  it('dérive la classe énergie depuis la consommation/émissions si la lettre est absente', () => {
    const text = `
      Consommation : 191 kWh/m²/an
      Émissions : 9 kg CO2/m²/an
    `;
    const r = parseDpeText(text);
    // 191 kWh -> D (énergie) ; 9 kg -> B (GES) ; pire des deux = D.
    expect(r.energyClass?.value).toBe('D');
    expect(r.energyClass?.source).toBe('text-layer:derived');
    expect(r.energyClass?.confidence).toBeLessThan(0.5);
    expect(r.gesClass?.value).toBe('B');
  });
});
