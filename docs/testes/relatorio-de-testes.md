# Relatório de testes do Calmind

Sprint 3. Escrito em 29/11/2026 e atualizado em 03/12/2026. Reúne as evidências desta pasta.

## 1. Resumo

| O que | Quando | Resultado | Evidência |
|---|---|---|---|
| **Suíte do backend, no código congelado** | 03/12 | 369 testes, 5570 asserções, todos passando | [saída](2026-12-03-php-artisan-test.txt) |
| **App, no código congelado** (`npm test`, `tsc`, lint) | 03/12 | 437 testes, todos passando; `tsc` e lint sem erro | [saída](2026-12-03-app.txt) |
| Suíte do backend (`php artisan test`) | 29/11 | 364 testes, 5539 asserções, todos passando | [saída](2026-11-29-php-artisan-test.txt) |
| Suíte do app (`npm test`) | 29/11 | 444 testes em 59 grupos, todos passando | [saída](2026-11-29-app.txt) |
| Checagem de tipos (`npx tsc --noEmit`) | 29/11 | Sem erro | [saída](2026-11-29-app.txt) |
| Lint (`npx eslint .`) | 29/11 | 0 erros e 1 aviso, em arquivo gerado que não entra no git | [saída](2026-11-29-app.txt) |
| Coleção do Postman (Newman), pastas 01 a 14 | 29/11 | 206 requisições, 388 asserções, 0 falhas, com IA simulada | [saída](2026-11-29-newman-completo.txt) |
| Roteiro cruzado do RNF-61 | 04/11 | 18 de 18 verificações, com o app na versão web | [registro](2026-11-04-roteiro-rnf-61.md) |
| Teste manual em celular | 29/11 | Ver a seção 6 | Informado pela equipe, sem evidência versionada |

As duas suítes de 29/11 rodaram sobre o commit `9705052`, e a coleção do Postman sobre o `894433d`.

O código congelado (`571501f`) é posterior a essas rodadas: inclui a retirada de compartilhamento sem vínculo ativo (`db97f62`) e o code review de 01/12, que adicionou e removeu testes. As suítes foram rodadas de novo em 03/12, com PHP 8.4.1, MySQL 8.0.40 temporário e Node 24.12.0. A coleção do Postman não foi rodada de novo. As seções 3 a 5 detalham a rodada de 29/11.

**Leia junto a seção 7:** ela diz o que não foi testado e até onde cada resultado vale.

## 2. Como foi testado

| Nível | Ferramenta | O que alcança | Dados |
|---|---|---|---|
| Testes de funcionalidade do backend | PHPUnit, pelo `php artisan test` | Rotas da API e do painel web, regras de negócio, autorização e banco | MySQL local, banco `calmind_test`. PHP 8.2.12 |
| Testes do app | `node --test` | Regras, cálculos, clientes HTTP e mocks do app, sem desenhar tela | Dados fictícios em memória. Node 24.15.0 |
| Checagem estática do app | TypeScript e ESLint | Tipos e padrão de código | Código-fonte |
| Contrato da API | Coleção do Postman rodada pelo Newman | Requisições reais contra a API em execução local | Em 29/11, banco `calmind_test` recriado com a massa do seed; dados fictícios |
| Roteiro cruzado | Navegador Edge dirigido por script | Painel web e app web usando a mesma API | Dados fictícios |
| Teste manual | Celular Android 13 | APK de release contra a API publicada | Dados fictícios |

Para repetir:

```bash
cd app && npm test && npx tsc --noEmit && npx eslint .
cd backend && php artisan optimize:clear && php artisan test
```

Os testes do backend recriam o banco `calmind_test` e precisam do MySQL ligado.

## 3. Suíte do backend

364 testes em 34 classes, agrupados aqui por assunto.

