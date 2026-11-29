// Tipos do contrato (docs/api/contrato-api.md). Campos em inglês, como na API (RNF-52).

// Papéis que o app atende. O `admin` do schema.sql usa só o painel web.
export type Role = 'patient' | 'psychologist';
export type UserRole = Role | 'admin';

// Foto e capa vêm como URL absoluta de rota autenticada (Bearer), ou null sem imagem. Opcionais
// só para não quebrar objeto de teste antigo; o backend sempre envia.
export type ProfileImages = { avatar_url?: string | null; cover_url?: string | null };

export type User = ProfileImages & {
  id: number;
  name: string;
  email: string;
  role: UserRole;
};

export type ImageKind = 'avatar' | 'cover';

// Humor do dia, que pinta o calendário dos relatos. `date` é "AAAA-MM-DD".
export type Mood = 'bad' | 'neutral' | 'good';
export type MoodEntry = { date: string; mood: Mood };

// Contrato 3.8.8. `weekday` 0 é domingo; `time_of_day` é "HH:MM".
export type MedicationStatus = 'awaiting_confirmation' | 'active' | 'suspended' | 'refused';
export type MedicationSchedule = { weekday: number; time_of_day: string };
export type Medication = {
  id: number;
  bond_id: number;
  name: string;
  dosage: string | null;
  prescription_source: string;
  status: MedicationStatus;
  schedules: MedicationSchedule[];
  confirmed_at: string | null;
  refused_at: string | null;
  refusal_reason: string | null;
  suspended_at: string | null;
  suspended_by: 'patient' | null;
  created_at: string;
  notice: string;
};

// Contrato 3.8.3. A `url` é rota autenticada: o download manda o mesmo token.
export type AttachmentKind = 'image' | 'audio' | 'document';
export type MessageAttachment = { kind: AttachmentKind; mime: string; size: number; url: string };

// Anexo pronto para envio. No celular o conteúdo sai de `bytes`; na web quem vai é o `file`.
export type AttachmentUpload = {
  kind: AttachmentKind; uri: string; name: string; mimeType: string; size: number;
  durationSeconds?: number; file?: Blob; bytes?: () => Promise<Uint8Array>;
  // Nome original do PDF, só para a conferência na tela: não é enviado.
  title?: string;
};

// Imagem escolhida no aparelho. Na web o seletor entrega o `File`; no celular, a URI local e a
// leitura do conteúdo em `bytes`.
export type ImageUpload = { uri: string; name: string; mimeType: string; file?: File; bytes?: () => Promise<Uint8Array> };

export type RegisterInput = {
  name: string;
  email: string;
  password: string;
  role: Role;
  birth_date?: string;
  phone?: string;
  guardian_name?: string;
  guardian_phone?: string;
  guardian_relationship?: string;
};

export type PatientTask = {
  id: number;
  bond_id: number;
  title: string;
  description: string | null;
  due_date: string | null;
  status: 'pending' | 'completed';
  completed_at: string | null;
  created_at: string;
};

export type PatientTaskList = {
  data: PatientTask[];
  meta: { total: number; page: number; per_page: number };
};

export type Modality = 'online' | 'presencial' | 'ambos';

// Contrato 3.4 (GET /catalog/psychologists). A lista de campos é fechada: sem preço, nota ou
// ranking (RNF-21, RNF-23).
export type CatalogPsychologist = ProfileImages & {
  id: number;
  name: string;
  crp: string;
  approach: string | null;
  specialty: string | null;
  modality: Modality | null;
  region: string | null;
  bio: string | null;
};

export type CatalogList = {
  data: CatalogPsychologist[];
  meta: { total: number; page: number; per_page: number };
};

export type LoginInput = {
  email: string;
  password: string;
};

// Contrato 2.3: `errors` só existe em erro de validação (422).
export type FieldErrors = Record<string, string[]>;

export class ApiError extends Error {
  status: number;
  errors?: FieldErrors;

  constructor(status: number, message: string, errors?: FieldErrors) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

// Tudo que as telas podem pedir à API. A implementação real (http.ts) e a de mock (mock.ts)
// cumprem este mesmo formato, e é por isso que nenhuma tela sabe qual das duas está ativa.
export type Api = {
  register(input: RegisterInput): Promise<User>; // POST /auth/register
  login(input: LoginInput): Promise<{ token: string }>; // POST /auth/login
  logout(): Promise<void>; // POST /auth/logout
  me(): Promise<User>; // GET /me
  patientTasks(): Promise<PatientTaskList>; // GET /patient/tasks
  completePatientTask(id: number): Promise<PatientTask>; // POST /patient/tasks/{id}/complete
  catalogPsychologists(): Promise<CatalogList>; // GET /catalog/psychologists
  uploadProfileImage(kind: ImageKind, image: ImageUpload): Promise<User>; // POST /me/{avatar|cover}, multipart
  removeProfileImage(kind: ImageKind): Promise<User>; // DELETE /me/{avatar|cover}
};
