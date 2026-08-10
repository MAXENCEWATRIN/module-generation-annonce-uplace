import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';
import {
  ChargeSettlementMode,
  FurnishingType,
  TransactionType,
} from '@uplace/shared';

const TRANSACTION_TYPES: TransactionType[] = ['SALE', 'RENTAL'];
const FURNISHING_TYPES: FurnishingType[] = ['FURNISHED', 'UNFURNISHED'];
const CHARGE_MODES: ChargeSettlementMode[] = [
  'PROVISIONS_WITH_ANNUAL_ADJUSTMENT',
  'LUMP_SUM',
  'PERIODIC_PAYMENT_NO_PROVISION',
];

/** Transforme une valeur multipart (string) en nombre ; '' / null -> undefined. */
const toNumber = ({ value }: { value: unknown }): number | undefined => {
  if (value === '' || value == null) return undefined;
  const n = Number(value);
  return Number.isNaN(n) ? (value as number) : n; // NaN laissé tel quel -> @IsNumber rejette
};

/**
 * Corps multipart/form-data partagé par les deux query-handlers (generate-annonce,
 * prettify-annonce) — la forme de la requête est identique, seule la réponse diffère.
 * NB : le caractère obligatoire des champs locatifs dépend de `transactionType`
 * et est validé côté domaine (erreur métier 400), pas ici.
 */
export class AnnonceRequestDto {
  @IsIn(TRANSACTION_TYPES, {
    message: 'transactionType doit valoir SALE ou RENTAL.',
  })
  transactionType!: TransactionType;

  @IsOptional()
  @IsIn(FURNISHING_TYPES, {
    message: 'furnishing doit valoir FURNISHED ou UNFURNISHED.',
  })
  furnishing?: FurnishingType;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @Matches(/^[0-9A-Z]{13}$/, {
    message: 'numeroDpe doit comporter 13 caractères alphanumériques.',
  })
  numeroDpe?: string;

  /** Métadonnées de rédaction (prettify) : non renseignées -> crochets à compléter. */
  @IsOptional()
  @IsString()
  @MaxLength(120)
  agentName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  agencyName?: string;

  @IsOptional()
  @Transform(toNumber)
  @IsNumber({}, { message: 'monthlyRentExcludingCharges doit être un nombre.' })
  @Min(0)
  monthlyRentExcludingCharges?: number;

  @IsOptional()
  @Transform(toNumber)
  @IsNumber({}, { message: 'chargesAmount doit être un nombre.' })
  @Min(0)
  chargesAmount?: number;

  @IsOptional()
  @IsIn(CHARGE_MODES, {
    message:
      'chargesSettlementMode invalide (PROVISIONS_WITH_ANNUAL_ADJUSTMENT | LUMP_SUM | PERIODIC_PAYMENT_NO_PROVISION).',
  })
  chargesSettlementMode?: ChargeSettlementMode;

  @IsOptional()
  @Transform(toNumber)
  @IsNumber({}, { message: 'agencyFeesTtc doit être un nombre.' })
  @Min(0)
  agencyFeesTtc?: number;

  @IsOptional()
  @Transform(toNumber)
  @IsNumber({}, { message: 'securityDeposit doit être un nombre.' })
  @Min(0)
  securityDeposit?: number;

  @IsOptional()
  @Transform(toNumber)
  @IsNumber({}, { message: 'inventoryFeesEntry doit être un nombre.' })
  @Min(0)
  inventoryFeesEntry?: number;

  /**
   * Assistant de rédaction (prettify) : true -> l'accroche est générée par l'IA.
   * Envoyé en multipart -> normalisé depuis 'true'/'false'/'1'/'0'.
   */
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string'
      ? ['true', '1', 'yes', 'on'].includes(value.trim().toLowerCase())
      : value,
  )
  @IsBoolean({ message: 'useAssistant doit être un booléen.' })
  useAssistant?: boolean;

  /** Consigne libre pour l'assistant (bornée). */
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  assistantBrief?: string;
}
