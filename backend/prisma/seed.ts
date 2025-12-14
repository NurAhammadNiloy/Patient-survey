import { PrismaClient, QuestionType } from '@prisma/client';

const prisma = new PrismaClient();

const questions: Array<{
  id: string;
  section: string;
  label: string;
  type: QuestionType;
  required: boolean;
  options?: string[];
  helperText?: string;
  redFlagTag?: string;
}> = [
  // Patient basics
  { id: 'basics_full_name', section: 'Patient basics', label: 'Full name', type: QuestionType.text, required: true },
  { id: 'basics_age', section: 'Patient basics', label: 'Age (years)', type: QuestionType.number, required: true },
  {
    id: 'basics_gender',
    section: 'Patient basics',
    label: 'Gender',
    type: QuestionType.single_choice,
    required: false,
    options: ['Female', 'Male', 'Non-binary', 'Prefer not to say']
  },
  { id: 'basics_height', section: 'Patient basics', label: 'Height (cm)', type: QuestionType.number, required: false },
  { id: 'basics_weight', section: 'Patient basics', label: 'Weight (kg)', type: QuestionType.number, required: false },
  {
    id: 'basics_language',
    section: 'Patient basics',
    label: 'Preferred language',
    type: QuestionType.single_choice,
    required: false,
    options: ['English', 'Spanish', 'French', 'Other']
  },
  { id: 'basics_procedure', section: 'Patient basics', label: 'Planned procedure', type: QuestionType.text, required: true },
  { id: 'basics_surgeon', section: 'Patient basics', label: 'Surgeon/team', type: QuestionType.text, required: false },
  { id: 'basics_support', section: 'Patient basics', label: 'Has support person available?', type: QuestionType.boolean, required: false },
  { id: 'basics_contact', section: 'Patient basics', label: 'Emergency contact', type: QuestionType.text, required: false },

  // Medical history
  {
    id: 'history_conditions',
    section: 'Medical history',
    label: 'Chronic conditions',
    type: QuestionType.multi_choice,
    required: false,
    options: ['Hypertension', 'Diabetes', 'Asthma', 'COPD', 'CKD', 'CAD', 'None', 'Other']
  },
  { id: 'history_other', section: 'Medical history', label: 'Other conditions (free text)', type: QuestionType.text, required: false },
  { id: 'history_prior_surgeries', section: 'Medical history', label: 'Prior surgeries or anesthesia issues', type: QuestionType.text, required: false },
  {
    id: 'history_anesthesia_comp',
    section: 'Medical history',
    label: 'Previous difficult anesthesia',
    type: QuestionType.boolean,
    required: false,
    helperText: 'Include severe nausea, awareness, or airway trouble'
  },
  {
    id: 'history_osa',
    section: 'Medical history',
    label: 'Diagnosed OSA or sleep apnea symptoms',
    type: QuestionType.boolean,
    required: false,
    helperText: 'CPAP use, snoring, witnessed apneas',
    redFlagTag: 'OSA'
  },
  { id: 'history_cardiac', section: 'Medical history', label: 'Cardiac history (CHF/MI/arrhythmia)', type: QuestionType.text, required: false },
  { id: 'history_respiratory', section: 'Medical history', label: 'Respiratory issues (asthma/COPD)', type: QuestionType.text, required: false },
  { id: 'history_bleeding', section: 'Medical history', label: 'Bleeding/clotting disorders', type: QuestionType.boolean, required: false, redFlagTag: 'ANTICOAG' },
  { id: 'history_gi', section: 'Medical history', label: 'GERD or reflux symptoms', type: QuestionType.boolean, required: false },

  // Meds & allergies
  { id: 'meds_current', section: 'Meds & allergies', label: 'Current medications', type: QuestionType.text, required: true },
  { id: 'meds_blood_thinner', section: 'Meds & allergies', label: 'On blood thinner/anticoagulant', type: QuestionType.boolean, required: false, redFlagTag: 'ANTICOAG' },
  { id: 'meds_blood_thinner_name', section: 'Meds & allergies', label: 'Name of anticoagulant', type: QuestionType.text, required: false, helperText: 'e.g., apixaban, warfarin' },
  { id: 'meds_last_dose', section: 'Meds & allergies', label: 'Last dose of anticoagulant', type: QuestionType.datetime, required: false, helperText: 'Date and time of last dose', redFlagTag: 'ANTICOAG' },
  { id: 'meds_beta_blocker', section: 'Meds & allergies', label: 'On beta blocker', type: QuestionType.boolean, required: false },
  { id: 'meds_steroid', section: 'Meds & allergies', label: 'Chronic steroid use', type: QuestionType.boolean, required: false },
  { id: 'meds_herbal', section: 'Meds & allergies', label: 'Herbal/supplements', type: QuestionType.text, required: false },
  { id: 'allergy_any', section: 'Meds & allergies', label: 'Any medication or material allergies', type: QuestionType.boolean, required: true, redFlagTag: 'ALLERGY' },
  {
    id: 'allergy_list',
    section: 'Meds & allergies',
    label: 'Allergy list',
    type: QuestionType.multi_choice,
    required: false,
    options: ['Latex', 'Antibiotics', 'NSAIDs', 'Opioids', 'Chlorhexidine', 'Other']
  },
  { id: 'allergy_reaction', section: 'Meds & allergies', label: 'Describe reactions', type: QuestionType.text, required: false, helperText: 'Describe most severe reaction' },

  // Airway / risk
  {
    id: 'airway_mallampati',
    section: 'Airway/risk',
    label: 'Mallampati class',
    type: QuestionType.single_choice,
    required: false,
    options: ['I', 'II', 'III', 'IV'],
    helperText: 'Patient seated, mouth open, tongue out'
  },
  { id: 'airway_neck', section: 'Airway/risk', label: 'Neck mobility', type: QuestionType.single_choice, required: false, options: ['Normal', 'Limited'] },
  { id: 'airway_dentition', section: 'Airway/risk', label: 'Dentition status', type: QuestionType.text, required: false },
  { id: 'airway_difficult_history', section: 'Airway/risk', label: 'History of difficult airway', type: QuestionType.boolean, required: false, redFlagTag: 'OSA' },
  { id: 'airway_snoring', section: 'Airway/risk', label: 'Loud snoring or witnessed apneas', type: QuestionType.boolean, required: false, redFlagTag: 'OSA' },
  { id: 'airway_bmi40', section: 'Airway/risk', label: 'BMI > 40', type: QuestionType.boolean, required: false, redFlagTag: 'OSA' },
  { id: 'airway_reflux', section: 'Airway/risk', label: 'Significant reflux/GERD', type: QuestionType.boolean, required: false },

  // Fasting
  { id: 'fasting_last_solid', section: 'Fasting', label: 'Last solid food time', type: QuestionType.datetime, required: true, helperText: 'Time patient last ate solids', redFlagTag: 'FASTING' },
  { id: 'fasting_last_clear', section: 'Fasting', label: 'Last clear liquid time', type: QuestionType.datetime, required: false },
  { id: 'fasting_followed', section: 'Fasting', label: 'Followed fasting instructions', type: QuestionType.boolean, required: true },
  { id: 'fasting_nausea', section: 'Fasting', label: 'Nausea/vomiting today', type: QuestionType.boolean, required: false },

  // Consent / concerns
  { id: 'consent_understanding', section: 'Consent/concerns', label: 'Understands procedure plan', type: QuestionType.boolean, required: true },
  { id: 'consent_questions', section: 'Consent/concerns', label: 'Patient questions/concerns', type: QuestionType.text, required: false },
  { id: 'consent_pain_plan', section: 'Consent/concerns', label: 'Pain plan discussed', type: QuestionType.boolean, required: false },
  { id: 'consent_blood', section: 'Consent/concerns', label: 'Blood product consent', type: QuestionType.boolean, required: false },
  { id: 'consent_pregnancy', section: 'Consent/concerns', label: 'Possible pregnancy', type: QuestionType.boolean, required: false },
  { id: 'consent_goals', section: 'Consent/concerns', label: 'Patient goals or worries', type: QuestionType.text, required: false }
];