| Assunto | Classes | Testes |
|---|---|---|
| Conta, sessão e papéis | `AuthTest`, `RoleMiddlewareTest`, `SuspendedRoleAccessTest`, `PsychologistPanelLoginTest`, `ApiExceptionTest`, `TrustedProxyTest` | 53 |
| Cadastro profissional e aprovação | `PsychologistRegistrationTest`, `AdminDashboardTest`, `PsychologistApprovalReportTest` | 19 |
| Convite, vínculo, catálogo e consentimento | `BondTest`, `PatientDirectoryTest`, `ConsentApiTest`, `ConsentTermMoodTest`, `GuardianConsentTest` | 75 |
| Relatos, privacidade e humor | `ReportPrivacyTest`, `ReportTest`, `MoodTest` | 61 |
| Tarefas, agenda e painel web do psicólogo | `TaskTest`, `AppointmentTest`, `PsychologistTaskWebTest`, `PsychologistAppointmentWebTest` | 38 |
| Conversa, anexos e notificações | `MessageTest`, `MessageAttachmentTest`, `NotificationTest` | 28 |
| Medicação, IA, prontuário e auditoria | `MedicationTest`, `AnalysisTest`, `GeminiRotationTest`, `PatientRecordTest`, `AuditLogAppendOnlyTest` | 51 |
| Foto de perfil e capa | `ProfileImageTest` | 16 |
| Fundação e massa de demonstração | `FoundationTest`, `ClosingDemoSeederTest`, `PresentationSeederTest`, `ScaleDemoSeederTest` | 23 |

## 4. Suíte do app

444 testes na rodada versionada (445 depois do `db97f62`, ver a seção 1), agrupados pela pasta em `app/src/`.

| Pasta | O que cobre | Testes |
|---|---|---|
| `api/` | Clientes HTTP e mocks dos dois lados | 102 |
| `design-system/` | Calendário, datas, paginação, contadores, cores e tipografia | 98 |
| `patient/` | Vínculo, consentimento, relatos, tarefas, agenda, conversa, ditado, medicação e notificações | 76 |
| `psychologist/` | Regras do prontuário, conversa, medicação, resumos e documento do cadastro | 69 |
| `conversation/` | Anexo, redução de imagem, gravação e reprodução de áudio | 38 |
| `auth/` e `session/` | Cadastro, contas de teste e retomada da sessão | 38 |
| `catalog/`, `profile/` e `medication/` | Filtros do catálogo, foto e capa, textos de medicação | 23 |

Esses testes não desenham telas. Aparência e toque só foram vistos no navegador e no teste manual.

## 5. Testes que provam as garantias do produto

### 5.1 Relato privado nunca chega ao psicólogo (RNF-08)

É o teste mais importante do projeto: [`ReportPrivacyTest`](../../backend/tests/Feature/ReportPrivacyTest.php), 23 testes, todos passando em 29/11. Ele monta uma massa com relatos privados, compartilhados e retirados e confere que:

- a lista do psicólogo devolve exatamente os relatos compartilhados, e o total conta só eles, em qualquer página;
- relato privado, retirado ou fora do alcance daquele psicólogo responde o mesmo 404 de um relato que não existe;
- o prontuário consolidado não deixa rastro de relato privado;
- o pacote enviado à IA contém só relatos compartilhados (o envio é interceptado no teste);
- toda rota de psicólogo e de administrador está classificada, e uma rota nova sem classificação derruba a suíte;
- uma varredura do código recusa classe fora do lado do paciente que toque a tabela de relatos;
- o texto do relato está cifrado no banco, e a view `shared_reports` esconde o privado mesmo lida direto.

O RNF-08 também cita rotinas de exportação. Não existe exportação no sistema, então essa parte não tem o que testar.

### 5.2 A IA só age quando o psicólogo pede

Em `AnalysisTest`: a IA não é chamada sem pedido explícito; sem consentimento de IA vigente nada é lido nem enviado; sugestão não confirmada não entra na lista e não chega ao paciente; descartar apaga o texto; sugestão não revisada expira; confirmar registra autor e origem. O provedor de IA é simulado ou interceptado nesses testes: eles provam as regras, não a qualidade do texto gerado.

### 5.3 A plataforma não prescreve

Em `MedicationTest`: origem da prescrição e horários são obrigatórios; o paciente confirma antes de a medicação ficar ativa; o psicólogo não reativa medicação suspensa; o lembrete nunca presume que a dose foi tomada. No app, `medication.test.ts` confere que o aviso de que a prescrição é do médico aparece inclusive com a lista vazia.

### 5.4 Escolha do profissional sem preço, nota nem ranking

