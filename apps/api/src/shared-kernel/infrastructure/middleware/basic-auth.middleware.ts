import { timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { BasicAuthCredentials } from '../../../config/deployment.config.js';
import { ProblemDetails } from '../../domain/errors/base-http.error.js';

/**
 * Authentification HTTP Basic protégeant l'INTÉGRALITÉ du service (front servi, API,
 * Swagger). Destinée aux déploiements de démonstration : le module n'a pas de notion
 * d'utilisateur, mais exposer l'API sans filtre reviendrait à laisser n'importe qui
 * consommer les quotas ADEME et le crédit du fournisseur d'assistant.
 *
 * Ce n'est PAS un mécanisme d'authentification applicative : à retirer lors de la fusion
 * dans `uplace-app`, qui apporte ses propres guards.
 */
export function basicAuthMiddleware({ user, password }: BasicAuthCredentials) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const header = req.headers.authorization ?? '';

    if (header.startsWith('Basic ')) {
      const decoded = Buffer.from(header.slice('Basic '.length), 'base64').toString('utf8');
      const separator = decoded.indexOf(':');
      if (separator !== -1) {
        // Les deux comparaisons sont évaluées systématiquement (pas de court-circuit)
        // pour ne pas révéler par le temps de réponse laquelle a échoué.
        const userOk = safeEqual(decoded.slice(0, separator), user);
        const passwordOk = safeEqual(decoded.slice(separator + 1), password);
        if (userOk && passwordOk) {
          next();
          return;
        }
      }
    }

    const problem: ProblemDetails = {
      code: 'UNAUTHORIZED',
      status: 401,
      title: 'Authentification requise',
      detail: "Ce déploiement de démonstration est protégé par un identifiant et un mot de passe.",
      timestamp: new Date().toISOString(),
    };
    // Déclenche l'invite de saisie du navigateur.
    res.setHeader('WWW-Authenticate', 'Basic realm="Module annonce Uplace", charset="UTF-8"');
    res.status(401).json(problem);
  };
}

/** Comparaison à temps constant (les longueurs, elles, restent observables). */
function safeEqual(a: string, b: string): boolean {
  const bufferA = Buffer.from(a, 'utf8');
  const bufferB = Buffer.from(b, 'utf8');
  if (bufferA.length !== bufferB.length) return false;
  return timingSafeEqual(bufferA, bufferB);
}
