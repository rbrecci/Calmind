<?php

namespace App\Services;

// Tipo do anexo do chat, decidido so pelo conteudo: nome e extensao enviados pelo cliente nao contam
class AttachmentType
{
    private const SNIFFED = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

    // Devolve o mime a gravar, ou null se o tipo nao e aceito
    public static function mime(string $content): ?string
    {
        $sniffed = (new \finfo(FILEINFO_MIME_TYPE))->buffer($content);
        if (in_array($sniffed, self::SNIFFED, true)) {
            return $sniffed;
        }

        return self::isAudioOnlyMp4($content) ? 'audio/mp4' : null;
    }

    // O fileinfo chama de video/mp4 muito m4a gravado no Android, entao quem decide e a lista de faixas
    // do container (moov, trak, mdia, hdlr): precisa ter faixa de som e nao pode ter faixa de video
    private static function isAudioOnlyMp4(string $content): bool
    {
        if (substr($content, 4, 4) !== 'ftyp') {
            return false;
        }

        $handlers = [];
        foreach (self::boxes($content, ['moov', 'trak', 'mdia', 'hdlr']) as $hdlr) {
            $handlers[] = substr($hdlr, 8, 4);
        }

        return in_array('soun', $handlers, true) && ! in_array('vide', $handlers, true);
    }

    // Segue so o caminho pedido, entao a profundidade e fixa mesmo em arquivo montado para abusar
    private static function boxes(string $content, array $path): \Generator
    {
        $type = array_shift($path);
        $length = strlen($content);

        for ($offset = 0; $offset + 8 <= $length; $offset += $size) {
            $size = unpack('N', $content, $offset)[1];
            $header = 8;
            if ($size === 1 && $offset + 16 <= $length) {
                $size = unpack('J', $content, $offset + 8)[1];
                $header = 16;
            } elseif ($size === 0) {
                $size = $length - $offset;
            }

            if ($size < $header || $size > $length - $offset) {
                return;
            }

            if (substr($content, $offset + 4, 4) !== $type) {
                continue;
            }

            $inner = substr($content, $offset + $header, $size - $header);
            if ($path === []) {
                yield $inner;
            } else {
                yield from self::boxes($inner, $path);
            }
        }
    }
}
