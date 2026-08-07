import { Injectable } from '@nestjs/common';
import {
  ChargeSettlementMode,
  PLACEHOLDER,
  PropertyType,
} from '@uplace/shared';
import { Annonce } from '../../domain/dpe-annonce/annonce.js';
import { DpeReport } from '../../domain/dpe-annonce/dpe-report.js';
import { RentalTerms } from '../../domain/dpe-annonce/rental-terms.js';

const euro = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 2,
});

const PROPERTY_LABEL: Record<PropertyType, string> = {
  HOUSE: 'maison',
  APARTMENT: 'appartement',
};

const CHARGES_MODE_LABEL: Record<ChargeSettlementMode, string> = {
  PROVISIONS_WITH_ANNUAL_ADJUSTMENT:
    'provisions sur charges avec régularisation annuelle',
  LUMP_SUM: 'forfait de charges',
  PERIODIC_PAYMENT_NO_PROVISION: 'paiement périodique sans provision',
};

const orPlaceholder = (s: string | null | undefined): string =>
  s == null || s === '' ? PLACEHOLDER : s;

/** Métadonnées de rédaction (pas des données DPE) : laissées vides -> crochets à compléter. */
export interface AnnonceWriterMeta {
  agentName?: string | null;
  agencyName?: string | null;
  /**
   * Accroche fournie par l'assistant IA (facultatif). Présente et non vide -> remplace
   * l'accroche déterministe (section 1). Toutes les autres sections restent déterministes.
   */
  hookOverride?: string | null;
}

const AGENT_PLACEHOLDER = '[NOM prénom]';
const AGENCY_PLACEHOLDER = '[agence]';

/**
 * Rédige l'annonce en prose continue selon l'ordre imposé :
 * 0. introduction (agent/agence), 1. accroche, 2. description,
 * 3. infos locatives (si location), 4. mentions énergétiques obligatoires,
 * 5. mention Géorisques (obligatoire, vente + location), 6. formule de contact.
 *
 * Algorithme pur (aucune IA) : toute donnée absente -> `[À COMPLÉTER]` (DPE)
 * ou crochet dédié (métadonnées de rédaction, ex. `[agence]`).
 */
@Injectable()
export class AnnonceTextWriter {
  write(annonce: Annonce, meta: AnnonceWriterMeta = {}): string {
    const sections = [
      this.introduction(annonce, meta),
      this.resolveHook(annonce, meta),
      this.description(annonce.dpe),
      annonce.rental ? this.rentalInfo(annonce.rental) : null,
      this.energyMentions(annonce.dpe),
      this.georisquesNotice(),
      this.contactClosing(meta),
    ].filter((s): s is string => s !== null && s.length > 0);

    return sections.join('\n\n');
  }

  // 0. Introduction chaleureuse : agent + agence (complétés ou laissés en crochets).
  private introduction(annonce: Annonce, meta: AnnonceWriterMeta): string {
    const agent = meta.agentName?.trim() || AGENT_PLACEHOLDER;
    const agency = meta.agencyName?.trim() || AGENCY_PLACEHOLDER;
    const transaction = annonce.isRental ? 'la location' : 'la vente';
    return (
      `${agent} représentant(e) de l'agence ${agency} a le plaisir de vous ` +
      `présenter aujourd'hui un tout nouveau bien disponible de suite à ${transaction}.`
    );
  }

  // 5. Formule de contact (agence complétée ou laissée en crochet).
  private contactClosing(meta: AnnonceWriterMeta): string {
    const agency = meta.agencyName?.trim() || AGENCY_PLACEHOLDER;
    return `N'hésitez pas à nous contacter pour une visite au plus tôt, à bientôt chez ${agency}.`;
  }

  // 1. Accroche : override IA si fourni (section 1 uniquement), sinon version déterministe.
  private resolveHook(annonce: Annonce, meta: AnnonceWriterMeta): string {
    const override = meta.hookOverride?.trim();
    return override ? override : this.hook(annonce);
  }

  // 1bis. Accroche déterministe (2 à 4 lignes), sobre et factuelle.
  private hook(annonce: Annonce): string {
    const dpe = annonce.dpe;
    const type = dpe.propertyType ? PROPERTY_LABEL[dpe.propertyType] : PLACEHOLDER;
    const surface = dpe.livableSurfaceM2 != null ? `${dpe.livableSurfaceM2} m²` : null;
    const commune = orPlaceholder(dpe.municipality);
    const verb = annonce.isRental ? 'À louer' : 'À vendre';

    const surfacePart = surface ? ` de ${surface}` : '';
    return `${verb} : ${type}${surfacePart} située à ${commune}.`;
  }

