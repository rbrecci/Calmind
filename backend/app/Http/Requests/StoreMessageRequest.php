<?php

namespace App\Http\Requests;

use App\Services\AttachmentType;
use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreMessageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('body'))) {
            $this->merge(['body' => trim($this->input('body'))]);
        }
    }

    public function rules(): array
    {
        // Nao usa required_without: ele trata upload recusado pelo PHP como ausente e pediria o texto
        $withoutAttachment = ($this->all()['attachment'] ?? null) === null;

        return [
            'body' => [Rule::requiredIf($withoutAttachment), 'nullable', 'string', 'max:2000'],
            'attachment' => ['nullable', 'bail', 'file', 'max:1024', function (string $attribute, mixed $value, Closure $fail): void {
                if (AttachmentType::mime($value->getContent()) === null) {
                    $fail('Envie uma imagem (JPEG, PNG ou WebP), um PDF ou um áudio M4A.');
                }
            }],
        ];
    }

    public function messages(): array
    {
        return ['attachment.max' => 'O anexo deve ter no máximo 1 MB.'];
    }
}
