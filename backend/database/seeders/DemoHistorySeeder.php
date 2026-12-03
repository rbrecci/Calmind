<?php

namespace Database\Seeders;

use App\Models\Bond;
use App\Models\ConsentAcceptance;
use App\Models\ConsentTerm;
use App\Models\Notification;
use App\Models\Patient;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

// Massa da apresentacao: foto e capa em todos os perfis do app e semanas de historico no vinculo da
// Elizabeth, mais duas pacientes da Hermione para a lista de pacientes e a agenda nao ficarem vazias.
// Frodo e Atticus continuam sem vinculo. Fica fora do DatabaseSeeder; roda com --class logo depois
// do seed padrao, no banco recem-semeado.
// Insere direto na tabela para controlar as datas; por isso o corpo de relato e de mensagem e
// criptografado aqui, como faz o cast `encrypted` dos models.
class DemoHistorySeeder extends Seeder
{
    private const IMAGES = __DIR__.'/demo-images';

    // e-mail => nome do arquivo em demo-images/avatars e demo-images/covers
    private const PROFILE_IMAGES = [
        'hermione.granger@example.com' => 'hermione',
        'atticus.finch@example.com' => 'atticus',
        'jane.marple@example.com' => 'jane',
        'frodo.bolseiro@example.com' => 'frodo',
        'harry.potter@example.com' => 'harry',
        'elizabeth.bennet@example.com' => 'elizabeth',
        'samwise.gamgee@example.com' => 'samwise',
        'jo.march@example.com' => 'jo',
        'capitu.padua@example.com' => 'capitu',
    ];

    public function run(): void
    {
        $hermione = User::where('email', UserSeeder::PSYCHOLOGIST_EMAIL)->firstOrFail();
        $elizabeth = User::where('email', UserSeeder::BONDED_PATIENT_EMAIL)->firstOrFail();
        $bond = Bond::where('patient_id', $elizabeth->patient->id)
            ->where('psychologist_id', $hermione->psychologist->id)
            ->where('status', 'active')->firstOrFail();

        $this->startBond($bond, 56);
        $this->elizabeth($bond, $hermione, $elizabeth);

        $jo = $this->bondedPatient('Jo March', 'jo.march@example.com', '1999-11-29', $hermione, 35);
        $this->jo($jo['bond'], $hermione, $jo['user']);

        $capitu = $this->bondedPatient('Capitolina Pádua', 'capitu.padua@example.com', '1998-03-14', $hermione, 21);
        $this->capitu($capitu['bond'], $hermione, $capitu['user']);

        $this->profileImages();
    }

