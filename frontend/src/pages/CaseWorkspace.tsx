import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Clock3, Download, Loader2, MessageSquare, Printer, Sparkles, AlertTriangle, Inbox } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';

import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardHeader } from '../components/ui/card';
import { DialogContent, DialogRoot, DialogTrigger, DialogClose } from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import { Select } from '../components/ui/select';
import { Tabs } from '../components/ui/tabs';
import { Textarea } from '../components/ui/textarea';
import { Skeleton } from '../components/ui/skeleton';
import { Tooltip } from '../components/ui/tooltip';
import {
  aiAutofill,
  applyScenario,
  saveAnswers,
  sendChat,
  submitCase
} from '../lib/api';
import { useCase, useChatMessages, useQuestions, useScenarios } from '../hooks/useApi';
import { Question } from '../types/api';

const sections = ['Patient basics', 'Medical history', 'Meds & allergies', 'Airway/risk', 'Fasting', 'Consent/concerns'];

function parseValue(valueJson: string | null | undefined) {
  if (!valueJson) return null;
  try {
    return JSON.parse(valueJson);
  } catch (err) {
    return null;
  }
}

export function CaseWorkspace() {
  const { id } = useParams();
  const nav = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('survey');
  const [activeSection, setActiveSection] = useState(sections[0]);
  const [draftAnswers, setDraftAnswers] = useState<Record<string, any>>({});
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [selectedScenario, setSelectedScenario] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [autofillConfirmOpen, setAutofillConfirmOpen] = useState(false);
  const [coverage, setCoverage] = useState<{ answeredPercent: number; answeredCount: number; requiredMissingCount: number } | null>(null);
  const chatListRef = useRef<HTMLDivElement | null>(null);
  const hasAnswers = useMemo(() => Object.keys(draftAnswers).length > 0, [draftAnswers]);

  const {
    data: caseData,
    isLoading: loadingCase,
    isError: errorCase,
    error: caseError
  } = useCase(id);

  const {
    data: questions = [],
    isLoading: loadingQuestions,
    isError: errorQuestions,
    error: questionsError
  } = useQuestions();

  const {
    data: scenarios = [],
    isLoading: loadingScenarios,
    isError: errorScenarios
  } = useScenarios();

  const {
    data: chatMessages = [],
    isLoading: loadingChat,
    isError: errorChat,
    error: chatError,
    refetch: refetchChat
  } = useChatMessages(id);

  useEffect(() => {
    if (caseData?.answers) {
      const mapped: Record<string, any> = {};
      caseData.answers.forEach((a) => {
        mapped[a.questionId] = parseValue(a.valueJson);
      });
      setDraftAnswers(mapped);
    }
    if (caseData?.scenarioId) {
      setSelectedScenario(caseData.scenarioId);
    }
  }, [caseData?.answers, caseData?.scenarioId]);

  const saveMutation = useMutation({
    mutationFn: (payload: { answers: { questionId: string; value: any }[] }) => saveAnswers(id as string, payload.answers),
    onSuccess: () => {
      setSaveError(null);
      setLastSaved(new Date().toLocaleTimeString());
    },
    onError: (err: any) => {
      const message = err instanceof Error ? err.message : 'Failed to save answers';
      setSaveError(message);
      toast.error(message);
    }
  });

  // Autosave on draftAnswers change
  useEffect(() => {
    if (!id || !questions.length || caseData?.status === 'submitted') return;
    const handler = setTimeout(() => {
      const answerArray = Object.entries(draftAnswers).map(([questionId, value]) => ({ questionId, value }));
      if (answerArray.length === 0) return;
      saveMutation.mutate({ answers: answerArray });
    }, 500);
    return () => clearTimeout(handler);
  }, [draftAnswers, id, questions.length, caseData?.status, saveMutation]);

  const submitMutation = useMutation({
    mutationFn: () => submitCase(id as string),
    onSuccess: () => {
      toast.success('Case submitted');
      queryClient.invalidateQueries({ queryKey: ['case', id] });
    },
    onError: () => toast.error('Submit failed')
  });

  const chatMutation = useMutation({
    mutationFn: () => sendChat(id as string, chatInput),
    onSuccess: (messages) => {
      setChatInput('');
      queryClient.setQueryData(['case', id], (prev: any) => (prev ? { ...prev, chat: messages } : prev));
      queryClient.invalidateQueries({ queryKey: ['case', id] });
    },
    onError: () => toast.error('Chat failed')
  });

  const autofillMutation = useMutation({
    mutationFn: () => aiAutofill(id as string),
    onSuccess: (data) => {
      toast.success('Autofill completed');
      if (data.answers) {
        const mapped: Record<string, any> = { ...draftAnswers };
        data.answers.forEach((a: any) => (mapped[a.questionId] = parseValue(a.valueJson)));
        setDraftAnswers(mapped);
        queryClient.setQueryData(['case', id], (prev: any) => (prev ? { ...prev, answers: data.answers } : prev));
      }
      if (data.coverage) {
        setCoverage(data.coverage);
      }
      queryClient.invalidateQueries({ queryKey: ['case', id] });
    },
    onError: () => toast.error('Autofill failed')
  });

  // Auto-scroll chat when messages change or AI is responding
  useEffect(() => {
    if (!chatListRef.current) return;
    const el = chatListRef.current;
    el.scrollTop = el.scrollHeight;
  }, [chatMessages, chatMutation.isPending]);

  const applyScenarioMutation = useMutation({
    mutationFn: () => applyScenario(id as string, selectedScenario),
    onSuccess: () => {
      toast.success('Scenario applied');
      queryClient.invalidateQueries({ queryKey: ['case', id] });
    },
    onError: () => toast.error('Apply scenario failed')
  });

  const groupedQuestions = useMemo(() => {
    const bySection: Record<string, Question[]> = {};
    sections.forEach((s) => (bySection[s] = []));
    questions.forEach((q) => {
      bySection[q.section] = bySection[q.section] ? [...bySection[q.section], q] : [q];
    });
    return bySection;
  }, [questions]);

  const sectionCompletion = useMemo(() => {
    return sections.map((section) => {
      const qs = groupedQuestions[section] ?? [];
      const done = qs.every((q) => {
        if (!q.required) return true;
        const val = draftAnswers[q.id];
        const missing = val === null || val === undefined || val === '' || (Array.isArray(val) && val.length === 0);
        return !missing;
      });
      return { section, done };
    });
  }, [draftAnswers, groupedQuestions]);

  const requiredCount = useMemo(() => questions.filter((q) => q.required).length, [questions]);
  const answeredRequired = useMemo(() => {
    return questions.filter((q) => {
      if (!q.required) return false;
      const val = draftAnswers[q.id];
      const missing = val === null || val === undefined || val === '' || (Array.isArray(val) && val.length === 0);
      return !missing;
    }).length;
  }, [draftAnswers, questions]);
  const progress = requiredCount === 0 ? 0 : Math.round((answeredRequired / requiredCount) * 100);

  const missingRequiredBySection = useMemo(() => {
    const map: Record<string, string[]> = {};
    sections.forEach((s) => (map[s] = []));
    questions
      .filter((q) => q.required)
      .forEach((q) => {
        const value = draftAnswers[q.id];
        const missing = value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0);
        if (missing) {
          map[q.section] = [...(map[q.section] ?? []), q.id];
        }
      });
    return map;
  }, [draftAnswers, questions]);

  function goToFirstMissing() {
    for (const section of sections) {
      if (missingRequiredBySection[section]?.length) {
        setActiveTab('survey');
        setActiveSection(section);
        return;
      }
    }
  }

  const redFlags = useMemo(() => {
    const results: { tag: string; questionId: string }[] = [];
    const answersMap = draftAnswers;

    function isTruthy(value: any) {
      if (value === null || value === undefined) return false;
      if (Array.isArray(value)) return value.length > 0;
      if (typeof value === 'string') return value.trim() !== '';
      return Boolean(value);
    }

    questions.forEach((q) => {
      if (!q.redFlagTag) return;
      const val = answersMap[q.id];
      const tag = q.redFlagTag;
      let flagged = false;
      if (tag === 'ALLERGY') {
        flagged = isTruthy(val);
      } else if (tag === 'OSA') {
        flagged = val === true || (typeof val === 'string' && val.toLowerCase().includes('yes'));
      } else if (tag === 'ANTICOAG') {
        flagged = val === true || (typeof val === 'string' && val.toLowerCase().includes('yes'));
      } else if (tag === 'FASTING') {
        if (!val) flagged = true;
        else if (typeof val === 'string') {
          const dt = new Date(val);
          if (!isNaN(dt.getTime())) {
            const hours = (Date.now() - dt.getTime()) / (1000 * 60 * 60);
            flagged = hours < 8; // too recent (<8h)
          } else flagged = true;
        }
      } else {
        flagged = isTruthy(val);
      }
      if (flagged) results.push({ tag, questionId: q.id });
    });
    return results;
  }, [draftAnswers, questions]);

  const flaggedQuestionIds = useMemo(() => new Set(redFlags.map((r) => r.questionId)), [redFlags]);

  function updateAnswer(question: Question, value: any) {
    setDraftAnswers((prev) => ({ ...prev, [question.id]: value }));
  }

  function renderField(question: Question) {
    const value = draftAnswers[question.id];
    const disabled = caseData?.status === 'submitted';
    const helper = question.helperText;
    const red = question.redFlagTag;
    const isMissing = question.required && (value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0));

    return (
      <div key={question.id} className="space-y-1">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold text-slate-800">{question.label}</p>
          {question.required && <span className="text-xs text-red-500">*</span>}
          {red && <Badge variant="danger">{red}</Badge>}
          {isMissing && <span className="text-xs text-amber-600">Required</span>}
        </div>
        {question.type === 'text' && (
          <Textarea disabled={disabled} value={value ?? ''} onChange={(e) => updateAnswer(question, e.target.value)} rows={3} />
        )}
        {question.type === 'number' && (
          <Input
            disabled={disabled}
            type="number"
            value={value ?? ''}
            onChange={(e) => updateAnswer(question, e.target.value === '' ? '' : Number(e.target.value))}
          />
        )}
        {question.type === 'boolean' && (
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              disabled={disabled}
              checked={Boolean(value)}
              onChange={(e) => updateAnswer(question, e.target.checked)}
            />
            Yes
          </label>
        )}
        {question.type === 'single_choice' && (
          <Select
            disabled={disabled}
            value={value ?? ''}
            onChange={(e) => updateAnswer(question, e.target.value)}
            options={[{ label: 'Select option', value: '' }, ...(question.optionsJson ? JSON.parse(question.optionsJson) : []).map((opt: string) => ({ label: opt, value: opt }))]}
          />
        )}
        {question.type === 'multi_choice' && (
          <div className="grid grid-cols-2 gap-2">
            {(question.optionsJson ? JSON.parse(question.optionsJson) : []).map((opt: string) => {
              const checked = Array.isArray(value) ? value.includes(opt) : false;
              return (
                <label key={opt} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
                  <input
                    type="checkbox"
                    disabled={disabled}
                    checked={checked}
                    onChange={(e) => {
                      const list = Array.isArray(value) ? [...value] : [];
                      if (e.target.checked) list.push(opt);
                      else list.splice(list.indexOf(opt), 1);
                      updateAnswer(question, list);
                    }}
                  />
                  {opt}
                </label>
              );
            })}
          </div>
        )}
        {question.type === 'datetime' && (
          <Input
            disabled={disabled}
            type="datetime-local"
            value={value ?? ''}
            onChange={(e) => updateAnswer(question, e.target.value)}
          />
        )}
        {helper && <p className="text-xs text-slate-500">{helper}</p>}
      </div>
    );
  }

  function renderSurvey() {
    if (!questions.length) {
      return (
        <Card>
          <div className="space-y-2 p-4 text-sm text-slate-600">
            <p>No survey questions yet.</p>
            <p>Once questions are available, they will appear here.</p>
          </div>
        </Card>
      );
    }

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <Clock3 className="h-4 w-4" />
              {saveMutation.isPending ? 'Saving…' : saveError ? 'Save error' : lastSaved ? `Saved ${lastSaved}` : 'Autosave ready'}
            </div>
            <div className="text-sm text-slate-600">Progress {progress}%</div>
          </div>
          <div className="flex items-center gap-2">
            {caseData?.status === 'submitted' ? (
              <Badge variant="success">Submitted</Badge>
            ) : (
              <DialogRoot open={confirmOpen} onOpenChange={setConfirmOpen}>
                <DialogTrigger asChild>
                  <Button disabled={submitMutation.isPending || answeredRequired < requiredCount}>
                    {submitMutation.isPending ? 'Submitting…' : 'Submit case'}
                  </Button>
                </DialogTrigger>
                <DialogContent
                  title="Submit case?"
                  description="Submission locks further edits. Ensure required fields are complete."
                >
                  <div className="mt-2 space-y-3 text-sm text-slate-700">
                    {answeredRequired < requiredCount && (
                      <div className="rounded-lg bg-amber-50 px-3 py-2 text-amber-800">
                        {requiredCount - answeredRequired} required question(s) still missing.
                      </div>
                    )}
                    <div className="flex justify-end gap-2">
                      <DialogClose asChild>
                        <Button variant="outline">Cancel</Button>
                      </DialogClose>
                      <Button
                        onClick={() => {
                          submitMutation.mutate();
                          setConfirmOpen(false);
                        }}
                        disabled={submitMutation.isPending || answeredRequired < requiredCount}
                      >
                        Confirm submit
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </DialogRoot>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-3 shadow-soft">
          {sectionCompletion.map((step, idx) => (
            <div key={step.section} className="flex items-center gap-2">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold shadow-soft ${
                  step.done ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {idx + 1}
              </div>
              <button
                className="text-sm font-semibold text-slate-700 transition hover:text-brand-600"
                onClick={() => setActiveSection(step.section)}
                disabled={caseData?.status === 'submitted'}
              >
                {step.section}
              </button>
              {idx < sectionCompletion.length - 1 && <div className="mx-2 h-px w-6 bg-slate-200" />}
            </div>
          ))}
        </div>
        <div className="grid gap-4">
          <Card>
            <CardHeader title={activeSection} />
            <div className="grid gap-4 md:grid-cols-2">{groupedQuestions[activeSection]?.map(renderSurveyField)}</div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm text-slate-600">
                {missingRequiredBySection[activeSection]?.length ? (
                  <span className="text-amber-700">{missingRequiredBySection[activeSection].length} required missing</span>
                ) : (
                  <span className="text-emerald-600">Section complete</span>
                )}
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  disabled={activeSection === sections[0] || caseData?.status === 'submitted'}
                  onClick={() => {
                    const idx = sections.indexOf(activeSection);
                    if (idx > 0) setActiveSection(sections[idx - 1]);
                  }}
                >
                  Previous
                </Button>
                <Button
                  disabled={activeSection === sections[sections.length - 1] || missingRequiredBySection[activeSection]?.length > 0 || caseData?.status === 'submitted'}
                  onClick={() => {
                    const idx = sections.indexOf(activeSection);
                    if (idx < sections.length - 1) setActiveSection(sections[idx + 1]);
                  }}
                >
                  Next section
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  function renderSurveyField(question: Question) {
    return renderField(question);
  }

  function renderChat() {
    return (
      <div className="grid gap-4 lg:grid-cols-[2fr,1fr]">
        <Card>
          <CardHeader title="Patient chat" subtitle="Short, realistic patient replies." />
          <div className="space-y-3">
            <div ref={chatListRef} className="max-h-[480px] space-y-3 overflow-y-auto rounded-xl bg-slate-50 p-3">
              {chatMessages.map((m) => (
                <div key={m.id} className={`flex ${m.role === 'student' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm shadow ${
                      m.role === 'student' ? 'bg-brand-600 text-white' : 'bg-white text-slate-800'
                    }`}
                  >
                    <p>{m.content}</p>
                    <span className="mt-1 block text-[10px] opacity-70">{new Date(m.createdAt).toLocaleTimeString()}</span>
                  </div>
                </div>
              ))}
              {loadingChat &&
                Array.from({ length: 3 }).map((_, idx) => (
                  <div key={`chat-skel-${idx}`} className={`flex ${idx % 2 === 0 ? 'justify-start' : 'justify-end'}`}>
                    <div className="max-w-[80%] space-y-2 rounded-2xl bg-white p-3 shadow">
                      <Skeleton className="h-3 w-32" />
                      <Skeleton className="h-2 w-12" />
                    </div>
                  </div>
                ))}
              {!loadingChat && chatMessages.length === 0 && !errorChat && (
                <div className="flex items-center gap-2 rounded-xl bg-white p-3 text-sm text-slate-500">
                  <Inbox className="h-4 w-4" /> No messages yet. Start by asking the patient.
                </div>
              )}
              {errorChat && (
                <div className="flex items-center gap-2 text-sm text-red-500">
                  <span>Failed to load chat{chatError instanceof Error ? `: ${chatError.message}` : ''}.</span>
                  <Button size="sm" variant="outline" onClick={() => refetchChat()}>
                    Retry
                  </Button>
                </div>
              )}
              {chatMutation.isPending && (
                <div className="flex justify-start text-sm text-slate-500">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Patient is typing…
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask the patient a question"
                className="flex-1"
                disabled={caseData?.status === 'submitted' || chatMutation.isPending}
              />
              <Button disabled={!chatInput || chatMutation.isPending || caseData?.status === 'submitted'} onClick={() => chatMutation.mutate()}>
                <MessageSquare className="h-4 w-4" /> Send
              </Button>
              <DialogRoot open={autofillConfirmOpen} onOpenChange={setAutofillConfirmOpen}>
                <Tooltip content="Uses chat + profile to propose answers.">
                  <DialogTrigger asChild>
                    <Button
                      variant="outline"
                      disabled={
                        autofillMutation.isPending ||
                        caseData?.status === 'submitted' ||
                        chatMessages.length === 0
                      }
                    >
                      <Sparkles className="h-4 w-4" /> {autofillMutation.isPending ? 'Autofilling…' : 'Autofill survey'}
                    </Button>
                  </DialogTrigger>
                </Tooltip>
                <DialogContent title="Autofill from chat?" description="This may overwrite draft answers based on chat and profile." >
                  <div className="mt-2 space-y-3 text-sm text-slate-700">
                    <div className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-amber-800">
                      <AlertTriangle className="h-4 w-4" />
                      <span>Autofill will overwrite existing draft answers for questions it can infer.</span>
                    </div>
                    <div className="flex justify-end gap-2">
                      <DialogClose asChild>
                        <Button variant="outline">Cancel</Button>
                      </DialogClose>
                      <Button
                        onClick={() => {
                          autofillMutation.mutate();
                          setAutofillConfirmOpen(false);
                        }}
                        disabled={autofillMutation.isPending}
                      >
                        Run autofill
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </DialogRoot>
            </div>
            {chatMutation.isError && (
              <div className="flex items-center gap-2 text-sm text-red-500">
                <span>Message failed to send.</span>
                <Button size="sm" variant="outline" onClick={() => chatMutation.mutate()}>
                  Retry
                </Button>
              </div>
            )}
            {caseData?.status === 'submitted' && <p className="text-xs text-slate-500">Case is locked; chat and AI autofill disabled.</p>}
            {coverage && (
              <div className="flex flex-wrap items-center gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
                <span>Coverage: {coverage.answeredPercent}% ({coverage.answeredCount} answered)</span>
                <span>
                  Missing required: {coverage.requiredMissingCount}{' '}
                  {coverage.requiredMissingCount > 0 && (
                    <Button size="sm" variant="ghost" onClick={goToFirstMissing}>
                      Go to missing required
                    </Button>
                  )}
                </span>
              </div>
            )}
          </div>
        </Card>
        <Card>
          <CardHeader title="Red flags" subtitle="Auto-highlighted from answers" />
          <div className="flex flex-wrap gap-2">
            {redFlags.length === 0 && <p className="text-sm text-slate-500">No red flags marked yet.</p>}
            {redFlags.map((flag, idx) => (
              <Badge key={`${flag.tag}-${idx}`} variant="danger">
                {flag.tag}
              </Badge>
            ))}
          </div>
          <div className="mt-4 text-xs text-slate-500">
            Patient replies are bounded: no medical advice, only profile facts.
          </div>
        </Card>
      </div>
    );
  }

  function renderProfile() {
    return (
      <div className="grid gap-4 lg:grid-cols-[2fr,1fr]">
        <Card>
          <CardHeader title="Patient profile" subtitle="Applied scenario or custom notes" />
          {caseData?.profile?.profileJson ? (
            <pre className="rounded-xl bg-slate-50 p-4 text-xs text-slate-800">{caseData.profile.profileJson}</pre>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
              No scenario applied yet. Choose one to auto-fill a patient profile.
            </div>
          )}
        </Card>
        <Card>
          <CardHeader title="Apply scenario" subtitle="Load a scenario profile" />
          <div className="space-y-3">
            <Select
              value={selectedScenario}
              onChange={(e) => setSelectedScenario(e.target.value)}
              options={[{ label: 'Choose a scenario', value: '' }, ...scenarios.map((s) => ({ label: s.title, value: s.id }))]}
              disabled={caseData?.status === 'submitted'}
            />
            {loadingScenarios && <p className="text-xs text-slate-500">Loading scenarios…</p>}
            {errorScenarios && <p className="text-xs text-red-500">Failed to load scenarios.</p>}
            <Button
              disabled={!selectedScenario || applyScenarioMutation.isPending || caseData?.status === 'submitted'}
              onClick={() => applyScenarioMutation.mutate()}
            >
              {applyScenarioMutation.isPending ? 'Applying…' : 'Apply scenario'}
            </Button>
            {caseData?.scenario && (
              <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                <p className="font-semibold">{caseData.scenario.title}</p>
                <p className="text-slate-500">{caseData.scenario.summary}</p>
                <p className="mt-1 text-xs text-slate-500">Personality: {caseData.scenario.personality}</p>
              </div>
            )}
          </div>
        </Card>
      </div>
    );
  }

  function renderReview() {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            Answered {answeredRequired}/{requiredCount} required
          </div>
          <div className="flex gap-2 print-hide">
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print / export
            </Button>
            <Button variant="ghost" onClick={() => toast.info('Export to PDF via browser print dialog.')}> 
              <Download className="h-4 w-4" />
            </Button>
          </div>
        </div>
        {!hasAnswers && (
          <Card className="print:shadow-none">
            <div className="space-y-2 p-4 text-sm text-slate-600">
              <p>No answers yet.</p>
              <p>Fill out the survey to see review details here.</p>
            </div>
          </Card>
        )}
        {hasAnswers &&
          sections.map((section) => (
            <Card key={section} className="print:shadow-none">
              <CardHeader title={section} />
              <div className="space-y-3">
                {groupedQuestions[section]?.map((q) => {
                  const value = draftAnswers[q.id];
                  const missing =
                    q.required && (value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0));
                  return (
                    <div key={q.id} className={`rounded-xl border p-3 ${missing ? 'border-amber-300 bg-amber-50' : 'border-slate-200'}`}>
                      <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-800">
                        {q.label}
                        {flaggedQuestionIds.has(q.id) && q.redFlagTag && <Badge variant="danger">{q.redFlagTag}</Badge>}
                        {missing && <Badge variant="warning">Missing</Badge>}
                      </div>
                      <p className="text-sm text-slate-700">
                        {renderAnswerValue(q, value)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </Card>
          ))}
      </div>
    );
  }

  function renderAnswerValue(question: Question, value: any) {
    if (value === null || value === undefined || value === '') return '—';
    if (question.type === 'boolean') return value ? 'Yes' : 'No';
    if (question.type === 'multi_choice') return Array.isArray(value) ? value.join(', ') : String(value);
    return String(value);
  }

  function renderWorkspaceSkeleton() {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-2">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-9 w-20" />
        </div>
        <Card>
          <div className="space-y-3 p-4">
            <Skeleton className="h-10 w-full" />
            <div className="grid gap-3 md:grid-cols-2">
              {Array.from({ length: 4 }).map((_, idx) => (
                <Skeleton key={`survey-skel-${idx}`} className="h-20 w-full" />
              ))}
            </div>
          </div>
        </Card>
        <Card>
          <div className="space-y-2 p-4">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-48" />
          </div>
        </Card>
      </div>
    );
  }

  const caseErrorMessage = caseError instanceof Error ? caseError.message : 'Failed to load case';
  const questionsErrorMessage = questionsError instanceof Error ? questionsError.message : 'Failed to load questions';

  if (loadingCase || loadingQuestions) return renderWorkspaceSkeleton();
  if (errorCase) return <p className="text-sm text-red-500">{caseErrorMessage}</p>;
  if (errorQuestions) return <p className="text-sm text-red-500">{questionsErrorMessage}</p>;
  if (!caseData) return <p className="text-sm text-red-500">Case not found.</p>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{caseData.title}</h1>
          <p className="text-sm text-slate-500">
            {caseData.status === 'submitted' ? 'Locked - submitted' : 'Draft'} • Last updated {new Date(caseData.updatedAt).toLocaleString()}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {caseData.status === 'submitted' && <Badge variant="success">Submitted</Badge>}
          {redFlags.length > 0 &&
            Array.from(new Set(redFlags.map((r) => r.tag))).map((tag) => (
              <Tooltip key={tag} content="Potential risk based on answers">
                <Badge variant="danger">{tag}</Badge>
              </Tooltip>
            ))}
          <Button variant="outline" onClick={() => nav('/')}>Back</Button>
        </div>
      </div>

      <Tabs
        tabs={[
          { id: 'survey', label: 'Survey' },
          { id: 'chat', label: 'Chat' },
          { id: 'profile', label: 'Profile' },
          { id: 'review', label: 'Review' }
        ]}
        value={activeTab}
        onChange={(id) => setActiveTab(id)}
      />

      {activeTab === 'survey' && renderSurvey()}
      {activeTab === 'chat' && renderChat()}
      {activeTab === 'profile' && renderProfile()}
      {activeTab === 'review' && renderReview()}
    </div>
  );
}
