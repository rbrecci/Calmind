# Evidências de teste

Saídas datadas de execução, com o comando usado.

**[Relatório de testes da Sprint 3](relatorio-de-testes.md)** (escrito em 29/11, atualizado em 03/12): o que foi testado, o resultado e o que não foi testado.

## Mais recentes

| Evidência | O que prova | Resultado |
|-----------|-------------|-----------|
| [php artisan test, 03/12](2026-12-03-php-artisan-test.txt) | Suíte do backend no código congelado | 369 testes, 5570 asserções |
| [npm test, tsc e lint, 03/12](2026-12-03-app.txt) | App no código congelado | 437 testes; tsc e lint sem erro |
| [php artisan test, 29/11](2026-11-29-php-artisan-test.txt) | Suíte do backend, com o `ReportPrivacyTest` (RNF-08) | 364 testes, 5539 asserções |
| [npm test, tsc e lint, 29/11](2026-11-29-app.txt) | App, antes do commit `db97f62` (a suíte passou depois a 445 testes) | 444 testes; tsc sem erro; lint com 0 erros e 1 aviso |
| [Newman, coleção completa, 29/11](2026-11-29-newman-completo.txt) | Pastas 01 a 14 numa execução só, já com anexo na conversa, contra a API local no commit `894433d`, banco `calmind_test`. **A IA foi simulada** | 206 requisições, 388 asserções, 0 falhas |
| [Newman, pastas 01 a 14, 27/11](2026-11-27-newman-ajustes-app.txt) | Coleção com humor do dia, período dos relatos, `bond_days` e `active_bonds` | Pasta 01: 9 requisições, 15 asserções. Pastas 02 a 14: 192 requisições, 360 asserções. 0 falhas |
| [Newman, pastas 01 a 14, 26/11](2026-11-26-newman-completo.txt) | Coleção do Postman com medicação, análise por IA e prontuário. **A IA foi simulada** (`AI_PROVIDER=simulated`): prova o fluxo e as regras, não o Gemini | Pasta 01: 9 requisições, 15 asserções. Pastas 02 a 14: 185 requisições, 347 asserções. 0 falhas |
| [Roteiro cruzado, testes e APK, 04/11](2026-11-04-roteiro-rnf-61.md) | RNF-61 com o app no Expo web | 18 de 18 verificações; 242 testes do backend; 161 do app; APK não executado em aparelho |
| [php artisan test, 29/10](2026-10-29-php-artisan-test-fechamento.txt) | Suíte do backend | 220 testes, 3835 asserções |
| [Newman, pastas 01 a 10, 29/10](2026-10-29-newman-fechamento.txt) | Coleção contra a API real, sem fixture de aceite (duas execuções) | 119 requisições, 228 asserções, 0 falhas |

## Sprint 2 (23/10/2026)

| Evidência | O que prova | Resultado |
|-----------|-------------|-----------|
| [php artisan test](2026-10-23-php-artisan-test.txt) | Suíte do backend, com o `ReportPrivacyTest` (RNF-08) | 197 testes, 3556 asserções |
| [Newman A/C/D/E/F](2026-10-23-newman-blocos-a-c-d-e-f-02.txt) | Coleção contra a API real ([runner](../api/rodar-newman-sprint2.ps1)) | 55 requisições, 105 asserções, 0 falhas |
| [npm test, tsc e lint](2026-10-23-app-npm-test.txt) | App | 66 testes, tsc e lint sem erro |
| [Roteiro I2](2026-10-23-roteiro-i2.md), com [capturas](capturas-i2/) | Aprovação no painel web aparece no app | Ver o roteiro |
| [Capturas do app](capturas-app/) | Telas no Expo web | Ver a pasta |
| [Resumo da validação](2026-10-23-resumo-validacao-sprint2.md) | Falhas, correções e limites da rodada | Ver o resumo |

## Histórico (não use como prova de sucesso)

- [Newman A a F](2026-10-23-newman-blocos-a-b-c-d-e-f.txt): incluiu a pasta B por engano e terminou com 55 falhas.
- [Newman A/C/D/E/F, primeiro runner](2026-10-23-newman-blocos-a-c-d-e-f.txt): parou depois da pasta A.
- [Newman A/D/E](2026-10-21-newman-blocos-a-d-e.txt), [Newman F](2026-10-22-newman-bloco-f.txt) e [rodada de 22/10](2026-10-22-sprint2.txt): superadas.

## Limites declarados

- O app foi verificado no Expo web nestas evidências; não há evidência versionada em celular físico. O teste manual de 29/11 no aparelho está só descrito no [relatório](relatorio-de-testes.md#6-teste-manual-no-aparelho-2911).
- A rodada de 04/11 não tem saída bruta nem script versionados.
- Provas do modelo no banco: [`testes-do-modelo.sql`](../diagramas/testes-do-modelo.sql).