  // 2. Description du bien — factuelle, sans rien inventer hors du DPE.
  private description(dpe: DpeReport): string {
    const type = dpe.propertyType ? PROPERTY_LABEL[dpe.propertyType] : PLACEHOLDER;
    const article = type === 'appartement' ? "Cet appartement" : 'Cette maison';
    const surface =
      dpe.livableSurfaceM2 != null ? `${dpe.livableSurfaceM2} m²` : PLACEHOLDER;
    const commune = orPlaceholder(dpe.municipality);

    const sentences = [
      `${article} offre une surface habitable de ${surface}, à ${commune}.`,
    ];

    // Chauffage principal (toujours présent) + secondaire (optionnel).
    const mainDesc = dpe.mainHeatingDescription
      ? ` (${dpe.mainHeatingDescription})`
      : '';
    sentences.push(
      `Chauffage principal : ${orPlaceholder(dpe.mainEnergy)}${mainDesc}.`,
    );

    // Ligne secondaire seulement si une énergie secondaire existe réellement
    // (l'ADEME duplique parfois la description n2 sans énergie n2 → on l'ignore).
    if (dpe.secondaryEnergy) {
      const secDesc = dpe.secondaryHeatingDescription
        ? ` (${dpe.secondaryHeatingDescription})`
        : '';
      sentences.push(`Chauffage secondaire : ${dpe.secondaryEnergy}${secDesc}.`);
    }

    return sentences.join(' ');
  }

  // 3. Informations locatives, dans l'ordre légal imposé.
  private rentalInfo(rental: RentalTerms): string {
    const parts: string[] = [];

    if (rental.furnishing === 'FURNISHED') {
      parts.push('Logement meublé.');
    }

    const rent = euro.format(rental.monthlyRentExcludingCharges.amount);
    const chargesAmount = euro.format(rental.charges.amount.amount);
    const cc = euro.format(
      rental.monthlyRentExcludingCharges.amount + rental.charges.amount.amount,
    );
    parts.push(
      `Loyer mensuel : ${rent}/mois hors charges, soit ${cc}/mois charges comprises (CC).`,
    );
    parts.push(
      `Charges locatives : ${chargesAmount}/mois (${CHARGES_MODE_LABEL[rental.charges.settlementMode]}).`,
    );

    if (rental.securityDeposit) {
      parts.push(`Dépôt de garantie : ${euro.format(rental.securityDeposit.amount)}.`);
    }

    parts.push(
      `Honoraires TTC à la charge du locataire : ${euro.format(rental.agencyFeesTtc.amount)}.`,
    );

    if (rental.inventoryFeesTtc) {
      parts.push(
        `Dont honoraires TTC pour l'état des lieux d'entrée : ${euro.format(rental.inventoryFeesTtc.amount)}.`,
      );
    }

    return parts.join(' ');
  }

  // 4. Mentions énergétiques obligatoires (phrase imposée, mot pour mot).
  private energyMentions(dpe: DpeReport): string {
    const energyLetter = orPlaceholder(dpe.energyClass?.letter);
    const consumption =
      dpe.energyConsumptionKwhM2Year != null
        ? String(dpe.energyConsumptionKwhM2Year)
        : PLACEHOLDER;
    const gesLetter = orPlaceholder(dpe.gesClass?.letter);
    const emissions =
      dpe.gesEmissionsKgCo2M2Year != null
        ? String(dpe.gesEmissionsKgCo2M2Year)
        : PLACEHOLDER;

    const sentences = [
      `Bien classé ${energyLetter} sur le plan de la performance énergétique ` +
        `(consommation : ${consumption} kWh/m²/an) et ${gesLetter} sur le plan ` +
        `des émissions de gaz à effet de serre (${emissions} kg CO₂/m²/an).`,
    ];

    if (dpe.isEnergySieve === true) {
      sentences.push('Logement à consommation énergétique excessive.');
    }

    if (dpe.annualEnergyCostMinEur != null && dpe.annualEnergyCostMaxEur != null) {
      const min = dpe.annualEnergyCostMinEur;
      const max = dpe.annualEnergyCostMaxEur;
      const year =
        dpe.energyPriceReferenceYear != null
          ? ` (prix moyens indexés sur l'année ${dpe.energyPriceReferenceYear})`
          : '';
      const amount =
        min === max
          ? `environ ${euro.format(min)}`
          : `entre ${euro.format(min)} et ${euro.format(max)}`;
      sentences.push(
        `Montant estimé des dépenses annuelles d'énergie pour un usage standard : ${amount} par an${year}.`,
      );
    }

    return sentences.join(' ');
  }

  // 5. Mention Géorisques — obligatoire (vente + location). Simple renvoi vers le site
  //    officiel : aucune donnée de zone de risque n'est extraite/affirmée ici.
  private georisquesNotice(): string {
    return (
      'Les informations sur les risques auxquels ce bien est exposé sont ' +
      'disponibles sur le site Géorisques : www.georisques.gouv.fr.'
    );
  }
}
