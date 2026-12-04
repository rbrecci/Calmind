@extends('admin.layout')

@section('title', 'Cadastros profissionais')

@push('styles')
    <style>
        .page { width: min(100% - 64px, 1180px); margin: 0 auto; padding: 48px 0 80px; }
        .page-heading { margin-bottom: 32px; }
        .page-heading h1 { font-size: 40px; margin-bottom: 10px; }
        .page-heading p { color: var(--muted); font-size: 15px; }
        .panel { background: #fff; border: 1px solid var(--line); border-radius: 20px; padding: 30px; }
        .panel h2 { font-size: 24px; }
        .count { display: inline-block; margin-left: 10px; padding: 4px 12px; border-radius: 30px; background: #fff4df; color: #79591b; font: 600 13px Poppins, sans-serif; vertical-align: middle; }
        .table-wrapper { overflow-x: auto; margin-top: 20px; container-type: inline-size; }
        table { width: 100%; border-collapse: collapse; text-align: left; font-size: 14px; }
        th, td { padding: 18px 12px; border-bottom: 1px solid #edf0ed; vertical-align: top; }
        thead th { font-size: 12px; font-weight: 400; color: #666; padding-block: 12px; }
        tbody tr:last-child > * { border-bottom: 0; }
        tbody th { font-weight: 600; }
        tbody th small { display: block; font-weight: 400; color: var(--muted); margin-top: 2px; }
        .crp { display: inline-block; border-radius: 30px; padding: 6px 12px; background: #e9f4e9; color: #345d42; white-space: nowrap; }
        .document { display: inline-flex; align-items: center; gap: 6px; font-weight: 600; text-decoration: none; }
        .document:hover { text-decoration: underline; }
        .actions { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 10px; }
        .actions .button { min-height: 42px; font-size: 14px; }
        details { flex: 1; min-width: 14rem; }
        summary { list-style: none; display: inline-flex; }
        summary::-webkit-details-marker { display: none; }
        details[open] summary { margin-bottom: 10px; }
        details textarea { min-height: 5rem; margin-bottom: 10px; }
        .empty { padding: 28px 12px; color: var(--muted); text-align: center; }
        @container (width < 650px) {
            table, thead, tbody, tr, th, td { display: block; }
            thead { display: none; }
            tr { border: 1px solid #edf0ed; border-radius: 14px; margin-bottom: 14px; padding: 6px 4px; }
            th, td { border-bottom: 0; padding-block: 10px; }
        }
        @media (max-width: 700px) { .page { width: calc(100% - 40px); padding-top: 30px; } .page-heading h1 { font-size: 32px; } .panel { padding: 20px; } }
    </style>
@endpush

@section('content')
    <div class="page">
        <div class="page-heading">
            <h1>Cadastros profissionais</h1>
            <p>Confira o documento do CRP e decida cada cadastro.</p>
        </div>

        @if (session('status'))
            <div class="notice" role="status">{{ session('status') }}</div>
        @endif
        @if ($errors->any())
            <div class="error" role="alert">{{ $errors->first() }}</div>
        @endif

        <section class="panel" aria-labelledby="registrations-title">
            <h2 id="registrations-title">Aguardando análise <span class="count">{{ $registrations->total() }}</span></h2>
            <div class="table-wrapper" tabindex="0" role="region" aria-labelledby="registrations-title">
                <table>
                    <thead>
                        <tr>
                            <th scope="col">Profissional</th>
                            <th scope="col">CRP</th>
                            <th scope="col">Documento</th>
                            <th scope="col">Decisão</th>
                        </tr>
                    </thead>
                    <tbody>
                        @forelse ($registrations as $registration)
                            <tr>
                                <th scope="row">
                                    {{ $registration->user->name }}
                                    <small>{{ $registration->user->email }}</small>
                                </th>
                                <td><span class="crp">{{ $registration->crp_region }}/{{ $registration->crp_number }}</span></td>
                                <td>
                                    @foreach ($registration->documents as $document)
                                        <a class="document" href="{{ route('admin.documents.show', $document->id) }}">{{ $document->original_name }}</a><br>
                                    @endforeach
                                </td>
                                <td>
                                    <div class="actions">
                                        <form method="post" action="{{ route('admin.registrations.approve', $registration->id) }}">
                                            @csrf
                                            <button class="button button-gradient" type="submit" aria-label="Aprovar {{ $registration->user->name }}">Aprovar</button>
                                        </form>
                                        <details>
                                            <summary class="button button-outline" aria-label="Reprovar {{ $registration->user->name }}">Reprovar</summary>
                                            <form method="post" action="{{ route('admin.registrations.reject', $registration->id) }}">
                                                @csrf
                                                <label for="reason-{{ $registration->id }}">Justificativa</label>
                                                <textarea id="reason-{{ $registration->id }}" name="reason" required maxlength="2000"></textarea>
                                                <button class="button button-danger" type="submit">Confirmar reprovação</button>
                                            </form>
                                        </details>
                                    </div>
                                </td>
                            </tr>
                        @empty
                            <tr><td class="empty" colspan="4">Nenhum cadastro aguardando análise.</td></tr>
                        @endforelse
                    </tbody>
                </table>
            </div>
        </section>
        {{ $registrations->links() }}
    </div>
@endsection
