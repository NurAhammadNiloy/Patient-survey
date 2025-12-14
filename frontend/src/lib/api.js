import axios from 'axios';
export const api = axios.create({ baseURL: '/api' });
export async function fetchQuestions() {
    const res = await api.get('/questions');
    return res.data.questions;
}
export async function fetchCases(status) {
    const res = await api.get('/cases', { params: status ? { status } : undefined });
    return res.data.cases;
}
export async function createCase(payload) {
    const res = await api.post('/cases', payload);
    return res.data;
}
export async function fetchCase(id) {
    const res = await api.get(`/cases/${id}`);
    return res.data;
}
export async function saveAnswers(caseId, answers) {
    const res = await api.put(`/cases/${caseId}/answers`, { answers });
    return res.data.answers;
}
export async function submitCase(caseId) {
    const res = await api.post(`/cases/${caseId}/submit`);
    return res.data;
}
export async function fetchScenarios() {
    const res = await api.get('/scenarios');
    return res.data.scenarios;
}
export async function applyScenario(caseId, scenarioId) {
    const res = await api.post(`/cases/${caseId}/profile/apply`, { scenarioId });
    return res.data;
}
export async function sendChat(caseId, message) {
    const res = await api.post(`/cases/${caseId}/chat`, { message });
    return res.data.messages;
}
export async function aiAutofill(caseId) {
    const res = await api.post(`/cases/${caseId}/ai/autofill`);
    return res.data;
}