const scenarios = [
  {
    title: 'Healthy anxious young adult',
    summary: '22-year-old anxious but healthy, outpatient arthroscopy.',
    personality: 'Anxious, rapid speech, seeks reassurance.',
    profileJson: JSON.stringify({ age: 22, sex: 'female', bmi: 23, conditions: [], meds: ['multivitamin'] })
  },
  {
    title: 'Elderly diabetic with HTN',
    summary: '74-year-old with diabetes and hypertension on beta blocker.',
    personality: 'Calm, concise answers, slight hearing difficulty.',
    profileJson: JSON.stringify({ age: 74, sex: 'male', bmi: 29, conditions: ['Type 2 diabetes', 'Hypertension'] })
  },
  {
    title: 'Obese with OSA and GERD',
    summary: '52-year-old BMI 42, diagnosed OSA on CPAP, reflux history, prior difficult airway.',
    personality: 'Speaks slowly, practical, uses CPAP nightly.',
    profileJson: JSON.stringify({ age: 52, sex: 'male', bmi: 42, conditions: ['OSA', 'GERD'] })
  },
  {
    title: 'AFib on anticoagulant',
    summary: '68-year-old with atrial fibrillation on apixaban, CAD.',
    personality: 'Measured, follows instructions closely.',
    profileJson: JSON.stringify({ age: 68, sex: 'female', conditions: ['Atrial fibrillation', 'Coronary artery disease'] })
  },
  {
    title: 'Latex and antibiotic allergy',
    summary: '45-year-old with latex and amoxicillin allergy, prior PONV.',
    personality: 'Friendly, detailed when asked, mild nausea concern.',
    profileJson: JSON.stringify({ age: 45, sex: 'female', allergies: [{ item: 'Latex' }, { item: 'Amoxicillin' }] })
  }
];

async function runSeed() {
  // Questions
  for (const q of questions) {
    await prisma.question.upsert({
      where: { id: q.id },
      update: {
        section: q.section,
        label: q.label,
        type: q.type,
        required: q.required,
        optionsJson: q.options ? JSON.stringify(q.options) : null,
        helperText: q.helperText ?? null,
        redFlagTag: q.redFlagTag ?? null
      },
      create: {
        id: q.id,
        section: q.section,
        label: q.label,
        type: q.type,
        required: q.required,
        optionsJson: q.options ? JSON.stringify(q.options) : null,
        helperText: q.helperText ?? null,
        redFlagTag: q.redFlagTag ?? null
      }
    });
  }

  // Scenarios
  for (const s of scenarios) {
    await prisma.scenario.create({
      data: {
        title: s.title,
        summary: s.summary,
        personality: s.personality,
        profileJson: s.profileJson
      }
    });
  }
}

runSeed()
  .then(() => console.log('✅ Seed complete'))
  .catch((e) => {
    console.error('❌ Seed failed', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
