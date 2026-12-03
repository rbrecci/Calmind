# Decisões

**Calmind**: Saúde Mental & Acolhimento. Estado final, 03/12/2026.

> Todas as decisões do projeto estão fechadas. A numeração não é reaproveitada.

| # | Decisão | Fechada em | Onde vive |
|---|---------|-----------|-----------|
| DA-01 | **Hospedagem:** API na alwaysdata, acessada pelo repasse `https://calmind-api.vercel.app`. O notebook com ngrok (decisão de 23/11) passa a ser o plano B | 27/11, após os testes de aceite | [hospedagem](../engenharia/hospedagem-alwaysdata.md) e [ambiente da apresentação](../engenharia/ambiente-apresentacao.md) |
| DA-02 | Identificador do pacote: `com.tccsenai.calmind` | 04/11 | `app/app.json` |
| DA-03 | HTTP sem TLS foi liberado em 04/11 só para demonstração e voltou a ser bloqueado com o HTTPS (`usesCleartextTraffic: false`) | 23/11 | `app/app.json` |
| DA-04 | IA: Google Gemini, chave só no `.env` do servidor | 26/11 | [contrato, 3.8.9](../api/contrato-api.md) |
| DA-05 | Board do Scrum no Miro | 27/08 | Miro |
| DA-06 | Data na API com offset `-03:00` | 02/10 | [arquitetura](../engenharia/arquitetura-backend.md) |
| DA-07 | `meta` das listas: `{total, page, per_page}` | 02/10 | [arquitetura](../engenharia/arquitetura-backend.md) |
| DA-08 | Convite: 8 caracteres, 7 dias, uso único, revogável | 02/10 | [regras invioláveis](../engenharia/regras-inviolaveis.md) |
| DA-09 | Documento ABNT em Word (`.docx`), versionado no repositório | 23/10 | [documento final](../documento-final/README.md) |
| DA-10 | Manual do usuário: dois manuais, um do paciente e um do psicólogo | 26/11 | [FinalSprint3](FinalSprint3.md) |
| DA-11 | Filtros do catálogo: abordagem, especialidade, modalidade e região | 23/10 | [contrato, 3.4](../api/contrato-api.md) |
| DA-12 | **Conteúdo de risco:** o Calmind não detecta, classifica nem alerta sobre conteúdo de risco em relatos ou mensagens. O app não é serviço de emergência: informa isso no termo de consentimento e mantém na conta o acesso a "Preciso de ajuda agora" (CVV 188 e SAMU 192). A detecção de risco fica fora do produto entregue e exigiria protocolo definido com profissional de psicologia | 03/12 | [requisitos, seção 9](../documento-requisitos.md#9-limitações-conhecidas) |
| DA-13 | **Notificações:** não há teto de frequência. Cada evento gera uma notificação, visível apenas dentro do app. Os lembretes são criados quando o usuário consulta a lista e não se repetem sem um novo prazo, horário ou alteração. Push, preferências de notificação e limite de frequência ficam fora do produto entregue; um teto passa a ser necessário se o push for implementado | 03/12 | [contrato, 3.8.5](../api/contrato-api.md) |
| DA-14 | O produto atende a partir dos 12 anos, com contato e consentimento do responsável legal para menores de 18 | 20/08 | [requisitos, RF-49](../documento-requisitos.md) |
| DA-15 | Apresentação final na sexta 04/12/2026 | 23/11 | [FinalSprint3](FinalSprint3.md) |
| DA-17 | Entrega da Sprint 1: 24/09/2026 | 24/09 | [cronograma](cronograma.md) |
| DA-18 | **APK da apresentação:** inclui o menu de logins de demonstração, com a senha de demonstração embutida. Não é distribuído fora da equipe. O servidor contém apenas dados fictícios. É o APK gerado em 01/12 | 03/12 | [ambiente da apresentação](../engenharia/ambiente-apresentacao.md) |
| DA-19 | **Retenção:** todos os dados são mantidos até 31/12/2026, quando são apagados. Responsável: Rafael Brecci | 03/12 | [política de retenção](../politica-de-retencao.md) |
| DA-20 | **Contrato de prestação de serviços:** firmado entre o profissional e o paciente fora da plataforma | 03/12 | [requisitos, A-10](../documento-requisitos.md#57-assunções-dos-requisitos-funcionais) |
| DA-21 | **Requisitos Must parciais:** RF-16, RF-28 e RF-36, sem mudança de prioridade | 03/12 | [requisitos, seção 9](../documento-requisitos.md#9-limitações-conhecidas) |
| DA-22 | **Congelamento:** o produto entregue é o código do commit `571501f` (01/12), com congelamento declarado em 03/12 e exceção de emergência até o fim da apresentação | 03/12 | [estado da entrega](FinalSprint3.md#congelamento) |
| DA-23 | **Execução dos testes:** RNF-08 e RNF-53 atendidos parcialmente. As regras têm testes automatizados, executados manualmente; não há execução a cada integração nem bloqueio em caso de falha | 03/12 | [requisitos, seção 9](../documento-requisitos.md#9-limitações-conhecidas) |