    private function elizabeth(Bond $bond, User $psychologist, User $patient): void
    {
        // BondSeeder ja criou os relatos dos ultimos 5 dias; estes contam o comeco do acompanhamento
        $this->reports($bond, [
            [54, 21, 'shared', 'Primeiro relato aqui. Tenho dormido mal faz umas semanas e acordo já pensando no trabalho. A Hermione sugeriu escrever quando der vontade, então vou tentar.'],
            [51, 22, 'shared', 'Hoje tive uma crise de ansiedade no ônibus. Coração disparado, mão gelada. Passou depois de uns dez minutos, mas fiquei com medo de acontecer de novo.'],
            [48, 23, 'private', 'Não contei para ninguém da crise no ônibus. Tenho vergonha, mesmo sabendo que não deveria.'],
            [45, 20, 'shared', 'Fui à aula de ioga que eu vivia adiando. Não relaxei tanto quanto esperava, mas fui.'],
            [41, 22, 'shared', 'Semana pesada. Prazo no estágio e discussão com minha mãe no domingo. Dormi umas cinco horas por noite.'],
            [37, 23, 'shared', 'Anotei os pensamentos antes de dormir, como combinamos. Escrevi "vou ser demitida" três vezes. Lendo de manhã, pareceu exagero.'],
            [33, 21, 'shared', 'Dia bom. Almocei com uma colega do trabalho e ri bastante. Fazia tempo.'],
            [29, 23, 'private', 'Às vezes acho que estou melhorando só porque estou fingindo melhor.'],
            [26, 22, 'shared', 'Voltei a ter insônia antes da avaliação de desempenho. O resultado foi bom, mas a espera me consumiu.'],
            [22, 22, 'shared', 'Fiz a respiração três noites seguidas. Na terceira dormi antes de terminar a contagem.'],
            [18, 19, 'shared', 'Recusei um trabalho extra no fim de semana. Me senti culpada, mas descansei de verdade.'],
            [15, 23, 'shared', 'Encontrei minhas amigas da faculdade. Fiquei ansiosa antes de ir e bem durante. Quero lembrar disso da próxima vez que pensar em desmarcar.'],
            [11, 21, 'shared', 'Semana mais tranquila. Ainda sinto um aperto no peito de manhã, mas passa mais rápido.'],
            [8, 20, 'shared', 'Comecei a caminhar depois do trabalho. Vinte minutos, sem fone. Ajuda a separar o dia.'],
        ]);

        // Uma letra por dia, do dia 56 ao de ontem: r ruim, n neutro, b bom, ponto sem registro.
        // Hoje fica em branco para marcar o humor ao vivo.
        $this->moods($bond, 'rnr.nrn' // dias 56 a 50
            .'nrn.rnn'                // 49 a 43
            .'rrn.nbn'                // 42 a 36
            .'nbn.bnn'                // 35 a 29
            .'rnn.nbb'                // 28 a 22
            .'nbb.bnb'                // 21 a 15
            .'bnb.bbn'                // 14 a 8
            .'bbnbbb.');              // 7 a 1

        // As duas mensagens de hoje sao do ClosingDemoSeeder; estas ficam como lidas
        $this->messages($bond, $psychologist, $patient, [
            [55, '10:00', 'p', 'Oi, Elizabeth. Seja bem-vinda. Por aqui você pode me mandar mensagem entre as sessões, e eu respondo em horário comercial.'],
            [55, '19:40', 'c', 'Oi! Obrigada. Ainda estou me acostumando com o app, mas já escrevi meu primeiro relato.'],
            [51, '21:15', 'c', 'Hoje tive uma crise no ônibus. Já passou, mas fiquei assustada.'],
            [50, '09:10', 'p', 'Sinto muito que tenha passado por isso. Você fez bem em contar. Na sessão a gente conversa com calma sobre o que aconteceu e sobre o que fazer se vier outra.'],
            [37, '18:00', 'p', 'Lembrete da tarefa da semana: anotar um pensamento que pesar antes de dormir. Não precisa ser bonito.'],
            [37, '22:30', 'c', 'Fiz hoje! Vou levar para a sessão.'],
            [29, '20:05', 'c', 'Posso passar a sessão desta semana para o dia seguinte? Tenho avaliação no trabalho.'],
            [28, '08:45', 'p', 'Pode sim. Já mudei na agenda, mesmo horário.'],
            [18, '19:00', 'c', 'Recusei o trabalho extra do fim de semana. Queria te contar.'],
            [17, '09:00', 'p', 'Que bom ler isso. Repare em como você se sente no domingo à noite, depois a gente olha juntas.'],
            [8, '20:20', 'c', 'Comecei a caminhar depois do trabalho. Ideia sua, então o crédito é seu.'],
            [7, '09:15', 'p', 'O crédito é todo seu. Vinte minutos por dia já fazem diferença.'],
        ], unreadFrom: null);

        $this->appointments($bond, $psychologist, [
            [49, '15:00', 'done', 'online', 'Acolhimento e combinados do acompanhamento.'],
            [42, '15:00', 'done', 'online', 'Crise de ansiedade no ônibus: plano para os próximos episódios.'],
            [35, '15:00', 'done', 'presencial', 'Registro de pensamentos automáticos.'],
            [27, '15:00', 'done', 'online', 'Remarcada a pedido da paciente.'],
            [21, '15:00', 'done', 'online', 'Respiração 4-7-8 e rotina de sono.'],
            [14, '15:00', 'done', 'presencial', 'Limites no trabalho.'],
        ]);

        $this->tasks($bond, $psychologist, [
            [55, 'Escrever o primeiro relato', 'Sem regra de tamanho: conte como foi o seu dia e como você dormiu.', 52, 54],
            [49, 'Listar três situações que disparam a ansiedade', 'Anote onde você estava, o que aconteceu antes e o que sentiu no corpo.', 45, 46],
            [42, 'Anotar pensamentos antes de dormir por uma semana', 'Uma frase por noite já basta. Traga para a sessão.', 35, 36],
            [21, 'Fazer uma atividade só por prazer', 'Algo que não seja obrigação nem produtividade. Pode ser curto.', 14, 15],
        ]);
    }

