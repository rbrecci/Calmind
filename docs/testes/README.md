# Evidências de teste

Saídas datadas de execução, com o comando usado.

**[Relatório de testes](relatorio-de-testes.md):** o que foi testado, o resultado e o que não foi testado.

| Evidência | O que prova | Resultado |
|-----------|-------------|-----------|
| [php artisan test, 03/12](2026-12-03-php-artisan-test.txt) | Suíte do backend no código entregue | 369 testes, 5570 asserções |
| [npm test, tsc e lint, 03/12](2026-12-03-app.txt) | App no código entregue | 437 testes; tsc e lint sem erro |
| [php artisan test, 29/11](2026-11-29-php-artisan-test.txt) | Suíte do backend, com o `ReportPrivacyTest` (RNF-08) | 364 testes, 5539 asserções |
| [npm test, tsc e lint, 29/11](2026-11-29-app.txt) | App, antes do commit `db97f62` | 444 testes; tsc sem erro; lint com 0 erros e 1 aviso |
| [Newman, coleção completa, 29/11](2026-11-29-newman-completo.txt) | Pastas 01 a 14 numa execução só, contra a API local no commit `894433d`, banco `calmind_test`. **A IA foi simulada** | 206 requisições, 388 asserções, 0 falhas |
| [Roteiro cruzado, 04/11](2026-11-04-roteiro-rnf-61.md) | RNF-61 com o app no Expo web | 18 de 18 verificações |

As rodadas das fases anteriores estão na branch `sprint/2` (23/10) e no histórico de commits.

## Limites declarados

- O app foi verificado no Expo web nestas evidências; não há evidência versionada em celular físico. O teste manual de 29/11 no aparelho está só descrito no [relatório](relatorio-de-testes.md#6-teste-manual-no-aparelho-2911).
- A rodada de 04/11 não tem saída bruta nem script versionados.
- Provas do modelo no banco: [`testes-do-modelo.sql`](../diagramas/testes-do-modelo.sql).
