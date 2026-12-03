# Documentação técnica final, em ABNT

O documento é o [`CALMIND_ABNT.docx`](CALMIND_ABNT.docx). A versão versionada descreve o estado de 23/10/2026. A nova versão é gerada pela Mariana a partir da documentação da `main`. **Só ela edita o arquivo**, para não dar conflito em binário.

## O que o documento precisa refletir

- Congelamento e status dos requisitos: [estado final](../planejamento/FinalSprint3.md). RF-16, RF-28, RF-36, RNF-08 e RNF-53 são parciais.
- Todas as [decisões](../planejamento/decisoes.md) estão fechadas.
- Um aplicativo móvel único, com telas por papel, mais o painel web; não são dois aplicativos.
- O contrato de prestação de serviços é firmado fora da plataforma.
- Testes no código congelado, em 03/12: 369 no backend e 437 no app, todos passando ([evidências](../testes/README.md)).
- Os manuais foram produzidos; o texto de 23/10 diz que não.
- Medicação, IA, anexo, áudio e ditado estão no app; a hospedagem é a alwaysdata com repasse pela Vercel.
- Não há push, aviso com o app fechado, controle de frequência de notificação, linha do tempo do prontuário no app, aceite de contrato no app nem detecção de conteúdo de risco.
- [Política de retenção](../politica-de-retencao.md) e [limitações](../documento-requisitos.md#9-limitações-conhecidas).
- Policies e sessão: a expiração por inatividade está implementada; a única Policy é a de foto de perfil, e o restante da autorização fica nos middlewares e Services.

| Assunto | Fonte |
|---------|-------|
| Problema e justificativa | [documento base](../documento-base-sprint1.md), seção 1 |
| Pesquisa de campo | [`../pesquisa/`](../pesquisa/) |
| Requisitos | [documento de requisitos](../documento-requisitos.md) |
| Modelagem | [`../diagramas/`](../diagramas/) |
| Arquitetura, rotas e hospedagem | [`../engenharia/`](../engenharia/README.md) e [contrato](../api/contrato-api.md) |
| Testes | [`../testes/`](../testes/README.md) |
| Limitações e evolução futura | [requisitos](../documento-requisitos.md), seção 9, e [estado final](../planejamento/FinalSprint3.md) |
