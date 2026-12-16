// Exercita a mesma jornada com o painel compilado entregue pelo NestJS.
process.env.FASTCONTEUDO_TEST_SAME_ORIGIN = '1';
await import('./journey.mjs');
