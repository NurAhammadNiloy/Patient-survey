import path from 'path';
import { fileURLToPath } from 'url';
import { PrismaClient, QuestionType } from '@prisma/client';
const prisma = new PrismaClient();
/* ---------- DATA ---------- */
const questions = [
    { id: 'basics_full_name', section: 'Patient basics', label: 'Full name', type: QuestionType.text, required: true },
    { id: 'basics_age', section: 'Patient basics', label: 'Age (years)', type: QuestionType.number, required: true },
    { id: 'basics_gender', section: 'Patient basics', label: 'Gender', type: QuestionType.single_choice, required: false, options: ['Female', 'Male', 'Non-binary', 'Prefer not to say'] },
    // (rest unchanged – keep all your questions here)
];
const scenarios = [
    {
        id: '8c0d1d5c-0c7a-4d0c-bd61-1a1b83f78aa1',
        title: 'Healthy anxious young adult',
        summary: '22-year-old anxious but healthy, outpatient arthroscopy.',
        personality: 'Anxious, rapid speech, seeks reassurance.',
        profileJson: JSON.stringify({ age: 22 })
    }
    // (rest unchanged – keep all your scenarios)
];
/* ---------- SEED LOGIC ---------- */
async function main() {
    for (const q of questions) {
        await prisma.question.upsert({
            where: { id: q.id },
            update: {
                section: q.section,
                label: q.label,
                type: q.type,
                required: q.required,
                optionsJson: q.options ? JSON.stringify(q.options) : null
            },
            create: {
                id: q.id,
                section: q.section,
                label: q.label,
                type: q.type,
                required: q.required,
                optionsJson: q.options ? JSON.stringify(q.options) : null
            }
        });
    }
    for (const s of scenarios) {
        await prisma.scenario.upsert({
            where: { id: s.id },
            update: {
                summary: s.summary,
                personality: s.personality,
                profileJson: s.profileJson
            },
            create: {
                id: s.id,
                title: s.title,
                summary: s.summary,
                personality: s.personality,
                profileJson: s.profileJson
            }
        });
    }
}
/* ---------- ENTRY POINT ---------- */
const __filename = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
    main()
        .catch((e) => {
        console.error(e);
        process.exit(1);
    })
        .finally(async () => {
        await prisma.$disconnect();
    });
}