    private function jo(Bond $bond, User $psychologist, User $patient): void
    {
        $this->reports($bond, [
            [33, 23, 'shared', 'Faz dois meses que não consigo terminar um capítulo. Abro o arquivo, leio a última página e fecho.'],
            [27, 22, 'shared', 'Escrevi quinhentas palavras hoje. Ruins, mas escritas.'],
            [20, 21, 'shared', 'Comparei meu livro com o da minha irmã e passei a tarde achando que não sirvo para isso.'],
            [16, 23, 'private', 'Pensei em largar tudo e voltar para a casa da minha mãe.'],
            [9, 22, 'shared', 'Mostrei um capítulo para uma amiga. Ela gostou mais do que eu esperava.'],
            [3, 21, 'shared', 'Fiz o horário fixo de escrita que combinamos: das oito às dez, celular na outra sala.'],
        ]);

        $this->moods($bond, 'nrr.nrn'
            .'rnn.rrn'
            .'nnb.nrn'
            .'nbn.bnb'
            .'bnbnn.');

        $this->messages($bond, $psychologist, $patient, [
            [34, '11:00', 'p', 'Oi, Jo. Que bom ter você por aqui. Pode usar este canal entre as sessões.'],
            [20, '22:10', 'c', 'Hoje foi um dia difícil com a escrita. Posso falar disso na quinta?'],
            [19, '09:00', 'p', 'Claro. Anote o que passou pela sua cabeça na hora, isso vai ajudar.'],
            [0, '-2h', 'c', 'Terminei o capítulo! Quero te contar na próxima sessão.'],
        ], unreadFrom: 'c');

        $this->appointments($bond, $psychologist, [
            [28, '10:00', 'done', 'online', 'Primeira sessão: bloqueio criativo e rotina.'],
            [21, '10:00', 'done', 'online', 'Comparação e autocobrança.'],
            [14, '10:00', 'cancelled', 'online', 'Cancelada pela paciente.'],
            [7, '10:00', 'done', 'online', 'Horário fixo de escrita.'],
            [-1, '10:00', 'scheduled', 'online', null],
            [-8, '10:00', 'scheduled', 'online', null],
        ]);

        $this->tasks($bond, $psychologist, [
            [21, 'Escrever sem reler por quinze minutos', 'Só escrever. A revisão fica para outro dia.', 14, 15],
            [7, 'Mostrar um trecho para alguém de confiança', 'Escolha uma pessoa e um trecho curto. Repare no que você sentiu antes e depois.', -1, null],
        ]);
    }

