import axios from 'axios';

import { Answer, Case, CaseStatus, Question, Scenario } from '../types/api';

export const api = axios.create({ baseURL: '/api' });

export async function fetchQuestions(): Promise<Question[]> {
  const res = await api.get('/questions');
  return res.data.questions;
}

export async function fetchCases(status?: CaseStatus): Promise<Case[]> {
  const res = await api.get('/cases', { params: status ? { status } : undefined });
  return res.data.cases;
}

export async function createCase(payload: { title: string; scenarioId?: string }) {
  const res = await api.post('/cases', payload);
  return res.data as Case;
}

export async function fetchCase(id: string): Promise<Case> {
  const res = await api.get(`/cases/${id}`);
  return res.data as Case;
}

export async function saveAnswers(caseId: string, answers: { questionId: string; value: any }[]) {
  const res = await api.put(`/cases/${caseId}/answers`, { answers });
  return res.data.answers as Answer[];
}

export async function submitCase(caseId: string) {
  const res = await api.post(`/cases/${caseId}/submit`);
  return res.data as Case;
}

export async function fetchScenarios(): Promise<Scenario[]> {
  const res = await api.get('/scenarios');
  return res.data.scenarios;
}

export async function applyScenario(caseId: string, scenarioId: string) {
  const res = await api.post(`/cases/${caseId}/profile/apply`, { scenarioId });
  return res.data;
}

export async function sendChat(caseId: string, message: string) {
  const res = await api.post(`/cases/${caseId}/chat`, { message });
  return res.data.messages;
}

export async function aiAutofill(caseId: string) {
  const res = await api.post(`/cases/${caseId}/ai/autofill`);
  return res.data;
}
