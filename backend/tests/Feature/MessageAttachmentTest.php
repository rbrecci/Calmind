<?php

namespace Tests\Feature;

use App\Models\Bond;
use App\Models\ConsentAcceptance;
use App\Models\ConsentTerm;
use App\Models\Message;
use App\Models\User;
use App\Services\NotificationService;
use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Testing\TestResponse;
use Mockery;
use RuntimeException;
use Tests\TestCase;

class MessageAttachmentTest extends TestCase
{
    use RefreshDatabase;

    private const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

    private const WRONG_TYPE = 'Envie uma imagem (JPEG, PNG ou WebP), um PDF ou um áudio M4A.';

    private const TOO_BIG = 'O anexo deve ter no máximo 1 MB.';

    private ?ConsentTerm $term = null;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
    }

    private function as(User $user): static
    {
        $this->app['auth']->forgetGuards();

        return $this->withToken($user->createToken('mobile')->plainTextToken);
    }

    private function bond(array $attributes = []): Bond
    {
        $bond = Bond::factory()->active()->create($attributes);
        $this->term ??= ConsentTerm::factory()->create();
        ConsentAcceptance::factory()->create(['user_id' => $bond->patient->user_id, 'consent_term_id' => $this->term->id]);

        return $bond;
    }

    private function file(string $content, string $name = 'arquivo.bin'): UploadedFile
    {
        return UploadedFile::fake()->createWithContent($name, $content);
    }

    private function png(int $size = 0): string
    {
        $png = base64_decode(self::PNG);

        return $size === 0 ? $png : str_pad($png, $size, "\0");
    }

    private function jpeg(): string
    {
        return "\xFF\xD8\xFF\xE0\x00\x10JFIF\x00\x01\x01\x00\x00\x01\x00\x01\x00\x00\xFF\xD9";
    }

    private function webp(): string
    {
        return "RIFF\x1A\x00\x00\x00WEBPVP8L\x0D\x00\x00\x00\x2F\x00\x00\x00\x10\x07\x10\x11\x11\x88\x88\xFE\x07\x00";
    }

    private function pdf(): string
    {
        return "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n";
    }

    private function box(string $type, string $content): string
    {
        return pack('N', 8 + strlen($content)).$type.$content;
    }

    // MP4 minimo: o que interessa e a lista de faixas (soun ou vide). moov depois do mdat, como o Android grava
    private function mp4(array $handlers, string $brand = 'mp42'): string
    {
        $tracks = implode('', array_map(fn (string $handler) => $this->box('trak', $this->box('mdia', $this->box('hdlr', str_repeat("\0", 8).$handler.str_repeat("\0", 13)))), $handlers));

        return $this->box('ftyp', $brand."\0\0\0\0".'isommp42').$this->box('mdat', str_repeat("\x11", 32)).$this->box('moov', $tracks);
    }

    private function url(Bond $bond): string
    {
        return "/api/v1/bonds/{$bond->id}/messages";
    }

    private function send(User $user, Bond $bond, array $data): TestResponse
    {
        return $this->as($user)->post($this->url($bond), $data, ['Accept' => 'application/json']);
    }

    private function sent(Bond $bond, string $content, ?User $sender = null): int
    {
        return $this->send($sender ?? $bond->patient->user, $bond, ['attachment' => $this->file($content)])->assertCreated()->json('id');
    }

    private function download(User $user, Bond $bond, int $messageId): TestResponse
    {
        return $this->as($user)->get($this->url($bond)."/{$messageId}/attachment", ['Accept' => 'application/json']);
    }

    private function attachmentUrl(Bond $bond, int $messageId): string
    {
        return rtrim(config('app.url'), '/')."/api/v1/bonds/{$bond->id}/messages/{$messageId}/attachment";
    }

    private function assertNothingStored(): void
    {
        $this->assertSame([], Storage::disk('local')->allFiles());
        $this->assertDatabaseCount('messages', 0);
        $this->assertDatabaseCount('notifications', 0);
    }

    public function test_envio_com_texto_e_imagem_devolve_o_anexo_e_notifica_sem_conteudo(): void
    {
        $bond = $this->bond();

        $response = $this->send($bond->patient->user, $bond, ['body' => '  Olha esta foto  ', 'attachment' => $this->file($this->png(), 'rg-de-fulano.png')])
            ->assertCreated()->assertJsonPath('body', 'Olha esta foto')->assertJsonPath('mine', true);

        $id = $response->json('id');
        $this->assertSame(['id', 'bond_id', 'sender_user_id', 'mine', 'body', 'attachment', 'sent_at', 'read_at'], array_keys($response->json()));
        $this->assertSame([
            'kind' => 'image', 'mime' => 'image/png', 'size' => strlen($this->png()), 'url' => $this->attachmentUrl($bond, $id),
        ], $response->json('attachment'));
        $this->assertDatabaseHas('notifications', ['user_id' => $bond->psychologist->user_id, 'type' => 'message.received', 'resource_id' => $id]);
        $this->assertStringNotContainsString('fulano', json_encode(DB::table('messages')->where('id', $id)->first()));
        $this->assertStringNotContainsString('fulano', $response->getContent());

        $this->as($bond->psychologist->user)->getJson($this->url($bond))->assertOk()
            ->assertJsonPath('data.0.attachment.url', $this->attachmentUrl($bond, $id))->assertJsonPath('data.0.mine', false);
    }

    public function test_anexo_sem_texto_grava_body_nulo_para_cada_tipo_aceito(): void
    {
        $bond = $this->bond();
        $cases = [
            [$this->jpeg(), 'image', 'image/jpeg'],
            [$this->png(), 'image', 'image/png'],
            [$this->webp(), 'image', 'image/webp'],
            [$this->pdf(), 'document', 'application/pdf'],
            [$this->mp4(['soun']), 'audio', 'audio/mp4'],
            [$this->mp4(['soun'], 'isom'), 'audio', 'audio/mp4'],
            [$this->mp4(['soun'], 'M4A '), 'audio', 'audio/mp4'],
        ];

        foreach ($cases as [$content, $kind, $mime]) {
            $response = $this->send($bond->psychologist->user, $bond, ['attachment' => $this->file($content)])
                ->assertCreated()->assertJsonPath('body', null)
                ->assertJsonPath('attachment.kind', $kind)->assertJsonPath('attachment.mime', $mime)
                ->assertJsonPath('attachment.size', strlen($content));
            $this->assertNull(DB::table('messages')->where('id', $response->json('id'))->value('body'));
        }

        // Texto em branco junto do anexo e o mesmo que sem texto
        $this->send($bond->patient->user, $bond, ['body' => '   ', 'attachment' => $this->file($this->pdf())])
            ->assertCreated()->assertJsonPath('body', null);
        $this->as($bond->patient->user)->getJson($this->url($bond))->assertOk()
            ->assertJsonPath('meta.total', count($cases) + 1)->assertJsonPath('data.0.body', null);
    }

    public function test_arquivo_fica_cifrado_no_disco_privado_e_sem_o_nome_original(): void
    {
        $bond = $this->bond();
        $content = $this->pdf();

        $id = $this->send($bond->patient->user, $bond, ['attachment' => $this->file($content, 'laudo-fulano.pdf')])->assertCreated()->json('id');

        $path = Message::findOrFail($id)->attachment_path;
        $this->assertMatchesRegularExpression('#^chat-attachments/[A-Za-z0-9]{40}$#', $path);
        $this->assertSame([$path], Storage::disk('local')->allFiles());
        $stored = Storage::disk('local')->get($path);
        $this->assertStringNotContainsString('%PDF', $stored);
        $this->assertStringNotContainsString(base64_encode($content), $stored);
        $this->assertSame($content, Crypt::decryptString($stored));
    }

    public function test_os_dois_participantes_baixam_o_arquivo_decifrado_mesmo_com_vinculo_encerrado(): void
    {
        $bond = $this->bond();
        $content = $this->mp4(['soun']);
        $id = $this->sent($bond, $content);

        foreach (['active', 'ended'] as $status) {
            $bond->update(['status' => $status]);
            foreach ([$bond->patient->user, $bond->psychologist->user] as $viewer) {
                $response = $this->download($viewer, $bond, $id)->assertOk()
                    ->assertHeader('Content-Type', 'audio/mp4')
                    ->assertHeader('X-Content-Type-Options', 'nosniff');
                $this->assertStringContainsString('private', $response->headers->get('Cache-Control'));
                $this->assertStringNotContainsString('public', $response->headers->get('Cache-Control'));
                $this->assertSame($content, $response->getContent());
            }
        }
    }

    public function test_anexo_nao_sai_para_quem_nao_participa_nem_por_outro_vinculo(): void
    {
        $bond = $this->bond();
        $id = $this->sent($bond, $this->png());
        $other = $this->bond();
        $otherId = $this->sent($other, $this->pdf());
        // Mesmo paciente, vinculo antigo: participa dos dois, mas a mensagem e de um so
        $old = Bond::factory()->create(['patient_id' => $bond->patient_id, 'status' => 'ended']);

        $this->download($other->patient->user, $bond, $id)->assertNotFound();
        $this->download($other->psychologist->user, $bond, $id)->assertNotFound();
        $this->download(User::factory()->admin()->create(), $bond, $id)->assertNotFound();
        $this->download($bond->patient->user, $bond, $otherId)->assertNotFound();
        $this->download($other->patient->user, $other, $id)->assertNotFound();
        $this->download($bond->patient->user, $old, $id)->assertNotFound();
        $this->download($bond->patient->user, $bond, 999999)->assertNotFound()->assertExactJson(['message' => 'Recurso não encontrado.']);

        $this->app['auth']->forgetGuards();
        $this->withoutToken()->getJson($this->url($bond)."/{$id}/attachment")->assertUnauthorized();
    }

    public function test_download_segue_as_regras_de_leitura_da_listagem(): void
    {
        $bond = $this->bond();
        $id = $this->sent($bond, $this->png());

        $bond->psychologist->update(['approval_status' => 'rejected']);
        $this->download($bond->psychologist->user->fresh(), $bond, $id)->assertForbidden();

        $bond->patient->user->update(['status' => 'suspended', 'suspended_at' => now()]);
        $this->download($bond->patient->user->fresh(), $bond, $id)->assertForbidden();
    }

    public function test_download_responde_404_sem_anexo_ou_sem_o_arquivo(): void
    {
        $bond = $this->bond();
        $textOnly = $this->as($bond->patient->user)->postJson($this->url($bond), ['body' => 'Só texto'])->assertCreated()->json('id');
        $this->download($bond->patient->user, $bond, $textOnly)->assertNotFound();

        $id = $this->sent($bond, $this->png());
        Storage::disk('local')->delete(Message::findOrFail($id)->attachment_path);
        $this->download($bond->patient->user, $bond, $id)->assertNotFound();
    }

    public function test_limite_de_1024_kb(): void
    {
        $bond = $this->bond();

        $this->send($bond->patient->user, $bond, ['attachment' => $this->file($this->png(1024 * 1024 + 1))])
            ->assertUnprocessable()->assertJsonPath('errors.attachment', [self::TOO_BIG]);
        $this->assertNothingStored();

        $this->send($bond->patient->user, $bond, ['attachment' => $this->file($this->png(1024 * 1024))])
            ->assertCreated()->assertJsonPath('attachment.size', 1024 * 1024);
    }

    public function test_tipo_e_decidido_pelo_conteudo_e_o_resto_e_recusado(): void
    {
        $bond = $this->bond();
        $cases = [
            'gif' => $this->file("GIF89a\x01\x00\x01\x00\x80\x00\x00\x00\x00\x00\xFF\xFF\xFF,\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02\x02D\x01\x00;", 'foto.png'),
            'texto com nome de imagem' => $this->file('apenas texto', 'foto.png'),
            'html com nome de pdf' => $this->file('<html><script>alert(1)</script></html>', 'laudo.pdf'),
            'zip' => $this->file("PK\x05\x06".str_repeat("\0", 18), 'a.zip'),
            'vazio' => $this->file('', 'a.png'),
            'video com som e nome de audio' => $this->file($this->mp4(['vide', 'soun']), 'audio.m4a'),
            'video sem som' => $this->file($this->mp4(['vide']), 'audio.m4a'),
            'mp4 sem faixa' => $this->file($this->mp4([]), 'audio.m4a'),
            'so o cabecalho ftyp' => $this->file($this->box('ftyp', 'M4A '."\0\0\0\0"), 'audio.m4a'),
            'caixa com tamanho mentiroso' => $this->file($this->box('ftyp', 'M4A '."\0\0\0\0").pack('N', 0xFFFFFFF0).'moov', 'audio.m4a'),
        ];

        foreach ($cases as $label => $file) {
            $response = $this->send($bond->patient->user, $bond, ['attachment' => $file]);
            $this->assertSame(422, $response->status(), $label);
            $this->assertSame([self::WRONG_TYPE], $response->json('errors.attachment'), $label);
        }
        $this->assertNothingStored();
    }

    public function test_demais_erros_de_validacao(): void
    {
        $bond = $this->bond();
        $user = $bond->patient->user;

        $this->send($user, $bond, [])->assertUnprocessable()->assertJsonPath('errors.body', ['Este campo é obrigatório.']);
        $this->send($user, $bond, ['body' => '  '])->assertUnprocessable()->assertJsonPath('errors.body', ['Este campo é obrigatório.']);
        $this->send($user, $bond, ['body' => str_repeat('a', 2001), 'attachment' => $this->file($this->png())])
            ->assertUnprocessable()->assertJsonValidationErrors('body')->assertJsonMissingValidationErrors('attachment');
        $this->send($user, $bond, ['attachment' => 'texto'])->assertUnprocessable()->assertJsonPath('errors.attachment', ['Envie um arquivo.']);
        $this->send($user, $bond, ['attachment' => [$this->file($this->png()), $this->file($this->pdf())]])
            ->assertUnprocessable()->assertJsonPath('errors.attachment', ['Envie um arquivo.']);
        // Arquivo que o PHP recusou por passar do upload_max_filesize chega sem caminho temporario;
        // o anexo foi enviado, entao nao pode aparecer erro pedindo o texto
        $this->send($user, $bond, ['attachment' => new UploadedFile('', 'grande.png', 'image/png', UPLOAD_ERR_INI_SIZE, true)])
            ->assertUnprocessable()->assertJsonPath('errors.attachment', ['Não foi possível enviar o arquivo.'])
            ->assertJsonMissingValidationErrors('body');

        $this->assertNothingStored();
    }

    public function test_regras_de_envio_valem_antes_de_gravar_o_arquivo(): void
    {
        $bond = $this->bond();
        $noConsent = Bond::factory()->active()->create();
        $data = fn () => ['attachment' => $this->file($this->png())];

        $this->send(User::factory()->create(), $bond, $data())->assertNotFound();
        $this->send($noConsent->patient->user, $noConsent, $data())->assertForbidden()
            ->assertJsonPath('message', 'É preciso aceitar o termo de uso antes de enviar mensagens.');
        foreach (['pending', 'ended'] as $status) {
            $bond->update(['status' => $status]);
            $this->send($bond->patient->user, $bond, $data())->assertStatus(409);
        }
        $bond->update(['status' => 'active']);
        $bond->psychologist->update(['approval_status' => 'rejected']);
        $this->send($bond->psychologist->user->fresh(), $bond, $data())->assertForbidden();

        $this->assertNothingStored();
    }

    public function test_falha_depois_de_gravar_nao_deixa_arquivo_orfao(): void
    {
        $bond = $this->bond();
        $this->mock(NotificationService::class)->shouldReceive('create')->once()->andThrow(new RuntimeException('falha simulada'));

        $this->send($bond->patient->user, $bond, ['attachment' => $this->file($this->png())])->assertStatus(500);

        $this->assertNothingStored();
    }

    public function test_disco_que_recusa_a_gravacao_nao_cria_mensagem(): void
    {
        $bond = $this->bond();
        $disk = Mockery::mock(Filesystem::class);
        $disk->shouldReceive('put')->once()->andReturnFalse();
        $disk->shouldReceive('delete')->once();
        Storage::set('local', $disk);

        $this->send($bond->patient->user, $bond, ['attachment' => $this->file($this->png())])->assertStatus(500);

        $this->assertDatabaseCount('messages', 0);
        $this->assertDatabaseCount('notifications', 0);
    }

    public function test_envio_so_de_texto_continua_igual_em_json_e_em_multipart(): void
    {
        $bond = $this->bond();

        $json = $this->as($bond->patient->user)->postJson($this->url($bond), ['body' => '  Bom dia  '])
            ->assertCreated()->assertJsonPath('body', 'Bom dia')->assertJsonPath('attachment', null);
        $this->as($bond->patient->user)->postJson($this->url($bond), ['body' => 'Olá', 'attachment' => null])
            ->assertCreated()->assertJsonPath('attachment', null);
        $this->send($bond->patient->user, $bond, ['body' => 'Por formulário'])
            ->assertCreated()->assertJsonPath('body', 'Por formulário')->assertJsonPath('attachment', null);

        $this->assertSame([], Storage::disk('local')->allFiles());
        $this->as($bond->psychologist->user)->getJson($this->url($bond))->assertOk()
            ->assertJsonPath('data.0.id', $json->json('id'))->assertJsonPath('data.0.attachment', null);
    }
}
