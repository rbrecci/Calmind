# Calmind: estado final da entrega

Sprint 3. Estado em 03/12/2026. **Apresentação: sexta 04/12/2026.**

## Congelamento

O desenvolvimento do Calmind está encerrado. O produto entregue é o código do commit `571501f` (01/12/2026), com congelamento declarado em 03/12/2026. Até o fim da apresentação, em 04/12, o código só muda se uma falha impedir a demonstração; a mudança exige novo APK, novo ensaio do roteiro e registro do commit. Depois disso não há exceções. Fora esse caso, commits posteriores alteram apenas documentação e textos da landing.

O servidor publicado foi atualizado em 01/12, com o mesmo código, e o banco foi limpo.

## APK da apresentação

O APK da apresentação, gerado em 01/12, inclui o menu de logins de demonstração, com a senha de demonstração embutida. Ele não é distribuído fora da equipe. O servidor contém apenas dados fictícios.

## Entregáveis

| Entregável | Estado |
|---|---|
| Sistema | Entregue e congelado, com RF-16, RF-28, RF-36, RNF-08 e RNF-53 parciais |
| [Relatório de testes](../testes/relatorio-de-testes.md) | Escrito em 29/11 e atualizado em 03/12 com as suítes do código congelado |
| [Documento ABNT](../documento-final/README.md) | O arquivo versionado descreve o estado de 23/10 |
| [Manuais do usuário](../manual/README.md) | Escritos e conferidos no código em 29/11. Os passos não foram seguidos um a um no celular |
| [Apresentação](../apresentacao/README.md) | 04/12. Não há arquivo de slides no repositório |

## O sistema entregue

**No app (API real):** login, cadastro, aprovação de psicólogo, catálogo, convite, vínculo, consentimento geral e de IA, relatos por mês com calendário e humor do dia, ditado no relato, tarefas, chat com anexo e áudio, agenda, notificações dentro do app, medicação em uso, resumo por IA, perfil com foto e banner, tela de conta, telas sem vínculo, carregamento em esqueleto, tempo de vínculo do paciente e quantidade de vínculos do psicólogo.

## Requisitos Must parciais

| Requisito | O que falta |
|---|---|
| RF-16, notificações | Preferências por tipo e push |
| RF-28, lembrete de medicação | Envio no horário |
| RF-36, prontuário consolidado | Tela da linha do tempo; ela existe só na API |

Também são parciais o RNF-08 e o RNF-53. As regras têm testes automatizados, executados manualmente; não há execução a cada integração nem bloqueio em caso de falha.

O texto completo de cada status está no [documento de requisitos](../documento-requisitos.md). O repositório não traz a conferência, um a um, dos demais requisitos Must.

## Fora do produto entregue

Push, preferências e teto de notificação, chat em tempo real, detecção de conteúdo de risco, denúncias (RF-18, RF-45), exportação dos dados (RF-31), nova versão de termo pelo administrador (RF-46), rotina de exclusão (RF-47), aceite do contrato de serviço (RF-48), tela da linha do tempo do prontuário, tela da trilha de auditoria e a "sequência de dias" do protótipo. São evolução futura. Ver as [limitações](../documento-requisitos.md#9-limitações-conhecidas).

## Testes

No código congelado, em 03/12: [369 testes no backend](../testes/2026-12-03-php-artisan-test.txt) e [437 no app](../testes/2026-12-03-app.txt), todos passando, com `tsc` e lint sem erro. A coleção do Postman foi rodada pela última vez em 29/11, antes do code review de 01/12: [206 requisições, 388 asserções, 0 falhas](../testes/2026-11-29-newman-completo.txt), com IA simulada. Roteiro do [RNF-61](../testes/2026-11-04-roteiro-rnf-61.md): 18 de 18 em 04/11, antes dos redesenhos.

**Não testado:** iPhone; envio do documento do CRP pelo celular; leitor de tela; roteiro do RNF-61 depois dos redesenhos; confirmar, recusar e suspender medicação no aparelho; no celular, se um vínculo recusado aparece como "Conversa anterior".

## Comportamentos conhecidos

- Em 27/11 o app caiu com `Maximum update depth exceeded` nas abas do psicólogo. A causa provável foi corrigida (o layout desmontava a navegação a cada atualização do acesso), mas a queda não foi reproduzida. Para diagnosticar: `adb shell dumpsys dropbox --print data_app_crash`.
- Na aba Consultas do prontuário, a ordem é da mais antiga para a mais nova, e a próxima fica no fim.
- Os lembretes são criados quando o app consulta as notificações, porque não há agendador.
- Em Xiaomi com modo escuro, o MIUI escurece a tela de abertura.

## Avisos

- O [checklist da apresentação](../engenharia/ambiente-apresentacao.md) cobre o APK, os planos de contingência e a manhã do dia.
- `backend/.env` e `app/.env.local` não estão no git. A `APP_KEY` do servidor cifra relatos e mensagens.
- Só dados fictícios, inclusive nos prints. Eles são apagados conforme a [política de retenção](../politica-de-retencao.md).
