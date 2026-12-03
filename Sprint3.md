# Calmind: entrega final (Sprint 3)

**TCC, Técnico em Desenvolvimento de Sistemas, SENAI-SP.** Apresentação em 04/12/2026.

Este arquivo é um índice: diz onde cada parte da entrega final está no repositório e como conferir. O sistema entregue é o código do commit `571501f`, de 01/12/2026.

## Visão geral

| Parte | Onde está |
|-------|-----------|
| API Laravel com MySQL | [`backend/`](backend/) |
| Painel web (administrador e psicólogo) | [`backend/resources/views/`](backend/resources/views/) |
| Aplicativo React Native (Expo), paciente e psicólogo | [`app/`](app/) |
| Repasse da Vercel para o servidor da API | [`proxy/`](proxy/) |
| Landing page | [`landing/`](landing/index.html) |
| Documento ABNT | [`CALMIND_ABNT.docx`](docs/documento-final/CALMIND_ABNT.docx) e [PDF](docs/documento-final/CALMIND_ABNT.pdf) |
| Manuais do usuário | [`docs/manual/`](docs/manual/README.md) |
| Relatório de testes | [`docs/testes/relatorio-de-testes.md`](docs/testes/relatorio-de-testes.md) |
| Requisitos | [`docs/documento-requisitos.md`](docs/documento-requisitos.md) |

## 1. O sistema entregue

Um aplicativo móvel único, com telas por papel, e um painel web, sobre a mesma API e o mesmo banco.

- **No app:** login, cadastro, aprovação de psicólogo, catálogo, convite, vínculo, consentimento geral e de IA, relatos por mês com calendário e humor do dia, relato privado, ditado no relato, tarefas, conversa com anexo e áudio, agenda, notificações dentro do app, medicação em uso, resumo por IA a pedido do psicólogo, perfil com foto e capa, tela de conta, telas sem vínculo, tempo de vínculo do paciente e quantidade de vínculos do psicólogo.
- **No painel web:** fila de aprovação de cadastros profissionais (administrador) e tarefas e agenda do psicólogo.
- **Publicação:** API em `https://calmind-api.vercel.app`, na alwaysdata com repasse pela Vercel ([hospedagem](docs/engenharia/hospedagem-alwaysdata.md)). O servidor contém apenas dados fictícios.

### Requisitos atendidos parcialmente

| Requisito | O que não foi feito |
|---|---|
| RF-16, notificações | Preferências por tipo e push |
| RF-28, lembrete de medicação | Envio no horário |
| RF-36, prontuário consolidado | Tela da linha do tempo; ela existe só na API |
| RNF-08 e RNF-53, execução dos testes | As regras têm testes automatizados, executados manualmente; não há execução a cada integração |

### Fora do produto entregue

Push, preferências e teto de notificação, chat em tempo real, detecção de conteúdo de risco, denúncias (RF-18, RF-45), exportação dos dados (RF-31), nova versão de termo pelo administrador (RF-46), rotina de exclusão (RF-47), aceite do contrato de serviço (RF-48), tela da linha do tempo do prontuário e tela da trilha de auditoria. São evolução futura. Ver as [limitações](docs/documento-requisitos.md#9-limitações-conhecidas) e as [decisões](docs/decisoes.md).

## 2. API e banco de dados

- **Rotas:** [`backend/routes/`](backend/routes/)
- **Controllers:** [`backend/app/Http/Controllers/`](backend/app/Http/Controllers/)
- **Regras de negócio:** [`backend/app/Services/`](backend/app/Services/)
- **Migrations e view `shared_reports`:** [`backend/database/migrations/`](backend/database/migrations/)
- **Contrato da API:** [`docs/api/contrato-api.md`](docs/api/contrato-api.md)
- **Coleção do Postman:** [`docs/api/Calmind.postman_collection.json`](docs/api/Calmind.postman_collection.json)
- **Arquitetura do backend:** [`docs/engenharia/arquitetura-backend.md`](docs/engenharia/arquitetura-backend.md)
- **Modelagem:** [MER](docs/diagramas/modelo-de-dados.md), [DER](docs/diagramas/der.md), [`schema.sql`](docs/diagramas/schema.sql) e [figuras](docs/diagramas/img/)

## 3. Aplicativo

- **Telas:** [`app/src/app/`](app/src/app/)
- **Módulo de API:** [`app/src/api/`](app/src/api/)
- **Design system:** [`app/src/design-system/`](app/src/design-system/)
- **Identidade visual e protótipo:** [`docs/identidade-visual.md`](docs/identidade-visual.md) e [telas do protótipo](docs/prototipo/telas-25-11/)

## 4. Como conferir

| Quero | Guia |
|---|---|
| Rodar a API | [setup do backend](docs/engenharia/setup-backend.md) |
| Rodar o app | [setup do frontend](docs/engenharia/setup-frontend.md) |
| Subir tudo numa máquina e gerar o APK | [rodar em outra máquina](docs/engenharia/rodar-em-outra-maquina.md) |
| Testar a API no Postman | importar a [coleção](docs/api/Calmind.postman_collection.json) e rodar pelo Runner |

```bash
# backend (dentro de backend/)
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan serve

# app (dentro de app/)
npm ci
cp .env.example .env
npx expo start
```

### Rodar os testes

```bash
# dentro de backend/
php artisan test

# dentro de app/
npm test
npx tsc --noEmit
npx eslint .
```

## 5. Testes

No código entregue, em 03/12/2026: [369 testes no backend](docs/testes/2026-12-03-php-artisan-test.txt) e [437 no app](docs/testes/2026-12-03-app.txt), todos passando, com `tsc` e lint sem erro. Coleção do Postman: [206 requisições, 388 asserções, 0 falhas](docs/testes/2026-11-29-newman-completo.txt), com IA simulada.

O [relatório de testes](docs/testes/relatorio-de-testes.md) diz o que foi testado, o resultado e o que não foi testado. O isolamento dos relatos privados está em [`ReportPrivacyTest.php`](backend/tests/Feature/ReportPrivacyTest.php).

## 6. Comportamentos conhecidos

- Na aba Consultas do prontuário, a ordem é da mais antiga para a mais nova, e a próxima fica no fim.
- Os lembretes são criados quando o app consulta as notificações, porque não há agendador.
- Em Xiaomi com modo escuro, o MIUI escurece a tela de abertura.

## 7. Documentação

- **Documento ABNT:** [`docs/documento-final/`](docs/documento-final/README.md)
- **Requisitos:** [`docs/documento-requisitos.md`](docs/documento-requisitos.md)
- **Decisões:** [`docs/decisoes.md`](docs/decisoes.md)
- **Pesquisa de campo:** [`docs/pesquisa/`](docs/pesquisa/) e [documento base](docs/documento-base-sprint1.md)
- **Modelo de negócio:** [`docs/modelo-de-negocio-calmind.md`](docs/modelo-de-negocio-calmind.md)
- **Política de retenção:** [`docs/politica-de-retencao.md`](docs/politica-de-retencao.md)
- **Engenharia (regras e convenções):** [`docs/engenharia/`](docs/engenharia/README.md)
- **Apresentação:** [`docs/apresentacao/`](docs/apresentacao/README.md)

As entregas anteriores estão nas branches [`sprint/1`](https://github.com/rbrecci/Calmind/tree/sprint/1) e [`sprint/2`](https://github.com/rbrecci/Calmind/tree/sprint/2).