Em `BondTest`: o catálogo só traz os campos públicos do perfil, não tem chave de preço, nota ou classificação, é ordenado por nome e só lista profissional aprovado, publicado e ativo.

### 5.5 Outras garantias de segurança

| Garantia | Teste |
|---|---|
| Login bloqueado após cinco falhas | `AuthTest` |
| Sessão expira por inatividade (29 minutos vale, 31 não) e sair invalida todos os tokens (RNF-09) | `AuthTest` |
| Código de convite sem caracteres ambíguos, de uso único, com limite de tentativas (RNF-05 e RNF-06) | `BondTest`. A amostra é de 300 códigos; o critério do RNF-05 fala em 10.000 |
| Conta suspensa perde o acesso mesmo com token antigo | `SuspendedRoleAccessTest` |
| Anexo guardado cifrado, sem o nome original, e só baixado por quem participa da conversa | `MessageAttachmentTest` |
| Trilha de auditoria só aceita inclusão (RNF-04) | `AuditLogAppendOnlyTest` |

## 6. Teste manual no aparelho (29/11)

Um celular com Android 13, APK de release, contra a API publicada. **O resultado foi informado pela equipe e não tem captura, gravação nem registro versionado.**

Funcionaram:

- topo da tela Início;
- conversa longa: abre na última mensagem e carrega as anteriores ao rolar;
- conversa do psicólogo;
- resumo por IA de ponta a ponta com o servidor;
- pop-up de parar de compartilhar relato;
- tela de medicação carregando os registros;
- áudio na conversa;
- anexo de imagem e de PDF;
- ditado no relato;
- troca de foto e de capa.

Não foram informados como testados: confirmar, recusar e suspender medicação no aparelho.

## 7. Limites e o que não foi testado

### Não testado

- No celular, se um vínculo recusado aparece como "Conversa anterior".
- Execução a cada integração (RNF-08 e RNF-53, atendidos parcialmente). As regras têm testes automatizados, executados manualmente; não há execução a cada integração nem bloqueio em caso de falha.
- Envio do documento do CRP no cadastro do psicólogo, pelo celular.
- iPhone.
- Leitor de tela.
- Roteiro do RNF-61 depois dos redesenhos das telas. O resultado de 04/11 é de antes deles.
- Confirmar, recusar e suspender medicação no aparelho.

Também não há, neste repositório, evidência de:

- teste em outro modelo de celular ou outra versão do Android;
- teste de carga ou de desempenho com muitos usuários ao mesmo tempo;
- teste de invasão feito por terceiro;
- teste de uso do app com pessoas de fora da equipe.

### Limites das evidências

- **Postman:** a rodada de 29/11 foi contra a API local, no servidor embutido do PHP, com banco de teste recriado. Ela não exercita o servidor publicado, o proxy nem o app, e cobre só o que a coleção pede e confere. A coleção não passa pelo painel web.
- **IA:** as rodadas de 26/11 e 29/11 do Newman usaram IA simulada: provam o fluxo e as regras, não o Gemini. A saída de 27/11 não registra o provedor. O teste manual de 29/11 também não tem registro de qual provedor respondeu.
- **RNF-61:** o roteiro de 04/11 usou o app na versão web, não o celular, e não tem saída bruta nem script versionados.
- **App:** os testes cobrem regras e comunicação com a API, não a aparência das telas. A retirada de compartilhamento sem vínculo ativo (`db97f62`) não entrou no teste manual no aparelho.
- **Backend:** os testes rodam em ambiente local, com banco de teste. Eles não provam a configuração do servidor publicado.
- **Requisitos não funcionais:** este relatório não é uma conferência requisito a requisito. Os que dependem de inspeção do servidor, como o tráfego cifrado (RNF-01), não têm evidência aqui.

## 8. Evidências anteriores

O histórico das rodadas, inclusive as que falharam e foram corrigidas, está no [índice desta pasta](README.md). A correção das falhas da Sprint 2 está descrita no [resumo da validação de 23/10](2026-10-23-resumo-validacao-sprint2.md). As provas do modelo no banco estão em [`testes-do-modelo.sql`](../diagramas/testes-do-modelo.sql).