    private function capitu(Bond $bond, User $psychologist, User $patient): void
    {
        $this->reports($bond, [
            [20, 22, 'shared', 'Minha avó faleceu no mês passado. Ainda pego o telefone para ligar para ela no domingo.'],
            [13, 23, 'shared', 'Briguei com o Bento por ciúme de novo. Depois percebi que eu estava mesmo era triste.'],
            [10, 23, 'private', 'Fui até a casa da minha avó e não consegui entrar.'],
            [4, 21, 'shared', 'Fiz o bolo de fubá da receita dela. Chorei, mas foi um choro bom.'],
        ]);

        $this->moods($bond, 'rrn.rnr'
            .'nrn.nnb'
            .'nnbr.n');

        $this->messages($bond, $psychologist, $patient, [
            [20, '14:00', 'p', 'Oi, Capitu. Seja bem-vinda. Estou aqui entre as sessões, se precisar.'],
            [10, '21:30', 'c', 'Hoje foi difícil. Fui até a casa da minha avó.'],
            [9, '08:50', 'p', 'Obrigada por me contar. Você não precisa entrar antes de estar pronta. Falamos disso na sessão.'],
        ], unreadFrom: null);

        $this->appointments($bond, $psychologist, [
            [14, '17:00', 'done', 'presencial', 'Primeira sessão: luto e acolhimento.'],
            [7, '17:00', 'done', 'presencial', 'Ciúme e tristeza: separar o que é de cada um.'],
            [-3, '17:00', 'scheduled', 'presencial', null],
        ]);

        // Prazo vencido sem conclusao: aparece como atrasada na lista de pacientes
        $this->tasks($bond, $psychologist, [
            [7, 'Escrever uma carta para a sua avó', 'Não precisa ser enviada nem mostrada. Escreva o que ficou por dizer.', 2, null],
        ]);
    }

    /** @return array{user: User, bond: Bond} */
    private function bondedPatient(string $name, string $email, string $birthDate, User $psychologist, int $daysAgo): array
    {
        $user = User::create([
            'name' => $name,
            'email' => $email,
            'password_hash' => UserSeeder::PASSWORD,
            'role' => 'patient',
            'status' => 'active',
        ]);
        $patient = Patient::create(['user_id' => $user->id, 'birth_date' => $birthDate]);

        $bond = Bond::create([
            'patient_id' => $patient->id,
            'psychologist_id' => $psychologist->psychologist->id,
            'status' => 'active',
            'origin' => 'catalog',
        ]);
        $this->startBond($bond, $daysAgo);

        $acceptance = ConsentAcceptance::create([
            'user_id' => $user->id,
            'consent_term_id' => ConsentTerm::where('type', 'general')->orderByDesc('effective_from')->orderByDesc('id')->firstOrFail()->id,
        ]);
        $acceptance->forceFill(['accepted_at' => now()->subDays($daysAgo + 1)])->save();

        return ['user' => $user, 'bond' => $bond];
    }

    private function startBond(Bond $bond, int $daysAgo): void
    {
        DB::table('bonds')->where('id', $bond->id)->update([
            'requested_at' => now()->subDays($daysAgo + 1)->setTime(18, 0),
            'responded_at' => now()->subDays($daysAgo)->setTime(9, 0),
            'accepted_at' => now()->subDays($daysAgo)->setTime(9, 0),
        ]);
    }

    /** @param list<array{int, int, string, string}> $reports dias atras, hora, visibilidade, texto */
    private function reports(Bond $bond, array $reports): void
    {
        foreach ($reports as [$daysAgo, $hour, $visibility, $body]) {
            DB::table('reports')->insert([
                'bond_id' => $bond->id,
                'patient_id' => $bond->patient_id,
                'body' => Crypt::encryptString($body),
                'visibility' => $visibility,
                'created_at' => now()->subDays($daysAgo)->setTime($hour, 0),
            ]);
        }
    }

    private function moods(Bond $bond, string $days): void
    {
        $values = ['r' => 'bad', 'n' => 'neutral', 'b' => 'good'];
        $length = strlen($days);

        foreach (str_split($days) as $i => $letter) {
            if (! isset($values[$letter])) {
                continue;
            }
            $date = today()->subDays($length - $i);
            DB::table('daily_moods')->insert([
                'bond_id' => $bond->id,
                'patient_id' => $bond->patient_id,
                'mood' => $values[$letter],
                'mood_date' => $date->toDateString(),
                'created_at' => $date->copy()->setTime(21, 0),
                'updated_at' => $date->copy()->setTime(21, 0),
            ]);
        }
    }

