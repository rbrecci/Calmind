import { getAuthToken } from './auth-token.ts';
import { ApiError, type Api, type FieldErrors, type User } from './types.ts';

// Mock do contrato (docs/api/contrato-api.md): devolve o mesmo formato, os mesmos códigos e as
// mesmas mensagens genéricas da API real. Só dado fictício, em qualquer ambiente (RNF-63).
//
// Contas de teste. Paciente e psicóloga só existem no mock; o admin é o mesmo da coleção do Postman:
//   paciente@calmind.test   / senha-de-teste-123   (patient)
//   psicologo@calmind.test  / senha-de-teste-123   (psychologist)
//   admin@plataforma.local  / admin-de-teste-123   (admin, usa só o painel web)

type StoredUser = User & { password: string };

const SEED_USERS: StoredUser[] = [
  { id: 1, name: 'Paciente de Teste', email: 'paciente@calmind.test', password: 'senha-de-teste-123', role: 'patient', avatar_url: null, cover_url: null },
  { id: 2, name: 'Psicóloga de Teste', email: 'psicologo@calmind.test', password: 'senha-de-teste-123', role: 'psychologist', avatar_url: null, cover_url: null },
  { id: 3, name: 'Administrador', email: 'admin@plataforma.local', password: 'admin-de-teste-123', role: 'admin', avatar_url: null, cover_url: null },
];

const REQUIRED = 'Este campo é obrigatório.';

function validationError(errors: FieldErrors): ApiError {
  return new ApiError(422, 'Os dados informados são inválidos.', errors);
}

function missingFields(input: Record<string, string>): FieldErrors {
  const errors: FieldErrors = {};
  for (const [field, value] of Object.entries(input)) {
    if (!value || value.trim() === '') errors[field] = [REQUIRED];
  }
  return errors;
}

function publicUser({ password: _password, ...user }: StoredUser): User {
  return user;
}

export function createMockApi({ delayMs = 0 }: { delayMs?: number } = {}): Api {
  const users: StoredUser[] = SEED_USERS.map((user) => ({ ...user }));
  // O token é derivado do id (mock-token-<id>) e o logout só o marca como revogado. Assim um
  // token guardado no aparelho continua valendo quando o app reabre, o que permite testar a
  // restauração da sessão com o mock (a API real faz isso por token persistido no servidor).
  const revokedTokens = new Set<string>();
  let nextUserId = users.length + 1;

  const wait = () => new Promise<void>((resolve) => setTimeout(resolve, delayMs));
  const normalizeEmail = (email: string) => email.trim().toLowerCase();

  // Contrato 2.3: 401 para sem token, token inválido ou expirado.
  function authenticate(): { token: string; user: StoredUser } {
    const token = getAuthToken();
    const userId = Number(token?.match(/^mock-token-(\d+)$/)?.[1]);
    const user = users.find((candidate) => candidate.id === userId);
    if (!token || !user || revokedTokens.has(token)) {
      throw new ApiError(401, 'Sessão inválida ou expirada. Entre novamente.');
    }
    return { token, user };
  }

  return {
    async register(input) {
      await wait();
      const errors = missingFields({ name: input.name, email: input.email, password: input.password });
      if (input.password && input.password.length < 8) errors.password = ['A senha deve ter pelo menos 8 caracteres.'];
      if (input.role === 'patient') {
        const value = input.birth_date ?? '';
        const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00Z`) : null;
        const valid = date !== null && !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
        const today = new Date();
        const age = valid
          ? today.getFullYear() - date.getUTCFullYear() - (
            today.getMonth() < date.getUTCMonth() ||
            (today.getMonth() === date.getUTCMonth() && today.getDate() < date.getUTCDate()) ? 1 : 0
          )
          : null;
        if (!value) errors.birth_date = [REQUIRED];
        else if (!valid || age === null || age < 0) errors.birth_date = ['Informe uma data de nascimento válida.'];
        else if (age < 12) errors.birth_date = ['A idade mínima de uso da plataforma é 12 anos.'];

        const guardian = {
          guardian_name: input.guardian_name ?? '',
          guardian_phone: input.guardian_phone ?? '',
          guardian_relationship: input.guardian_relationship ?? '',
        };
        if ((age !== null && age >= 12 && age < 18) || Object.values(guardian).some(Boolean)) {
          Object.assign(errors, missingFields(guardian));
        }
      }
      if (Object.keys(errors).length > 0) throw validationError(errors);

      const email = normalizeEmail(input.email);
      if (users.some((user) => user.email === email)) {
        // Não devolve dado da conta que já existe, só diz que o e-mail não serve.
        throw validationError({ email: ['Este e-mail não pode ser usado.'] });
      }

      const user: StoredUser = {
        id: nextUserId++,
        name: input.name.trim(),
        email,
        password: input.password,
        role: input.role,
        avatar_url: null,
        cover_url: null,
      };
      users.push(user);
      return publicUser(user);
    },

    async login(input) {
      await wait();
      const errors = missingFields({ email: input.email, password: input.password });
      if (Object.keys(errors).length > 0) throw validationError(errors);

      const user = users.find((candidate) => candidate.email === normalizeEmail(input.email));
      // Mesma mensagem para e-mail desconhecido e senha errada: não confirma que a conta existe.
      if (!user || user.password !== input.password) {
        throw new ApiError(401, 'E-mail ou senha inválidos.');
      }

      const token = `mock-token-${user.id}`;
      revokedTokens.delete(token);
      return { token };
    },

    async logout() {
      await wait();
      revokedTokens.add(authenticate().token);
    },

    async me() {
      await wait();
      return publicUser(authenticate().user);
    },

    // Sem servidor para guardar o arquivo, a própria URI local escolhida faz as vezes da URL.
    async uploadProfileImage(kind, image) {
      await wait();
      const { user } = authenticate();
      user[`${kind}_url`] = image.uri;
      return publicUser(user);
    },

    async removeProfileImage(kind) {
      await wait();
      const { user } = authenticate();
      user[`${kind}_url`] = null;
      return publicUser(user);
    },
  };
}

export const mockApi = createMockApi({ delayMs: 250 });
