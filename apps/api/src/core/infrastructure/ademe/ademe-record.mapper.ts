import { AdemeDpeRecord } from '../../domain/_ports/ademe-dpe.gateway.port.js';

/**
 * Mappe une ligne JSON de l'API data-fair ADEME (dataset DPE logements existants)
 * vers AdemeDpeRecord. Noms de champs confirmés via le schéma data-fair.
 * Fonction PURE → testable avec une fixture, sans réseau.
 *
 * Champs sources :
 *  numero_dpe, date_etablissement_dpe, etiquette_dpe, etiquette_ges,
 *  conso_5_usages_par_m2_ep, emission_ges_5_usages_par_m2, cout_total_5_usages,
 *  surface_habitable_logement, nom_commune_ban, code_postal_ban, type_batiment,
 *  type_energie_n1, description_installation_chauffage_n1,
 *  type_energie_n2, description_installation_chauffage_n2
 */
export function mapAdemeLine(line: Record<string, unknown>): AdemeDpeRecord {
  return {
    numeroDpe: str(line.numero_dpe),
    issueDate: toIsoDate(line.date_etablissement_dpe),
    energyClass: upperLetter(line.etiquette_dpe),
    gesClass: upperLetter(line.etiquette_ges),
    energyConsumptionKwhM2Year: num(line.conso_5_usages_par_m2_ep),
    gesEmissionsKgCo2M2Year: num(line.emission_ges_5_usages_par_m2),
    totalAnnualEnergyCostEur: num(line.cout_total_5_usages),
    livableSurfaceM2: num(line.surface_habitable_logement),
    municipality: str(line.nom_commune_ban),
    postalCode: str(line.code_postal_ban),
    buildingType: str(line.type_batiment),
    mainEnergy: str(line.type_energie_n1),
    mainHeatingDescription: str(line.description_installation_chauffage_n1),
    secondaryEnergy: str(line.type_energie_n2),
    secondaryHeatingDescription: str(line.description_installation_chauffage_n2),
  };
}

function str(v: unknown): string | null {
  if (v == null) return null;
  const s = String(v).trim();
  return s.length > 0 ? s : null;
}

function num(v: unknown): number | null {
  if (v == null || v === '') return null;
  const n = typeof v === 'number' ? v : Number(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

function upperLetter(v: unknown): string | null {
  const s = str(v);
  return s ? s.toUpperCase() : null;
}

function toIsoDate(v: unknown): string | null {
  const s = str(v);
  if (!s) return null;
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? m[0] : null;
}
