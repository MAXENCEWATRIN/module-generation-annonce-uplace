import { InvalidRequestError } from '../../../../shared-kernel/domain/errors/invalid-request.error.js';

/** Au moins une information obligatoire pour démarrer la génération est absente. */
export class MissingRequiredInputError extends InvalidRequestError {
  constructor(missingFields: string[]) {
    super(
      `Informations obligatoires manquantes : ${missingFields.join(', ')}.`,
      'Annonce',
      { missingFields },
    );
  }
}
