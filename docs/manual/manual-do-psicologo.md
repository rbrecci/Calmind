# Calmind: manual do psicólogo

> Os prints são da versão web do app, com dados fictícios (nomes, datas e remédios inventados), e no celular a aparência pode ter pequenas diferenças. Os passos e os nomes de telas e botões foram conferidos no código em 29/11, mas não foram seguidos um a um no celular.

O Calmind ajuda a acompanhar o paciente entre uma sessão e a próxima: relatos compartilhados, humor, tarefas, conversa, agenda, medicação em uso e resumos com inteligência artificial (IA).

> **Emergência.** O Calmind não é um serviço de emergência e não substitui a sessão. Em crise ou risco à vida, o app orienta ligar para o **CVV no 188** (gratuito, 24 horas) ou para o **SAMU no 192**. Esses números ficam em **Conta**, no item **Preciso de ajuda agora**.

## Os compromissos do produto

- **Relato privado do paciente não chega até você:** nem o texto, nem a contagem, nem a informação de que existe. Ele também nunca vai para a IA.
- **A IA só age quando você pede**, e nada entra no prontuário sem a sua confirmação.
- **A plataforma não prescreve nem altera medicação.** Ela registra o que um médico prescreveu.
- **O catálogo não tem preço, nota nem ranking.**

## Sumário

