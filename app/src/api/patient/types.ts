import type { AttachmentUpload, CatalogPsychologist, Medication, MessageAttachment, Modality, Mood, MoodEntry, PatientTask, ProfileImages } from '../types.ts';

export type PageQuery = { page?: number; per_page?: number };
// Recorte por dia ("AAAA-MM-DD"), inclusivo, usado pelo calendário.
export type PeriodQuery = PageQuery & { from?: string; to?: string };
// Os mesmos filtros do CatalogIndexRequest. Nada de preço, nota ou ranking (CA-09.3).
export type CatalogFilters = { approach?: string; specialty?: string; region?: string; modality?: Modality };
export type CatalogQuery = PageQuery & CatalogFilters;
export type Page<T> = { data: T[]; meta: { total: number; page: number; per_page: number } };
export type ConsentType = 'general' | 'ai_analysis';
export type ConsentTerm = {
  id: number; type: ConsentType; version: string; body: string;
  effective_from: string; accepted: boolean;
};
export type ConsentAcceptance = {
  id: number; consent_term_id: number; type: ConsentType; version: string;
  accepted_at: string; revoked_at: string | null;
};
export type BondStatus = 'active' | 'pending' | 'ended';
export type BondResult = {
  id: number; status: BondStatus; origin: 'catalog' | 'invitation';
  psychologist_id: number; patient_user_id: number;
  requested_at: string; responded_at: string | null; ended_at: string | null;
  // Opcional só para não quebrar objeto de teste antigo; o backend sempre envia (nulo se nunca ficou ativo).
  accepted_at?: string | null;
};
export type PatientBond = Omit<BondResult, 'psychologist_id' | 'patient_user_id'> & {
  // O perfil público vem com os nomes do catálogo, que a API recusa a quem tem vínculo ativo.
  // Opcional só para não quebrar objeto de teste antigo; o backend sempre envia (nulo se vazio).
  psychologist: { id: number; name: string; crp: string } & ProfileImages
    & Partial<Pick<CatalogPsychologist, 'approach' | 'specialty' | 'modality' | 'region' | 'bio'>>;
  unread_messages: number;
  // Dias de vínculo, contados pelo servidor; nulo se nunca ficou ativo.
  bond_days?: number | null;
};
export type Visibility = 'shared' | 'private';
export type PatientReport = {
  id: number; body: string; visibility: Visibility; unpublished_at: string | null;
  created_at: string; used_in_analysis: boolean;
};
export type Message = {
  id: number; bond_id: number; sender_user_id: number; mine: boolean;
  // `body` vem null quando a mensagem é só anexo. `attachment` falta em servidor sem anexo.
  body: string | null; attachment?: MessageAttachment | null; sent_at: string; read_at: string | null;
};
export type Appointment = {
  id: number; bond_id: number; scheduled_at: string;
  status: 'scheduled' | 'rescheduled' | 'cancelled' | 'done';
  modality: 'online' | 'presencial' | null; notes: string | null; created_at: string;
  psychologist: { id: number; name: string } & ProfileImages;
};
export type PatientNotification = {
  id: number; type: string; resource_id: number; created_at: string; read_at: string | null;
};
// Horário previsto de uma medicação ativa. Sem marcação, `taken` é falso (CA-28.4).
export type Dose = {
  medication_id: number; name: string; dosage: string | null; scheduled_for: string;
  taken: boolean; marked_at: string | null;
};
export type MedicationIntake = { medication_id: number; scheduled_for: string; marked_at: string };
export type PatientScenario = 'com-vinculo' | 'sem-vinculo' | 'vinculo-pendente';
export type PatientApi = {
  currentConsent(): Promise<ConsentTerm>;
  acceptConsent(id: number): Promise<ConsentAcceptance>;
  bonds(query?: PageQuery): Promise<Page<PatientBond>>;
  redeemInvitation(code: string): Promise<BondResult>;
  requestBond(psychologistId: number): Promise<BondResult>;
  endBond(id: number): Promise<BondResult>;
  cancelBondRequest(id: number): Promise<BondResult>;
  catalogPsychologists(query?: CatalogQuery): Promise<Page<CatalogPsychologist>>;
  reports(query?: PeriodQuery): Promise<Page<PatientReport>>;
  moods(query?: PeriodQuery): Promise<Page<MoodEntry>>;
  markMood(mood: Mood): Promise<MoodEntry>;
  createReport(input: { body: string; visibility?: Visibility }): Promise<PatientReport>;
  changeVisibility(id: number, visibility: Visibility): Promise<PatientReport>;
  unpublishReport(id: number): Promise<PatientReport>;
  tasks(query?: PageQuery): Promise<Page<PatientTask>>;
  completeTask(id: number): Promise<PatientTask>;
  messages(bondId: number, query?: PageQuery & { after_id?: number }): Promise<Page<Message>>;
  sendMessage(bondId: number, body: string, attachment?: AttachmentUpload): Promise<Message>;
  readMessages(bondId: number): Promise<{ read: number }>;
  appointments(query?: PageQuery & { from?: string; to?: string }): Promise<Page<Appointment>>;
  notifications(query?: PageQuery & { unread?: boolean }): Promise<Page<PatientNotification>>;
  readNotification(id: number): Promise<PatientNotification>;
  readAllNotifications(): Promise<{ read: number }>;
  aiConsent(): Promise<ConsentTerm>;
  revokeConsent(acceptanceId: number): Promise<ConsentAcceptance>;
  medications(query?: PageQuery): Promise<Page<Medication>>;
  confirmMedication(id: number): Promise<Medication>;
  refuseMedication(id: number, reason: string): Promise<Medication>;
  suspendMedication(id: number): Promise<Medication>;
  medicationDoses(query: { from: string; to: string }): Promise<{ data: Dose[] }>;
  // `scheduledFor` é "AAAA-MM-DD HH:MM".
  markIntake(id: number, scheduledFor: string): Promise<MedicationIntake>;
};
