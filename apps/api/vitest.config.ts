import { defineConfig } from 'vitest/config';

/**
 * Config Vitest. Les tests unitaires instancient les classes directement
 * (`new Foo(mockedDep)`) plutôt que de passer par le conteneur DI de Nest —
 * aucune dépendance à `emitDecoratorMetadata` n'est requise à l'exécution des tests.
 */
export default defineConfig({
  test: {
    include: ['src/**/*.spec.ts'],
    environment: 'node',
    globals: false,
  },
});