    /**
     * @param  list<array{int, string, string, string}>  $messages  dias atras, hora (ou -Nh), p psicologa ou c paciente, texto
     * @param  ?string  $unreadFrom  quem mandou a ultima mensagem que fica sem ler
     */
    private function messages(Bond $bond, User $psychologist, User $patient, array $messages, ?string $unreadFrom): void
    {
        $last = count($messages) - 1;

        foreach ($messages as $i => [$daysAgo, $time, $from, $body]) {
            $sentAt = $this->moment($daysAgo, $time);
            $unread = $i === $last && $unreadFrom === $from;

            $id = DB::table('messages')->insertGetId([
                'bond_id' => $bond->id,
                'sender_user_id' => $from === 'p' ? $psychologist->id : $patient->id,
                'body' => Crypt::encryptString($body),
                'sent_at' => $sentAt,
                'read_at' => $unread ? null : $sentAt->copy()->addMinutes(40),
            ]);

            if ($unread) {
                Notification::create([
                    'user_id' => $from === 'p' ? $patient->id : $psychologist->id,
                    'type' => 'message.received',
                    'resource_id' => $id,
                ]);
            }
        }
    }

    /** @param list<array{int, string, string, string, ?string}> $appointments dias atras (negativo e futuro), hora, status, modalidade, nota */
    private function appointments(Bond $bond, User $psychologist, array $appointments): void
    {
        foreach ($appointments as [$daysAgo, $time, $status, $modality, $notes]) {
            $at = $this->moment($daysAgo, $time);
            DB::table('appointments')->insert([
                'bond_id' => $bond->id,
                'scheduled_at' => $at,
                'status' => $status,
                'modality' => $modality,
                'notes' => $notes,
                'created_by_user_id' => $psychologist->id,
                'created_at' => $at->copy()->subDays(6),
                'updated_at' => $status === 'scheduled' ? now() : $at,
            ]);
        }
    }

    /** @param list<array{int, string, string, int, ?int}> $tasks criada ha N dias, titulo, descricao, prazo em dias atras (negativo e futuro), concluida ha N dias */
    private function tasks(Bond $bond, User $psychologist, array $tasks): void
    {
        foreach ($tasks as [$createdDaysAgo, $title, $description, $dueDaysAgo, $completedDaysAgo]) {
            DB::table('tasks')->insert([
                'bond_id' => $bond->id,
                'title' => $title,
                'description' => $description,
                'due_date' => today()->subDays($dueDaysAgo)->toDateString(),
                'created_by_user_id' => $psychologist->id,
                'completed_at' => $completedDaysAgo === null ? null : now()->subDays($completedDaysAgo)->setTime(20, 30),
                'created_at' => now()->subDays($createdDaysAgo)->setTime(16, 0),
            ]);
        }
    }

    private function moment(int $daysAgo, string $time): CarbonInterface
    {
        if (str_starts_with($time, '-')) {
            return now()->subHours((int) trim($time, '-h'));
        }
        [$hour, $minute] = array_map('intval', explode(':', $time));

        return now()->subDays($daysAgo)->setTime($hour, $minute);
    }

    // Mesmo disco e mesmas pastas do upload pelo app (ProfileImageService)
    private function profileImages(): void
    {
        foreach (self::PROFILE_IMAGES as $email => $name) {
            $user = User::where('email', $email)->firstOrFail();
            $paths = [];
            foreach (['avatar' => 'avatars', 'cover' => 'covers'] as $kind => $directory) {
                $source = self::IMAGES."/{$directory}/{$name}.jpg";
                $target = "{$directory}/demo-{$name}.jpg";
                Storage::disk('local')->put($target, file_get_contents($source));
                $paths[$kind.'_path'] = $target;
            }
            $user->forceFill($paths)->save();
        }
    }
}
