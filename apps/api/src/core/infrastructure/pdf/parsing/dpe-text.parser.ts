import { EnergyRating, PropertyType } from '@uplace/shared';
import {
  ExtractedDpeData,
  ExtractedField,
} from '../../../domain/_ports/pdf-dpe-extractor.port.js';
import {
  deriveEnergyClass,
  deriveGesClass,
  worstClass,
} from './dpe-class-derivation.js';
import { frDateToIso, frToNumber } from './number-format.js';

const SOURCE = 'text-layer';

function field<T>(
  value: T | null,
  confidence: number,
  raw?: string,
): ExtractedField<T> {
  return value == null
    ? { value: null, confidence: 0, source: SOURCE }
    : { value, confidence, source: SOURCE, raw };
}

/** Première capture d'un des patterns essayés dans l'ordre (priorité décroissante). */
function firstMatch(text: string, patterns: RegExp[]): RegExpMatchArray | null {
  for (const re of patterns) {
    const m = text.match(re);
    if (m) return m;
  }
  return null;
}

function parseDpeNumber(text: string): ExtractedField<string> {
  const anchored = firstMatch(text, [
    /n[°ºo]\s*(?:de\s*)?dpe\s*:?\s*([0-9A-Z]{13})/i,
    /num[ée]ro\s*(?:de\s*)?dpe\s*:?\s*([0-9A-Z]{13})/i,
  ]);
  if (anchored) return field(anchored[1].toUpperCase(), 0.95, anchored[0]);

  // Repli : un jeton de 13 caractères contenant chiffres ET lettres.
  const loose = text.match(/\b(?=[0-9A-Z]{13}\b)(?=.*[A-Z])(?=.*\d)[0-9A-Z]{13}\b/i);
  if (loose) return field(loose[0].toUpperCase(), 0.5, loose[0]);
  return field<string>(null, 0);
}

function parseIssueDate(text: string): ExtractedField<string> {
  const m = firstMatch(text, [
    /date\s+(?:de\s+)?r[ée]alisation\s*(?:du\s+dpe)?\s*:?\s*(\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{4})/i,
    /(?:dpe\s+)?r[ée]alis[ée]\s+le\s*:?\s*(\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{4})/i,
    /[ée]tabli\s+le\s*:?\s*(\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{4})/i,
  ]);
  if (!m) return field<string>(null, 0);
  const iso = frDateToIso(m[1]);
  return iso ? field(iso, 0.9, m[0]) : field<string>(null, 0);
}

function parseConsumption(text: string): ExtractedField<number> {
  // Nombre suivi de kWh .../ m² / an (tolère kWhEP, espaces, "m2"/"m²").
  const m = text.match(
    /([\d   .,]+)\s*kwh[a-z]*\s*\/?\s*m[²2]\s*[\/.]?\s*an/i,
  );
  if (!m) return field<number>(null, 0);
  const n = frToNumber(m[1]);
  return n != null ? field(n, 0.85, m[0]) : field<number>(null, 0);
}

function parseEmissions(text: string): ExtractedField<number> {
  const m = text.match(
    /([\d   .,]+)\s*kg\s*(?:[ée]q\.?\s*)?co[₂2]?\s*\/?\s*m[²2]\s*[\/.]?\s*an/i,
  );
  if (!m) return field<number>(null, 0);
  const n = frToNumber(m[1]);
  return n != null ? field(n, 0.85, m[0]) : field<number>(null, 0);
}

function parseLetterClass(
  text: string,
  patterns: RegExp[],
): ExtractedField<EnergyRating> {
  const m = firstMatch(text, patterns);
  if (!m) return field<EnergyRating>(null, 0);
  return field(m[1].toUpperCase() as EnergyRating, 0.9, m[0]);
}

function parseCostRange(text: string): {
  min: ExtractedField<number>;
  max: ExtractedField<number>;
} {
  const m = firstMatch(text, [
    /co[ûu]t[^€]*?entre\s*([\d   .,]+)\s*€[^€]*?et\s*([\d   .,]+)\s*€/i,
    /([\d   .,]+)\s*€\s*(?:et|à|-|–|—)\s*([\d   .,]+)\s*€\s*(?:par\s+an|\/\s*an)/i,
  ]);
  if (!m) return { min: field<number>(null, 0), max: field<number>(null, 0) };
  const min = frToNumber(m[1]);
  const max = frToNumber(m[2]);
  return {
    min: min != null ? field(min, 0.8, m[0]) : field<number>(null, 0),
    max: max != null ? field(max, 0.8, m[0]) : field<number>(null, 0),
  };
}

function parseReferenceYear(text: string): ExtractedField<number> {
  const m = firstMatch(text, [
    /prix\s+moyens?\s+des\s+[ée]nergies?[^\d]*?(20\d{2})/i,
    /index[ée]s?\s+au\s+1\s*er\s+janvier\s+(20\d{2})/i,
    /ann[ée]e\s+de\s+r[ée]f[ée]rence[^\d]*?(20\d{2})/i,
  ]);
  if (!m) return field<number>(null, 0);
  return field(Number(m[1]), 0.75, m[0]);
}

