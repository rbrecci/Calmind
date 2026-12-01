<?php

namespace App\Services;

use App\Exceptions\ApiException;
use App\Models\Bond;
use App\Models\Message;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

class MessageService
{
    public function list(User $user, int $bondId, array $filters): LengthAwarePaginator
    {
        $bond = $this->participantBond($user, $bondId);

        return Message::where('bond_id', $bond->id)
            ->when(isset($filters['after_id']), fn ($query) => $query->where('id', '>', $filters['after_id']))
            ->orderBy('id')->paginate($filters['per_page'] ?? 50, page: $filters['page'] ?? 1);
    }

    public function send(User $user, int $bondId, ?string $body, ?UploadedFile $attachment = null): Message
    {
        $path = null;

        try {
            return DB::transaction(function () use ($user, $bondId, $body, $attachment, &$path): Message {
                $bond = $this->participantBond($user, $bondId);
                if ($bond->status !== 'active') {
                    throw new ApiException(409, 'O vínculo não está ativo.');
                }

                if (! app(ConsentService::class)->hasAccepted($bond->patient->user)) {
                    throw new ApiException(403, 'É preciso aceitar o termo de uso antes de enviar mensagens.');
                }

                $file = [];
                if ($attachment !== null) {
                    $content = $attachment->getContent();
                    $path = 'chat-attachments/'.Str::random(40);
                    // O disco nao lanca excecao: sem esta conferencia a mensagem sairia sem o arquivo
                    if (! Storage::disk('local')->put($path, Crypt::encryptString($content))) {
                        throw new RuntimeException('Falha ao gravar o anexo.');
                    }
                    $file = ['attachment_path' => $path, 'attachment_mime' => AttachmentType::mime($content), 'attachment_size' => strlen($content)];
                }

                $message = Message::create(['bond_id' => $bond->id, 'sender_user_id' => $user->id, 'body' => $body] + $file);
                $recipient = $user->id === $bond->patient->user_id ? $bond->psychologist->user_id : $bond->patient->user_id;
                app(NotificationService::class)->create($recipient, 'message.received', $message->id);

                return $message->refresh();
            });
        } catch (\Throwable $e) {
            // O rollback desfaz a linha, mas nao o arquivo
            if ($path !== null) {
                Storage::disk('local')->delete($path);
            }
            throw $e;
        }
    }

    // Mesmas regras de leitura da listagem; mensagem de outro vinculo e 404
    public function attachment(User $user, int $bondId, int $messageId): array
    {
        $bond = $this->participantBond($user, $bondId);
        $message = Message::where('bond_id', $bond->id)->whereNotNull('attachment_path')->findOrFail($messageId);
        $encrypted = Storage::disk('local')->get($message->attachment_path);
        abort_if($encrypted === null, 404);

        return ['content' => Crypt::decryptString($encrypted), 'mime' => $message->attachment_mime];
    }

    public function read(User $user, int $bondId): int
    {
        $bond = $this->participantBond($user, $bondId);

        return Message::where('bond_id', $bond->id)->where('sender_user_id', '!=', $user->id)
            ->whereNull('read_at')->update(['read_at' => now()]);
    }

    private function participantBond(User $user, int $id): Bond
    {
        $query = Bond::query()->with(['patient.user', 'psychologist.user']);
        if ($user->role === 'patient') {
            $query->where('patient_id', $user->patient?->id ?? 0);
        } elseif ($user->role === 'psychologist') {
            $query->where('psychologist_id', $user->psychologist?->id ?? 0);
        } else {
            abort(404);
        }
        $bond = $query->findOrFail($id);
        if ($user->role === 'psychologist' && $user->psychologist?->approval_status !== 'approved') {
            abort(403);
        }

        return $bond;
    }
}
