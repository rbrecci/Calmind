<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MessageResource extends JsonResource
{
    public static $wrap = null;

    public function toArray(Request $request): array
    {
        $attributes = $this->resource->attributesToArray();

        return [
            'id' => $this->id,
            'bond_id' => $this->bond_id,
            'sender_user_id' => $this->sender_user_id,
            'mine' => $this->sender_user_id === $request->user()->id,
            'body' => $this->body,
            'attachment' => $this->attachment(),
            'sent_at' => $attributes['sent_at'],
            'read_at' => $attributes['read_at'] ?? null,
        ];
    }

    // URL absoluta com o APP_URL do .env, como a avatar_url; o caminho no disco nunca sai
    private function attachment(): ?array
    {
        if ($this->attachment_path === null) {
            return null;
        }

        return [
            'kind' => match (true) {
                str_starts_with($this->attachment_mime, 'image/') => 'image',
                str_starts_with($this->attachment_mime, 'audio/') => 'audio',
                default => 'document',
            },
            'mime' => $this->attachment_mime,
            'size' => $this->attachment_size,
            'url' => rtrim(config('app.url'), '/').route('bonds.messages.attachment', ['id' => $this->bond_id, 'messageId' => $this->id], false),
        ];
    }
}
