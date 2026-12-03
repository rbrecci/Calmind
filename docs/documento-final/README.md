# Documentação técnica final, em ABNT

O documento é o [`CALMIND_ABNT.docx`](CALMIND_ABNT.docx), com a versão em PDF em [`CALMIND_ABNT.pdf`](CALMIND_ABNT.pdf). É a versão final, de 03/12/2026, com 87 páginas, e descreve o produto congelado.

## O que o documento registra

- Congelamento e status dos requisitos, como no [estado final](../planejamento/FinalSprint3.md): RF-16, RF-28, RF-36, RNF-08 e RNF-53 parciais.
- Um aplicativo móvel único, com telas por papel, mais o painel web.
- Testes no código congelado, em 03/12: 369 no backend e 437 no app, todos passando ([evidências](../testes/README.md)).
- Hospedagem na alwaysdata com repasse pela Vercel, na Figura 3 ([`arquitetura.png`](../diagramas/img/arquitetura.png)).
- Limitações, política de retenção e itens fora da entrega, como no [documento de requisitos](../documento-requisitos.md#9-limitações-conhecidas).
- Manuais do paciente e do psicólogo nos Apêndices B e C, iguais a [`../manual/`](../manual/README.md).

Pendente: confirmar o título oficial da Nota Técnica CRP-PR 002/2022. A referência traz só o número, a cidade e o ano.

## Fontes de cada assunto

| Assunto | Fonte |
|---------|-------|
| Problema e justificativa | [documento base](../documento-base-sprint1.md), seção 1 |
| Pesquisa de campo | [`../pesquisa/`](../pesquisa/) |
| Requisitos | [documento de requisitos](../documento-requisitos.md) |
| Modelagem | [`../diagramas/`](../diagramas/) |
| Arquitetura, rotas e hospedagem | [`../engenharia/`](../engenharia/README.md) e [contrato](../api/contrato-api.md) |
| Testes | [`../testes/`](../testes/README.md) |
| Limitações e evolução futura | [requisitos](../documento-requisitos.md), seção 9, e [estado final](../planejamento/FinalSprint3.md) |