function parsePropertyType(text: string): ExtractedField<PropertyType> {
  const labeled = firstMatch(text, [
    /type\s+de\s+(?:bien|logement)\s*:?\s*(maison|appartement)/i,
  ]);
  if (labeled) {
    return field(toPropertyType(labeled[1]), 0.9, labeled[0]);
  }
  const loose = text.match(/\b(maison|appartement)\b/i);
  if (loose) return field(toPropertyType(loose[1]), 0.55, loose[0]);
  return field<PropertyType>(null, 0);
}

function toPropertyType(raw: string): PropertyType {
  return raw.toLowerCase().startsWith('maison') ? 'HOUSE' : 'APARTMENT';
}

function parseSurface(text: string): ExtractedField<number> {
  const m = firstMatch(text, [
    /surface\s+habitable\s*:?\s*([\d   .,]+)\s*m[²2]/i,
  ]);
  if (!m) return field<number>(null, 0);
  const n = frToNumber(m[1]);
  return n != null ? field(n, 0.85, m[0]) : field<number>(null, 0);
}

function parseMunicipality(text: string): ExtractedField<string> {
  const labeled = firstMatch(text, [
    /commune\s*(?:de\s+localisation)?\s*:?\s*([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’\- ]{1,50})/,
  ]);
  if (labeled) return field(cleanCity(labeled[1]), 0.8, labeled[0]);

  // Repli : code postal (5 chiffres) suivi du nom de commune dans l'adresse.
  const fromAddress = text.match(
    /\b\d{5}\s+([A-ZÀ-Ý][A-Za-zÀ-ÿ'’\- ]{1,50})/,
  );
  if (fromAddress) return field(cleanCity(fromAddress[1]), 0.6, fromAddress[0]);
  return field<string>(null, 0);
}

function cleanCity(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

function parseLine(
  text: string,
  patterns: RegExp[],
  confidence: number,
): ExtractedField<string> {
  const m = firstMatch(text, patterns);
  if (!m) return field<string>(null, 0);
  const value = m[1].replace(/\s+/g, ' ').trim();
  return value.length > 0 ? field(value, confidence, m[0]) : field<string>(null, 0);
}

/**
 * Parse le texte brut d'un rapport DPE (modèle ADEME 2021) et en extrait les champs.
 * Fonction PURE : aucune I/O, entièrement testable. Tolérante : tout champ douteux -> null.
 */
export function parseDpeText(text: string): Partial<ExtractedDpeData> {
  const consumption = parseConsumption(text);
  const emissions = parseEmissions(text);
  const cost = parseCostRange(text);

  // Classes : lecture directe prioritaire ; sinon dérivation basse confiance.
  let energyClass = parseLetterClass(text, [
    /classe\s+(?:[ée]nergie|[ée]nerg[ée]tique)\s*:?\s*([A-G])\b/i,
    /[ée]tiquette\s+[ée]nergie\s*:?\s*([A-G])\b/i,
  ]);
  if (energyClass.value == null) {
    const derived = worstClass(
      deriveEnergyClass(consumption.value),
      deriveGesClass(emissions.value),
    );
    if (derived) {
      energyClass = {
        value: derived,
        confidence: 0.4,
        source: 'text-layer:derived',
      };
    }
  }

  let gesClass = parseLetterClass(text, [
    /classe\s+ges\s*:?\s*([A-G])\b/i,
    /[ée]tiquette\s+(?:ges|climat)\s*:?\s*([A-G])\b/i,
    /gaz\s+à\s+effet\s+de\s+serre\s*\(?\s*ges\s*\)?\s*:?\s*([A-G])\b/i,
  ]);
  if (gesClass.value == null) {
    const derived = deriveGesClass(emissions.value);
    if (derived) {
      gesClass = { value: derived, confidence: 0.4, source: 'text-layer:derived' };
    }
  }

  return {
    dpeNumber: parseDpeNumber(text),
    issueDate: parseIssueDate(text),
    energyClass,
    energyConsumptionKwhM2Year: consumption,
    gesClass,
    gesEmissionsKgCo2M2Year: emissions,
    annualEnergyCostMinEur: cost.min,
    annualEnergyCostMaxEur: cost.max,
    energyPriceReferenceYear: parseReferenceYear(text),
    propertyType: parsePropertyType(text),
    livableSurfaceM2: parseSurface(text),
    municipality: parseMunicipality(text),
    mainEnergy: parseLine(
      text,
      [
        /[ée]nergie\s+principale\s*(?:de\s+chauffage)?\s*:?\s*([^\n.;]+)/i,
        /type\s+d['’]?[ée]nergie\s*:?\s*([^\n.;]+)/i,
      ],
      0.7,
    ),
  };
}
