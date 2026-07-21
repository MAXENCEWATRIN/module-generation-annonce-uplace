import { InvalidRequestError } from '../../../../shared-kernel/domain/errors/invalid-request.error.js';

/** Une valeur de saisie est présente mais invalide. */
export class InvalidInputError extends InvalidRequestError {
  constructor(detail: string) {
    super(detail, 'Annonce');
  }
}
