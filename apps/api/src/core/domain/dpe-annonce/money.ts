import { MoneyDto } from '@uplace/shared';
import { InvalidInputError } from './errors/invalid-input.error.js';

/** Montant monétaire en euros, positif, arrondi au centime. */
export class Money {
  private constructor(public readonly amount: number) {}

  static fromEuros(value: number, fieldLabel = 'montant'): Money {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
      throw new InvalidInputError(
        `Le ${fieldLabel} doit être un nombre positif (reçu : ${String(value)}).`,
      );
    }
    return new Money(Math.round(value * 100) / 100);
  }

  toDto(): MoneyDto {
    return { amount: this.amount, currency: 'EUR' };
  }
}
