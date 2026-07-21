import {
  ChargeSettlementMode,
  FurnishingType,
  RentalInfoDto,
} from '@uplace/shared';
import { Money } from './money.js';

/**
 * Conditions locatives légalement obligatoires dans une annonce de location
 * (loi n° 89-462 + décret encadrement des annonces).
 */
export class RentalTerms {
  constructor(
    public readonly furnishing: FurnishingType,
    public readonly monthlyRentExcludingCharges: Money,
    public readonly charges: {
      amount: Money;
      settlementMode: ChargeSettlementMode;
    },
    public readonly agencyFeesTtc: Money,
    public readonly securityDeposit: Money | null,
    public readonly inventoryFeesTtc: Money | null,
  ) {}

  toDto(): RentalInfoDto {
    return {
      furnishing: this.furnishing,
      monthlyRentExcludingCharges: this.monthlyRentExcludingCharges.toDto(),
      charges: {
        amount: this.charges.amount.toDto(),
        settlementMode: this.charges.settlementMode,
      },
      securityDeposit: this.securityDeposit?.toDto() ?? null,
      agencyFeesTtc: this.agencyFeesTtc.toDto(),
      inventoryFeesTtc: this.inventoryFeesTtc?.toDto() ?? null,
    };
  }
}