1. [Criar conta, CRP e aprovação](#1-criar-conta-crp-e-aprovação)
2. [Perfil e publicação no catálogo](#2-perfil-e-publicação-no-catálogo)
3. [A tela Pacientes](#3-a-tela-pacientes)
4. [Vínculo: convite e solicitações](#4-vínculo-convite-e-solicitações)
5. [Prontuário, relatos e humor](#5-prontuário-relatos-e-humor)
6. [Tarefas](#6-tarefas)
7. [Conversa](#7-conversa)
8. [Agenda](#8-agenda)
9. [Medicação em uso](#9-medicação-em-uso)
10. [Resumos com IA](#10-resumos-com-ia)
11. [Notificações](#11-notificações)
12. [Conta, sair e encerrar vínculo](#12-conta-sair-e-encerrar-vínculo)
13. [Painel web](#13-painel-web)
14. [O que o sistema não faz](#14-o-que-o-sistema-não-faz)

## 1. Criar conta, CRP e aprovação

### Criar conta

1. Na tela de entrada, toque em **Criar conta**.
2. Escolha **Sou psicólogo**. Essa escolha não muda depois.
3. Preencha **Nome completo**, **E-mail**, **Senha** (pelo menos 8 caracteres) e **Confirmar senha**.
4. Toque em **Criar conta**.

Para entrar depois, use **E-mail**, **Senha** e **Entrar**. Cinco tentativas erradas bloqueiam o login por um tempo, e a sessão termina após mais de 30 minutos sem uso.

### Aceitar o termo

Na tela **Antes de começar**, leia, marque **Li e aceito o termo** e toque em **Continuar**. Sem o aceite não é possível seguir.

### Enviar o registro no CRP

<img src="img/psicologo-01-registro-crp.png" width="260" alt="Tela Seu registro no CRP com região, número e documento selecionado">

1. Na tela **Seu registro no CRP**, informe a **Região** (01 a 24) e o **Número de registro** (4 a 7 dígitos).
2. Toque em **Selecionar documento** e escolha o comprovante em PDF, JPG ou PNG, de até **5 MB**.
3. Toque em **Enviar para análise**.

O envio do documento pelo celular ainda não foi testado (ver o [relatório de testes](../testes/relatorio-de-testes.md)).

### Aprovação

Aparece **Seu cadastro está em análise**. Um administrador confere o documento no painel dele e aprova ou reprova. Toque em **Atualizar** para ver o resultado.

Se o cadastro for recusado, a tela mostra a justificativa: corrija e toque em **Reenviar para análise**. A conferência é manual; não há consulta automática ao cadastro do conselho.

## 2. Perfil e publicação no catálogo

<img src="img/psicologo-15-perfil.png" width="260" alt="Perfil do psicólogo com foto, CRP, atributos, apresentação e botão Editar perfil">

**Ser aprovado não basta para aparecer no catálogo: é preciso publicar o perfil.**

1. Toque em **Publicar perfil no catálogo** na tela **Pacientes**, ou no seu avatar no topo.
2. Toque em **Editar perfil**.
3. Preencha **Abordagem**, **Especialidade**, **Modalidade** (**Online**, **Presencial** ou **Online e presencial**), **Região de atendimento** e **Sobre você**.
4. Toque em **Salvar e publicar no catálogo**. Para guardar sem publicar, use **Salvar perfil**.

Para publicar, o campo **Sobre você** não pode ficar vazio. Não fale de preço em nenhum campo: a publicação é recusada se o texto trouxer "R$" seguido de número ou as palavras preço, valor, honorário, reais, desconto, promoção, grátis ou gratuito.

**Foto e banner:** no botão do lápis, no banner, use **Trocar foto**, **Trocar banner**, **Remover foto** ou **Remover banner** (imagem da galeria, até 2 MB). Com o perfil no catálogo, os pacientes veem essas imagens.

## 3. A tela Pacientes

<img src="img/psicologo-02-pacientes.png" width="260" alt="Tela Pacientes com o total de vínculos, convite, solicitações pendentes e a lista">

As abas do app são **Pacientes** e **Agenda**. Em **Pacientes** você vê:

- **Seus Vínculos** e o botão **Gerar convite**;
- **Solicitações pendentes**, quando houver pedido esperando resposta;
- a lista de pacientes, com mensagens não lidas, tarefas vencidas e a próxima consulta;
- **Ativos** e **Encerrados**, quando houver vínculo encerrado.

No topo, o sino abre as notificações e a engrenagem abre a **Conta**.

## 4. Vínculo: convite e solicitações

Você só acessa dados de paciente com quem tem vínculo.

### Gerar um convite

<img src="img/psicologo-03-convite.png" width="260" alt="Tela Convite com um código fictício, a validade e o botão Revogar convite">

1. Na tela **Pacientes**, toque em **Gerar convite**. Abre a tela **Convite**.
2. Toque em **Gerar convite** de novo para criar o código.
3. Passe o código de 8 caracteres ao paciente. Ele usa **Tenho um código** e o vínculo começa na hora.
4. Para cancelar o código, toque em **Revogar convite** e em **Confirmar**.

O código vale uma vez só e por 7 dias. **Anote antes de sair da tela:** ao voltar, o app não mostra o código de novo.

### Responder a uma solicitação

<img src="img/psicologo-04-solicitacoes.png" width="260" alt="Lista de solicitações com os botões Aceitar e Recusar">

1. Toque em **Solicitações pendentes** (ou em **Conta**, item **Solicitações**).
2. Toque em **Aceitar** ou **Recusar** e depois em **Confirmar**.

## 5. Prontuário, relatos e humor

<img src="img/psicologo-05-prontuario.png" width="260" alt="Prontuário com Conversa, Medicação em uso, Resumos com IA, Vínculo e as três abas">

Toque em um paciente. A tela mostra o estado do vínculo (**Ativo** ou **Encerrado**), os itens **Conversa**, **Medicação em uso**, **Resumos com IA** e **Vínculo**, e as abas **Relatos**, **Tarefas** e **Consultas**.

**O acesso ao prontuário é registrado**, inclusive a tentativa negada. Não há tela no app para consultar esse registro.

### Relatos e humor

<img src="img/psicologo-06-relatos.png" width="260" alt="Aba Relatos com o calendário e dois relatos compartilhados">

O calendário mostra um mês por vez: a cor do dia é o humor que o paciente marcou e o ponto indica relato compartilhado. Toque no dia para filtrar e em **Ver o mês todo** para voltar. Em textos longos, use **Ler mais**.

Você vê **apenas relatos compartilhados**. Se o paciente parar de compartilhar um relato, o que ele pode fazer mesmo depois de encerrado o vínculo, o relato sai da sua lista. A ausência de relato não significa que o paciente não escreveu.

### Paciente menor de idade

O prontuário mostra o cartão **Responsável legal**. No fim da tela, em **Consentimento do responsável**, registre:

1. **Nome do responsável** e **Data do consentimento (DD/MM/AAAA)**;
2. a forma: **Presencial**, **Telefone**, **Videochamada** ou **Mensagem escrita**;
3. se quiser, a **Observação do registro**;
4. **Registrar consentimento**.

Cada registro é acrescentado; os anteriores são preservados.

## 6. Tarefas

<img src="img/psicologo-07-tarefas.png" width="260" alt="Aba Tarefas com uma pendente, uma concluída e o formulário Nova tarefa">

Na aba **Tarefas** do prontuário:

1. Em **Nova tarefa**, preencha **Título da tarefa**, **Descrição da tarefa (opcional)** e **Prazo** (DD/MM/AAAA, de hoje em diante).
2. Toque em **Salvar tarefa**.

Cada tarefa aparece como **Pendente** ou **Concluída**. As pendentes têm **Editar** e **Arquivar** (que pede **Confirmar**). A tarefa arquivada sai da lista.

## 7. Conversa

<img src="img/psicologo-08-conversa.png" width="260" alt="Conversa com texto, imagem, PDF e áudio">

No prontuário, toque em **Conversa**. A sua última mensagem mostra **Enviada** ou **Lida**.

- **Texto:** escreva e toque na seta.
- **Anexo:** toque no clipe e escolha **Foto da galeria** ou **Documento PDF**.
- **Áudio:** com o campo vazio, toque no microfone. Dá para parar e ouvir, enviar direto ou descartar. Cada áudio tem até 3 minutos.
- **Recebidos:** a imagem aparece na conversa, o PDF tem **Abrir** e o áudio tem o botão de tocar.
- **Falha:** a mensagem mostra **Não enviada**, com **Reenviar mensagem**.

Cada anexo tem até **1 MB**. A foto é reduzida pelo app; um PDF maior é recusado. Com o vínculo encerrado, a conversa é só para leitura.

## 8. Agenda

<img src="img/psicologo-13-agenda.png" width="260" alt="Agenda com o calendário, o botão Agendar consulta e uma consulta próxima"> <img src="img/psicologo-14-agendar.png" width="260" alt="Formulário Agendar consulta">

**Agendar**

1. Na aba **Agenda**, toque em **Agendar consulta** (ou, no prontuário, aba **Consultas**).
2. Escolha o **Paciente** e preencha **Data**, **Hora** e **Modalidade** (**Online**, **Presencial** ou **A definir**).
3. Se quiser, escreva a **Observação (opcional)**. **O paciente vê esse texto: não use para anotação clínica.**
4. Role o formulário e toque em **Agendar consulta**.

Se o horário bater com outra consulta, o app avisa: escolha **Agendar mesmo assim** ou **Escolher outro horário**. Não é possível marcar no passado.

**Reagendar ou cancelar:** na consulta, toque em **Reagendar** (e depois em **Salvar reagendamento**) ou em **Cancelar** (e confirme). As listas são **Próximas** e **Anteriores**.

## 9. Medicação em uso

<img src="img/psicologo-09-medicacao.png" width="260" alt="Lista de medicações com o aviso de que a plataforma não prescreve"> <img src="img/psicologo-10-registrar-medicacao.png" width="260" alt="Formulário Registrar medicação em uso">

**A plataforma não prescreve nem altera prescrição médica. A prescrição é atribuição do médico.** Você registra o que um médico prescreveu.

1. No prontuário, toque em **Medicação em uso**.
2. Em **Registrar medicação em uso**, preencha **Nome**, **Dose (opcional)**, **Origem da prescrição** (o médico responsável), **Dias da semana** e **Horários** (exemplo: 08:00, 20:30).
3. Toque em **Registrar**.

O registro fica **Aguardando confirmação** até o paciente responder. Depois pode ficar **Ativa**, **Recusada** (com o motivo) ou **Suspensa**. O lembrete de adesão só vale depois da confirmação. Você não confirma nem reativa: para retomar, faça um novo registro.

## 10. Resumos com IA

<img src="img/psicologo-11-gerar-resumo.png" width="260" alt="Tela de resumos com a escolha do período e o botão Gerar resumo"> <img src="img/psicologo-12-revisar-resumo.png" width="260" alt="Sugestão gerada por IA em revisão, com Confirmar e Descartar">

Os textos "SIMULADO, sem IA real" dos prints são dados de demonstração.

**Para gerar, o paciente precisa ter autorizado o uso de IA** (ele faz isso em **Conta**, item **Uso de IA**). Você não pode autorizar por ele.

1. No prontuário, toque em **Resumos com IA**.
2. Escolha o período, terminando hoje: **7 dias**, **15 dias** ou **30 dias**.
3. Toque em **Gerar resumo**. Pode levar um pouco mais de um minuto.
4. **Revise o texto.** Ele é uma sugestão, pode errar e não é diagnóstico. Edite o que for preciso.
5. Toque em **Confirmar** para guardar. Para apagar, toque em **Descartar** e depois em **Confirmar** na janela que abre.

Regras:

- a IA só é acionada pelo seu toque em **Gerar resumo**;
- o resumo usa **apenas os relatos compartilhados** do período;
- nada vai para o prontuário sem **Confirmar**;
- a sugestão some em 60 minutos sem confirmação, e se você sair da tela o app não a mostra de novo;
- o resumo confirmado continua marcado como **gerado por IA**. Em **Editar** e **Salvar nova versão**, as versões antigas ficam em **Ver versões anteriores**;
- os resumos não aparecem para o paciente no app.

Mensagens que podem aparecer: **O paciente não autorizou o uso de IA.**, **Não há relatos compartilhados no período escolhido.** e **Serviço de IA indisponível. Nada foi salvo, tente de novo.**

## 11. Notificações

Toque no **sino**. Você é avisado de mensagem, pedido de vínculo, consulta nas próximas 24 horas, vínculo encerrado e medicação confirmada, recusada ou suspensa pelo paciente. Use **Marcar todas como lidas** para limpar a lista.

**Não há notificação push.** Os lembretes aparecem quando você abre o app e as notificações.

## 12. Conta, sair e encerrar vínculo

<img src="img/psicologo-16-conta.png" width="260" alt="Tela Conta do psicólogo com consultório, ajuda e Sair da conta">

Em **Conta** (engrenagem) há **Meu perfil**, **Notificações**, **Meus pacientes**, **Solicitações**, **Convite**, **Agenda**, **Preciso de ajuda agora**, **Termo de consentimento** e **Sair da conta**. Sair encerra a sessão em todos os aparelhos.

**Encerrar vínculo**

1. No prontuário, toque em **Vínculo** (**Encerrar o acompanhamento**).
2. Toque em **Confirmar**.

O paciente passa para a lista **Encerrados**. O histórico daquele vínculo continua disponível somente para leitura, e não há novas tarefas, mensagens, consultas ou medicações. O paciente também pode encerrar o vínculo.

O paciente pode parar de compartilhar um relato antes ou depois do encerramento. Você continua lendo os relatos compartilhados que ele não retirar.

## 13. Painel web

Além do app, há um painel no navegador com **somente tarefas e agenda**. Endereço, conforme a [documentação de hospedagem](../engenharia/hospedagem-alwaysdata.md): `https://calmind-api.vercel.app/psychologist/login`. Entre com o mesmo **E-mail** e **Senha** do app e toque em **Entrar**. Não há print do painel neste manual.

**Tarefas terapêuticas**

- Em **Nova tarefa**, escolha o **Paciente**, preencha **Título**, **Descrição** e **Prazo** e clique em **Criar tarefa**.
- Em **Acompanhamento**, veja cada tarefa como **Pendente** ou **Concluída**.
- **Ir para a agenda** troca de página.

**Agenda**

- Em **Nova consulta**, escolha o **Paciente**, preencha **Data**, **Hora**, **Modalidade** e **Observação** (o paciente vê) e clique em **Agendar consulta**.
- Se houver conflito de horário, use **Agendar mesmo assim** ou **Escolher outro horário**.
- Em **Consultas**, veja a lista e a situação de cada uma.
- **Ir para as tarefas** troca de página, e **Sair** encerra a sessão.

No painel **não há** relatos, conversa, medicação, resumos, perfil, nem edição de tarefa, reagendamento ou cancelamento de consulta. Para isso, use o app.

## 14. O que o sistema não faz

- Não é serviço de emergência.
- Não prescreve, não diagnostica e não faz sessão por vídeo.
- Não processa pagamento.
- Não envia notificação push.
- Não tem recuperação nem troca de senha.
- Não exporta dados nem o prontuário.
- Não tem, no app, a linha do tempo consolidada do prontuário.
- Não foi testado em iPhone nem com leitor de tela.

Este é um projeto acadêmico, que **opera somente com dados fictícios** e não conta com psicólogo Responsável Técnico registrado no conselho regional. Não registre informações reais de pacientes.
