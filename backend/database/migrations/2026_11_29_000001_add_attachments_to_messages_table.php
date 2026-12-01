<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Mensagem pode ser so anexo. O arquivo fica cifrado no disco privado `local`;
        // o nome original nao e guardado porque pode trazer dado pessoal (LGPD)
        Schema::table('messages', function (Blueprint $table) {
            $table->text('body')->nullable()->change();
            $table->string('attachment_path')->nullable()->after('body');
            $table->string('attachment_mime', 50)->nullable()->after('attachment_path');
            $table->unsignedInteger('attachment_size')->nullable()->after('attachment_mime');
        });
    }

    public function down(): void
    {
        // Sem as colunas, a mensagem que era so anexo nao tem o que mostrar
        DB::table('messages')->whereNull('body')->delete();

        Schema::table('messages', function (Blueprint $table) {
            $table->dropColumn(['attachment_path', 'attachment_mime', 'attachment_size']);
            $table->text('body')->nullable(false)->change();
        });
    }
};
