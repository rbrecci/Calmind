# Apresentação final

Sexta 04/12/2026. Slides em PowerPoint, PDF ou Canva, fechados até 02/12. Dois ensaios com o APK instalado no celular ([checklist](../engenharia/ambiente-apresentacao.md)).

Não esquecer nos slides:

1. Os quatro compromissos do produto ([README](../../README.md)).
2. Os cinco eixos de avaliação do item 2.4 mapeados para os requisitos que os atendem.
3. As limitações declaradas: a banca pergunta o que o trabalho não faz.

## Vídeo em repetição

Depois do fluxo ao vivo, este vídeo fica rodando em repetição no projetor. A banca e a plateia não instalam o app, então é nele que veem o resto das funções.

| Item | Valor |
|---|---|
| Arquivo | `calmind-apresentacao.mp4`, fora do repositório (30 MB) |
| Formato | 1920x1080, 30 fps, H.264, sem áudio, 3 min 48 s |
| Repetição | o último quadro é igual ao primeiro (logo e nome), então a volta não tem salto |
| Origem | gravações reais do app de 29 e 30/11 em Android 13, sem tela desenhada |

Capítulos, com o título sempre visível no topo e a contagem de quantos faltam: abertura, entrar, vínculo, diário, tarefas, conversa, agenda, medicação, IA e fechamento com os quatro compromissos. O paciente fica sempre à esquerda, em verde, e o psicólogo à direita, em rosa. O ponto central é o comparativo do diário: o paciente vê os dois relatos do dia, e o psicólogo vê só o compartilhado.

Cuidados que o vídeo já respeita:

- não diz "tempo real" nem "notificação push", porque o app não tem nenhum dos dois;
- o resumo de IA de demonstração do histórico ("EXEMPLO DE DEMONSTRAÇÃO") não aparece; só aparece o resumo gerado na hora;
- não aparece nome de equipe, curso, escola nem orientador.

O vídeo foi montado com Remotion 4.0.547 num projeto separado, `calmind-video/`, fora deste repositório. O roteiro de cortes está em `src/roteiro.ts` desse projeto, e o render é `npm run render`.

Antes do ensaio, rodar o arquivo no computador do projetor e conferir se ele repete sem pausa.
