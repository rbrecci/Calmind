<!doctype html>
<html lang="pt-BR">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>@yield('title') | Calmind</title>
    <link rel="icon" type="image/png" href="{{ asset('admin/calmind-logo.png') }}">
    {{-- Mesma identidade do painel da landing (landing/style.css): fontes servidas daqui, sem CDN --}}
    <style>
        @font-face { font-family: Quicksand; src: url("{{ asset('admin/quicksand-600.ttf') }}") format('truetype'); font-weight: 600; font-display: swap; }
        @font-face { font-family: Poppins; src: url("{{ asset('admin/poppins-400.ttf') }}") format('truetype'); font-weight: 400; font-display: swap; }
        @font-face { font-family: Poppins; src: url("{{ asset('admin/poppins-600.ttf') }}") format('truetype'); font-weight: 600 700; font-display: swap; }
        :root { color-scheme: light; --ink: #222; --muted: #555; --line: #e2e8e2; --gradient: linear-gradient(100deg, #78f576 0%, #64a5aa 53%, #ed76f2 100%); }
        * { box-sizing: border-box; }
        body { margin: 0; min-height: 100vh; color: var(--ink); background: #f6f8f6; font-family: Poppins, 'Trebuchet MS', sans-serif; font-size: 16px; line-height: 1.45; }
        h1, h2, strong.brand { font-family: Quicksand, 'Trebuchet MS', sans-serif; font-weight: 600; line-height: 1.2; margin: 0; }
        p { margin: 0; }
        a { color: #774887; }
        button, input, textarea { font: inherit; }
        :focus-visible { outline: 3px solid #774887; outline-offset: 2px; }
        .button { display: inline-flex; align-items: center; justify-content: center; min-height: 46px; padding: 11px 22px; border: 1px solid transparent; border-radius: 13px; font-size: 15px; font-weight: 600; cursor: pointer; transition: filter .15s, box-shadow .15s; }
        .button:hover { filter: brightness(.97); box-shadow: 0 3px 10px #00000014; }
        .button-gradient { background: var(--gradient); color: #fff; font-weight: 700; }
        .button-outline { background: #fff; border-color: #aaa; color: #171717; }
        .button-danger { background: #fff; border-color: #b24040; color: #b24040; }
        input, textarea { width: 100%; min-height: 50px; padding: 12px 15px; border: 1px solid #bbb; border-radius: 12px; background: #fff; font-size: 14px; }
        label { display: block; margin-bottom: 8px; font-size: 14px; font-weight: 600; }
        .notice, .error { padding: 12px 16px; border-radius: 12px; font-size: 14px; margin-bottom: 20px; }
        .notice { background: #e9f4e9; color: #345d42; }
        .error { background: #fbe7e5; color: #8a2f2f; }
        .skip-link { position: absolute; top: -5rem; left: 1rem; background: #fff; color: #222; padding: .7rem; z-index: 5; }
        .skip-link:focus { top: 1rem; }
        .site-header { height: 80px; display: flex; align-items: center; gap: 16px; padding: 0 max(32px, calc((100% - 1180px) / 2)); background: #fff; border-bottom: 1px solid #e5e9e5; }
        .site-header img { width: 52px; height: 52px; object-fit: contain; }
        .site-header strong.brand { font-size: 18px; }
        .site-header form { margin-left: auto; }
        main { outline: none; }
        @media (max-width: 700px) { .site-header { padding: 0 20px; } }
    </style>
    @stack('styles')
</head>
<body class="@yield('body-class')">
    <a class="skip-link" href="#content">Pular para o conteúdo</a>
    @auth
        <header class="site-header">
            <img src="{{ asset('admin/calmind-logo.png') }}" alt="Calmind">
            <strong class="brand">Painel Administrativo</strong>
            <form method="post" action="{{ route('admin.logout') }}">
                @csrf
                <button class="button button-outline" type="submit">Sair</button>
            </form>
        </header>
    @endauth
    <main id="content" tabindex="-1">
        @yield('content')
    </main>
</body>
</html>
