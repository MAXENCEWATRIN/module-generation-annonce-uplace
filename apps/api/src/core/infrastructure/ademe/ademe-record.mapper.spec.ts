import { describe, expect, it } from 'vitest';
import { mapAdemeLine } from './ademe-record.mapper.js';

describe('mapAdemeLine', () => {
  it('mappe une ligne ADEME complète', () => {
    const line = {
      numero_dpe: '2287E0334980E',
      date_etablissement_dpe: '2023-10-11',
      etiquette_dpe: 'd',
      etiquette_ges: 'B',
      conso_5_usages_par_m2_ep: 191,
      emission_ges_5_usages_par_m2: 9,
      cout_total_5_usages: 1080,
      surface_habitable_logement: 114,
      nom_commune_ban: 'Saint-Paul-Trois-Châteaux',
      code_postal_ban: '26130',
      type_batiment: 'appartement',
      type_energie_n1: 'Électricité',
      description_installation_chauffage_n1: 'Radiateurs électriques individuels',
      type_energie_n2: 'Bois',
      description_installation_chauffage_n2: 'Poêle à bois',
    };

    expect(mapAdemeLine(line)).toEqual({
      numeroDpe: '2287E0334980E',
      issueDate: '2023-10-11',
      energyClass: 'D',
      gesClass: 'B',
      energyConsumptionKwhM2Year: 191,
      gesEmissionsKgCo2M2Year: 9,
      totalAnnualEnergyCostEur: 1080,
      livableSurfaceM2: 114,
      municipality: 'Saint-Paul-Trois-Châteaux',
      postalCode: '26130',
      buildingType: 'appartement',
      mainEnergy: 'Électricité',
      mainHeatingDescription: 'Radiateurs électriques individuels',
      secondaryEnergy: 'Bois',
      secondaryHeatingDescription: 'Poêle à bois',
    });
  });

  it('tolère les champs manquants ou vides (null)', () => {
    const r = mapAdemeLine({ numero_dpe: '2287E0334980E', etiquette_dpe: '' });
    expect(r.numeroDpe).toBe('2287E0334980E');
    expect(r.energyClass).toBeNull();
    expect(r.livableSurfaceM2).toBeNull();
  });

  it('normalise une date avec heure et un nombre en chaîne', () => {
    const r = mapAdemeLine({
      date_etablissement_dpe: '2023-10-11 00:00:00',
      surface_habitable_logement: '114,5',
    });
    expect(r.issueDate).toBe('2023-10-11');
    expect(r.livableSurfaceM2).toBe(114.5);
  });
});
