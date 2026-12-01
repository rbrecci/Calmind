# Manual do usuário

Entregável obrigatório (item 2.1 da regulamentação), com prazo em 01/12. São dois:

| Manual | Responsável | Estado |
|--------|-------------|--------|
| [Manual do paciente](manual-do-paciente.md) | Nicoly | Escrito; conferido no código em 29/11 |
| [Manual do psicólogo](manual-do-psicologo.md) | Isabela | Escrito; conferido no código em 29/11 |

Os prints estão em [`img/`](img/): 16 por manual, 390x844, tirados da versão web do app com dados fictícios (`EXPO_PUBLIC_USE_MOCK=true`).

## Até onde os manuais foram conferidos

- Não haverá outra revisão da equipe.
- Os passos e os nomes de telas e botões foram conferidos no código, mas não foram seguidos um a um no celular. Os prints não foram refeitos nessa conferência.
- Ditado por voz e painel web estão só em texto, sem print.
- O manual do paciente já descreve a retirada de compartilhamento sem vínculo ativo (commit `db97f62`). Um APK gerado antes desse commit não mostra o botão nesse caso.
- Se uma tela mudar, o texto e o print mudam juntos. O manual descreve o que o app faz, não o [protótipo de 25/11](../prototipo/telas-25-11/).
