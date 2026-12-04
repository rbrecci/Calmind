@extends('admin.layout')

@section('title', 'Acesso administrativo')

@section('body-class', 'login-page')

@push('styles')
    <style>
        .login-page { background: radial-gradient(ellipse at 0% 85%, #ebfaea 0%, transparent 43%), radial-gradient(ellipse at 100% 85%, #fcebfc 0%, transparent 43%), #fff; }
        .login-layout { min-height: 100vh; width: min(100% - 112px, 1180px); margin: 0 auto; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(40px, 8vw, 120px); align-items: center; }
        .login-card { width: min(100%, 470px); justify-self: center; padding: 56px 48px; border: 1px solid #e6e6e6; border-radius: 25px; background: #fff; box-shadow: 0 16px 60px #1e1e1e0a; }
        .login-card h1 { font-size: 36px; margin-bottom: 12px; }
        .login-card .intro { font-size: 15px; color: var(--muted); }
        .login-form { display: grid; margin-top: 32px; }
        .login-form input { margin-bottom: 20px; }
        .login-form .button { width: 100%; margin-top: 4px; }
        .login-card .error { margin: 24px 0 0; }
        .login-brand { display: grid; place-items: center; }
        .login-brand img { width: min(100%, 240px); }
        @media (max-width: 700px) {
            .login-layout { width: calc(100% - 40px); grid-template-columns: 1fr; gap: 12px; align-content: center; padding: 24px 0; }
            .login-brand { grid-row: 1; }
            .login-brand img { width: 110px; }
            .login-card { padding: 32px 24px; }
            .login-card h1 { font-size: 30px; }
        }
    </style>
@endpush

@section('content')
    <div class="login-layout">
        <section class="login-card" aria-labelledby="login-title">
            <h1 id="login-title">Bem-vindo de volta.</h1>
            <p class="intro">Acesse a área administrativa do Calmind.</p>
            @if ($errors->any())
                <div class="error" role="alert">{{ $errors->first() }}</div>
            @endif
            <form class="login-form" method="post" action="{{ route('admin.login.store') }}">
                @csrf
                <label for="email">E-mail</label>
                <input id="email" name="email" type="email" autocomplete="username" placeholder="seuemail@exemplo.com" value="{{ old('email') }}" required>
                <label for="password">Senha</label>
                <input id="password" name="password" type="password" autocomplete="current-password" placeholder="Digite sua senha" required>
                <button class="button button-gradient" type="submit">Entrar</button>
            </form>
        </section>
        <div class="login-brand" aria-hidden="true">
            <img src="{{ asset('admin/calmind-logo.png') }}" alt="">
        </div>
    </div>
@endsection
