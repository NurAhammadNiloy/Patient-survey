import request from 'supertest';
import { app } from '../app.js';
import { prisma } from '../lib/prisma.js';
describe('Cases API', () => {
    it('creates a case and returns it', async () => {
        const res = await request(app).post('/api/cases').send({ title: 'Test Case' });
        expect(res.status).toBe(201);
        expect(res.body.title).toBe('Test Case');
    });
    it('lists questions and accepts answers', async () => {
        const questionsRes = await request(app).get('/api/questions');
        expect(questionsRes.status).toBe(200);
        const first = questionsRes.body.questions[0];
        const caseRes = await request(app).post('/api/cases').send({ title: 'Answer Case' });
        const caseId = caseRes.body.id;
        const answerRes = await request(app)
            .put(`/api/cases/${caseId}/answers`)
            .send({ answers: [{ questionId: first.id, value: 'John Doe' }] });
        expect(answerRes.status).toBe(200);
        expect(answerRes.body.answers[0].questionId).toBe(first.id);
    });
    it('locks a case after submission', async () => {
        const caseRes = await request(app).post('/api/cases').send({ title: 'Lock Case' });
        const caseId = caseRes.body.id;
        await request(app).post(`/api/cases/${caseId}/submit`).send();
        const updateRes = await request(app)
            .put(`/api/cases/${caseId}/answers`)
            .send({ answers: [{ questionId: 'basics_full_name', value: 'Jane' }] });
        expect(updateRes.status).toBe(400);
    });
});
afterAll(async () => {
    await prisma.$disconnect();
});
