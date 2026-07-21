import { InvalidRequestError } from '../../../../shared-kernel/domain/errors/invalid-request.error.js';

/** Le PDF fourni est absent, corrompu ou non exploitable. */
export class InvalidPdfError extends InvalidRequestError {
  constructor(reason: string) {
    super(`Le fichier PDF fourni est invalide ou illisible : ${reason}`, 'Annonce');
  }
}
