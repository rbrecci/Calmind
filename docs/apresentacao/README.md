# Apresentação final

Apresentação à banca em 04/12/2026, com demonstração ao vivo do APK no celular, contra a [API publicada](../engenharia/hospedagem-alwaysdata.md). Os slides não ficam no repositório.

A apresentação cobre:

1. Os quatro compromissos do produto ([README](../../README.md)).
2. Os cinco eixos de avaliação do item 2.4 mapeados para os requisitos que os atendem.
3. As limitações declaradas ([requisitos, seção 9](../documento-requisitos.md#9-limitações-conhecidas)).

## Vídeo em repetição

Depois do fluxo ao vivo, um vídeo fica rodando em repetição no projetor, mostrando as demais funções do app.

| Item | Valor |
|---|---|
| Arquivo | `calmind-apresentacao.mp4`, fora do repositório (30 MB) |
| Formato | 1920x1080, 30 fps, H.264, sem áudio, 3 min 48 s |
| Repetição | o último quadro é igual ao primeiro (logo e nome), então a volta não tem salto |
| Origem | gravações reais do app de 29 e 30/11 em Android 13, sem tela desenhada |

Capítulos, com o título sempre visível no topo: abertura, entrar, vínculo, diário, tarefas, conversa, agenda, medicação, IA e fechamento com os quatro compromissos. O paciente fica sempre à esquerda, em verde, e o psicólogo à direita, em rosa. O ponto central é o comparativo do diário: o paciente vê os dois relatos do dia, e o psicólogo vê só o compartilhado.

O vídeo não diz "tempo real" nem "notificação push", porque o app não tem nenhum dos dois, e só mostra o resumo de IA gerado na hora, não o de demonstração do histórico.

Foi montado com Remotion 4.0.547 num projeto separado, `calmind-video/`, fora deste repositório.
