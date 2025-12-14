import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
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
import { aiAutofill, applyScenario, saveAnswers, sendChat, submitCase } from '../lib/api';
import { useCase, useChatMessages, useQuestions, useScenarios } from '../hooks/useApi';
const sections = ['Patient basics', 'Medical history', 'Meds & allergies', 'Airway/risk', 'Fasting', 'Consent/concerns'];
function parseValue(valueJson) {
    if (!valueJson)
        return null;
    try {
        return JSON.parse(valueJson);
    }
    catch (err) {
        return null;
    }
}
export function CaseWorkspace() {
    const { id } = useParams();
    const nav = useNavigate();
    const queryClient = useQueryClient();
    const [activeTab, setActiveTab] = useState('survey');
    const [activeSection, setActiveSection] = useState(sections[0]);
    const [draftAnswers, setDraftAnswers] = useState({});
    const [lastSaved, setLastSaved] = useState(null);
    const [saveError, setSaveError] = useState(null);
    const [chatInput, setChatInput] = useState('');
    const [selectedScenario, setSelectedScenario] = useState('');
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [autofillConfirmOpen, setAutofillConfirmOpen] = useState(false);
    const [coverage, setCoverage] = useState(null);
    const chatListRef = useRef(null);
    const hasAnswers = useMemo(() => Object.keys(draftAnswers).length > 0, [draftAnswers]);
    const { data: caseData, isLoading: loadingCase, isError: errorCase, error: caseError } = useCase(id);
    const { data: questions = [], isLoading: loadingQuestions, isError: errorQuestions, error: questionsError } = useQuestions();
    const { data: scenarios = [], isLoading: loadingScenarios, isError: errorScenarios } = useScenarios();
    const { data: chatMessages = [], isLoading: loadingChat, isError: errorChat, error: chatError, refetch: refetchChat } = useChatMessages(id);
    useEffect(() => {
        if (caseData?.answers) {
            const mapped = {};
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
        mutationFn: (payload) => saveAnswers(id, payload.answers),
        onSuccess: () => {
            setSaveError(null);
            setLastSaved(new Date().toLocaleTimeString());
        },
        onError: (err) => {
            const message = err instanceof Error ? err.message : 'Failed to save answers';
            setSaveError(message);
            toast.error(message);
        }
    });
    // Autosave on draftAnswers change
    useEffect(() => {
        if (!id || !questions.length || caseData?.status === 'submitted')
            return;
        const handler = setTimeout(() => {
            const answerArray = Object.entries(draftAnswers).map(([questionId, value]) => ({ questionId, value }));
            if (answerArray.length === 0)
                return;
            saveMutation.mutate({ answers: answerArray });
        }, 500);
        return () => clearTimeout(handler);
    }, [draftAnswers, id, questions.length, caseData?.status, saveMutation]);
    const submitMutation = useMutation({
        mutationFn: () => submitCase(id),
        onSuccess: () => {
            toast.success('Case submitted');
            queryClient.invalidateQueries({ queryKey: ['case', id] });
        },
        onError: () => toast.error('Submit failed')
    });
    const chatMutation = useMutation({
        mutationFn: () => sendChat(id, chatInput),
        onSuccess: (messages) => {
            setChatInput('');
            queryClient.setQueryData(['case', id], (prev) => (prev ? { ...prev, chat: messages } : prev));
            queryClient.invalidateQueries({ queryKey: ['case', id] });
        },
        onError: () => toast.error('Chat failed')
    });
    const autofillMutation = useMutation({
        mutationFn: () => aiAutofill(id),
        onSuccess: (data) => {
            toast.success('Autofill completed');
            if (data.answers) {
                const mapped = { ...draftAnswers };
                data.answers.forEach((a) => (mapped[a.questionId] = parseValue(a.valueJson)));
                setDraftAnswers(mapped);
                queryClient.setQueryData(['case', id], (prev) => (prev ? { ...prev, answers: data.answers } : prev));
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
        if (!chatListRef.current)
            return;
        const el = chatListRef.current;
        el.scrollTop = el.scrollHeight;
    }, [chatMessages, chatMutation.isPending]);
    const applyScenarioMutation = useMutation({
        mutationFn: () => applyScenario(id, selectedScenario),
        onSuccess: () => {
            toast.success('Scenario applied');
            queryClient.invalidateQueries({ queryKey: ['case', id] });
        },
        onError: () => toast.error('Apply scenario failed')
    });
    const groupedQuestions = useMemo(() => {
        const bySection = {};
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
                if (!q.required)
                    return true;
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
            if (!q.required)
                return false;
            const val = draftAnswers[q.id];
            const missing = val === null || val === undefined || val === '' || (Array.isArray(val) && val.length === 0);
            return !missing;
        }).length;
    }, [draftAnswers, questions]);
    const progress = requiredCount === 0 ? 0 : Math.round((answeredRequired / requiredCount) * 100);
    const missingRequiredBySection = useMemo(() => {
        const map = {};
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
        const results = [];
        const answersMap = draftAnswers;
        function isTruthy(value) {
            if (value === null || value === undefined)
                return false;
            if (Array.isArray(value))
                return value.length > 0;
            if (typeof value === 'string')
                return value.trim() !== '';
            return Boolean(value);
        }
        questions.forEach((q) => {
            if (!q.redFlagTag)
                return;
            const val = answersMap[q.id];
            const tag = q.redFlagTag;
            let flagged = false;
            if (tag === 'ALLERGY') {
                flagged = isTruthy(val);
            }
            else if (tag === 'OSA') {
                flagged = val === true || (typeof val === 'string' && val.toLowerCase().includes('yes'));
            }
            else if (tag === 'ANTICOAG') {
                flagged = val === true || (typeof val === 'string' && val.toLowerCase().includes('yes'));
            }
            else if (tag === 'FASTING') {
                if (!val)
                    flagged = true;
                else if (typeof val === 'string') {
                    const dt = new Date(val);
                    if (!isNaN(dt.getTime())) {
                        const hours = (Date.now() - dt.getTime()) / (1000 * 60 * 60);
                        flagged = hours < 8; // too recent (<8h)
                    }
                    else
                        flagged = true;
                }
            }
            else {
                flagged = isTruthy(val);
            }
            if (flagged)
                results.push({ tag, questionId: q.id });
        });
        return results;
    }, [draftAnswers, questions]);
    const flaggedQuestionIds = useMemo(() => new Set(redFlags.map((r) => r.questionId)), [redFlags]);
    function updateAnswer(question, value) {
        setDraftAnswers((prev) => ({ ...prev, [question.id]: value }));
    }
    function renderField(question) {
        const value = draftAnswers[question.id];
        const disabled = caseData?.status === 'submitted';
        const helper = question.helperText;
        const red = question.redFlagTag;
        const isMissing = question.required && (value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0));
        return (_jsxs("div", { className: "space-y-1", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx("p", { className: "text-sm font-semibold text-slate-800", children: question.label }), question.required && _jsx("span", { className: "text-xs text-red-500", children: "*" }), red && _jsx(Badge, { variant: "danger", children: red }), isMissing && _jsx("span", { className: "text-xs text-amber-600", children: "Required" })] }), question.type === 'text' && (_jsx(Textarea, { disabled: disabled, value: value ?? '', onChange: (e) => updateAnswer(question, e.target.value), rows: 3 })), question.type === 'number' && (_jsx(Input, { disabled: disabled, type: "number", value: value ?? '', onChange: (e) => updateAnswer(question, e.target.value === '' ? '' : Number(e.target.value)) })), question.type === 'boolean' && (_jsxs("label", { className: "flex items-center gap-2 text-sm text-slate-700", children: [_jsx("input", { type: "checkbox", disabled: disabled, checked: Boolean(value), onChange: (e) => updateAnswer(question, e.target.checked) }), "Yes"] })), question.type === 'single_choice' && (_jsx(Select, { disabled: disabled, value: value ?? '', onChange: (e) => updateAnswer(question, e.target.value), options: [{ label: 'Select option', value: '' }, ...(question.optionsJson ? JSON.parse(question.optionsJson) : []).map((opt) => ({ label: opt, value: opt }))] })), question.type === 'multi_choice' && (_jsx("div", { className: "grid grid-cols-2 gap-2", children: (question.optionsJson ? JSON.parse(question.optionsJson) : []).map((opt) => {
                        const checked = Array.isArray(value) ? value.includes(opt) : false;
                        return (_jsxs("label", { className: "flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm", children: [_jsx("input", { type: "checkbox", disabled: disabled, checked: checked, onChange: (e) => {
                                        const list = Array.isArray(value) ? [...value] : [];
                                        if (e.target.checked)
                                            list.push(opt);
                                        else
                                            list.splice(list.indexOf(opt), 1);
                                        updateAnswer(question, list);
                                    } }), opt] }, opt));
                    }) })), question.type === 'datetime' && (_jsx(Input, { disabled: disabled, type: "datetime-local", value: value ?? '', onChange: (e) => updateAnswer(question, e.target.value) })), helper && _jsx("p", { className: "text-xs text-slate-500", children: helper })] }, question.id));
    }
    function renderSurvey() {
        if (!questions.length) {
            return (_jsx(Card, { children: _jsxs("div", { className: "space-y-2 p-4 text-sm text-slate-600", children: [_jsx("p", { children: "No survey questions yet." }), _jsx("p", { children: "Once questions are available, they will appear here." })] }) }));
        }
        return (_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3", children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsxs("div", { className: "flex items-center gap-2 text-sm text-slate-600", children: [_jsx(Clock3, { className: "h-4 w-4" }), saveMutation.isPending ? 'Saving…' : saveError ? 'Save error' : lastSaved ? `Saved ${lastSaved}` : 'Autosave ready'] }), _jsxs("div", { className: "text-sm text-slate-600", children: ["Progress ", progress, "%"] })] }), _jsx("div", { className: "flex items-center gap-2", children: caseData?.status === 'submitted' ? (_jsx(Badge, { variant: "success", children: "Submitted" })) : (_jsxs(DialogRoot, { open: confirmOpen, onOpenChange: setConfirmOpen, children: [_jsx(DialogTrigger, { asChild: true, children: _jsx(Button, { disabled: submitMutation.isPending || answeredRequired < requiredCount, children: submitMutation.isPending ? 'Submitting…' : 'Submit case' }) }), _jsx(DialogContent, { title: "Submit case?", description: "Submission locks further edits. Ensure required fields are complete.", children: _jsxs("div", { className: "mt-2 space-y-3 text-sm text-slate-700", children: [answeredRequired < requiredCount && (_jsxs("div", { className: "rounded-lg bg-amber-50 px-3 py-2 text-amber-800", children: [requiredCount - answeredRequired, " required question(s) still missing."] })), _jsxs("div", { className: "flex justify-end gap-2", children: [_jsx(DialogClose, { asChild: true, children: _jsx(Button, { variant: "outline", children: "Cancel" }) }), _jsx(Button, { onClick: () => {
                                                                submitMutation.mutate();
                                                                setConfirmOpen(false);
                                                            }, disabled: submitMutation.isPending || answeredRequired < requiredCount, children: "Confirm submit" })] })] }) })] })) })] }), _jsx("div", { className: "flex flex-wrap items-center gap-3 rounded-2xl bg-white p-3 shadow-soft", children: sectionCompletion.map((step, idx) => (_jsxs("div", { className: "flex items-center gap-2", children: [_jsx("div", { className: `flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold shadow-soft ${step.done ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-700'}`, children: idx + 1 }), _jsx("button", { className: "text-sm font-semibold text-slate-700 transition hover:text-brand-600", onClick: () => setActiveSection(step.section), disabled: caseData?.status === 'submitted', children: step.section }), idx < sectionCompletion.length - 1 && _jsx("div", { className: "mx-2 h-px w-6 bg-slate-200" })] }, step.section))) }), _jsx("div", { className: "grid gap-4", children: _jsxs(Card, { children: [_jsx(CardHeader, { title: activeSection }), _jsx("div", { className: "grid gap-4 md:grid-cols-2", children: groupedQuestions[activeSection]?.map(renderSurveyField) }), _jsxs("div", { className: "mt-4 flex flex-wrap items-center justify-between gap-3", children: [_jsx("div", { className: "text-sm text-slate-600", children: missingRequiredBySection[activeSection]?.length ? (_jsxs("span", { className: "text-amber-700", children: [missingRequiredBySection[activeSection].length, " required missing"] })) : (_jsx("span", { className: "text-emerald-600", children: "Section complete" })) }), _jsxs("div", { className: "flex gap-2", children: [_jsx(Button, { variant: "outline", disabled: activeSection === sections[0] || caseData?.status === 'submitted', onClick: () => {
                                                    const idx = sections.indexOf(activeSection);
                                                    if (idx > 0)
                                                        setActiveSection(sections[idx - 1]);
                                                }, children: "Previous" }), _jsx(Button, { disabled: activeSection === sections[sections.length - 1] || missingRequiredBySection[activeSection]?.length > 0 || caseData?.status === 'submitted', onClick: () => {
                                                    const idx = sections.indexOf(activeSection);
                                                    if (idx < sections.length - 1)
                                                        setActiveSection(sections[idx + 1]);
                                                }, children: "Next section" })] })] })] }) })] }));
    }
    function renderSurveyField(question) {
        return renderField(question);
    }
    function renderChat() {
        return (_jsxs("div", { className: "grid gap-4 lg:grid-cols-[2fr,1fr]", children: [_jsxs(Card, { children: [_jsx(CardHeader, { title: "Patient chat", subtitle: "Short, realistic patient replies." }), _jsxs("div", { className: "space-y-3", children: [_jsxs("div", { ref: chatListRef, className: "max-h-[480px] space-y-3 overflow-y-auto rounded-xl bg-slate-50 p-3", children: [chatMessages.map((m) => (_jsx("div", { className: `flex ${m.role === 'student' ? 'justify-end' : 'justify-start'}`, children: _jsxs("div", { className: `max-w-[80%] rounded-2xl px-3 py-2 text-sm shadow ${m.role === 'student' ? 'bg-brand-600 text-white' : 'bg-white text-slate-800'}`, children: [_jsx("p", { children: m.content }), _jsx("span", { className: "mt-1 block text-[10px] opacity-70", children: new Date(m.createdAt).toLocaleTimeString() })] }) }, m.id))), loadingChat &&
                                            Array.from({ length: 3 }).map((_, idx) => (_jsx("div", { className: `flex ${idx % 2 === 0 ? 'justify-start' : 'justify-end'}`, children: _jsxs("div", { className: "max-w-[80%] space-y-2 rounded-2xl bg-white p-3 shadow", children: [_jsx(Skeleton, { className: "h-3 w-32" }), _jsx(Skeleton, { className: "h-2 w-12" })] }) }, `chat-skel-${idx}`))), !loadingChat && chatMessages.length === 0 && !errorChat && (_jsxs("div", { className: "flex items-center gap-2 rounded-xl bg-white p-3 text-sm text-slate-500", children: [_jsx(Inbox, { className: "h-4 w-4" }), " No messages yet. Start by asking the patient."] })), errorChat && (_jsxs("div", { className: "flex items-center gap-2 text-sm text-red-500", children: [_jsxs("span", { children: ["Failed to load chat", chatError instanceof Error ? `: ${chatError.message}` : '', "."] }), _jsx(Button, { size: "sm", variant: "outline", onClick: () => refetchChat(), children: "Retry" })] })), chatMutation.isPending && (_jsxs("div", { className: "flex justify-start text-sm text-slate-500", children: [_jsx(Loader2, { className: "mr-2 h-4 w-4 animate-spin" }), " Patient is typing\u2026"] }))] }), _jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [_jsx(Input, { value: chatInput, onChange: (e) => setChatInput(e.target.value), placeholder: "Ask the patient a question", className: "flex-1", disabled: caseData?.status === 'submitted' || chatMutation.isPending }), _jsxs(Button, { disabled: !chatInput || chatMutation.isPending || caseData?.status === 'submitted', onClick: () => chatMutation.mutate(), children: [_jsx(MessageSquare, { className: "h-4 w-4" }), " Send"] }), _jsxs(DialogRoot, { open: autofillConfirmOpen, onOpenChange: setAutofillConfirmOpen, children: [_jsx(Tooltip, { content: "Uses chat + profile to propose answers.", children: _jsx(DialogTrigger, { asChild: true, children: _jsxs(Button, { variant: "outline", disabled: autofillMutation.isPending ||
                                                                caseData?.status === 'submitted' ||
                                                                chatMessages.length === 0, children: [_jsx(Sparkles, { className: "h-4 w-4" }), " ", autofillMutation.isPending ? 'Autofilling…' : 'Autofill survey'] }) }) }), _jsx(DialogContent, { title: "Autofill from chat?", description: "This may overwrite draft answers based on chat and profile.", children: _jsxs("div", { className: "mt-2 space-y-3 text-sm text-slate-700", children: [_jsxs("div", { className: "flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-amber-800", children: [_jsx(AlertTriangle, { className: "h-4 w-4" }), _jsx("span", { children: "Autofill will overwrite existing draft answers for questions it can infer." })] }), _jsxs("div", { className: "flex justify-end gap-2", children: [_jsx(DialogClose, { asChild: true, children: _jsx(Button, { variant: "outline", children: "Cancel" }) }), _jsx(Button, { onClick: () => {
                                                                            autofillMutation.mutate();
                                                                            setAutofillConfirmOpen(false);
                                                                        }, disabled: autofillMutation.isPending, children: "Run autofill" })] })] }) })] })] }), chatMutation.isError && (_jsxs("div", { className: "flex items-center gap-2 text-sm text-red-500", children: [_jsx("span", { children: "Message failed to send." }), _jsx(Button, { size: "sm", variant: "outline", onClick: () => chatMutation.mutate(), children: "Retry" })] })), caseData?.status === 'submitted' && _jsx("p", { className: "text-xs text-slate-500", children: "Case is locked; chat and AI autofill disabled." }), coverage && (_jsxs("div", { className: "flex flex-wrap items-center gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700", children: [_jsxs("span", { children: ["Coverage: ", coverage.answeredPercent, "% (", coverage.answeredCount, " answered)"] }), _jsxs("span", { children: ["Missing required: ", coverage.requiredMissingCount, ' ', coverage.requiredMissingCount > 0 && (_jsx(Button, { size: "sm", variant: "ghost", onClick: goToFirstMissing, children: "Go to missing required" }))] })] }))] })] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: "Red flags", subtitle: "Auto-highlighted from answers" }), _jsxs("div", { className: "flex flex-wrap gap-2", children: [redFlags.length === 0 && _jsx("p", { className: "text-sm text-slate-500", children: "No red flags marked yet." }), redFlags.map((flag, idx) => (_jsx(Badge, { variant: "danger", children: flag.tag }, `${flag.tag}-${idx}`)))] }), _jsx("div", { className: "mt-4 text-xs text-slate-500", children: "Patient replies are bounded: no medical advice, only profile facts." })] })] }));
    }
    function renderProfile() {
        return (_jsxs("div", { className: "grid gap-4 lg:grid-cols-[2fr,1fr]", children: [_jsxs(Card, { children: [_jsx(CardHeader, { title: "Patient profile", subtitle: "Applied scenario or custom notes" }), caseData?.profile?.profileJson ? (_jsx("pre", { className: "rounded-xl bg-slate-50 p-4 text-xs text-slate-800", children: caseData.profile.profileJson })) : (_jsx("div", { className: "rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-600", children: "No scenario applied yet. Choose one to auto-fill a patient profile." }))] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: "Apply scenario", subtitle: "Load a scenario profile" }), _jsxs("div", { className: "space-y-3", children: [_jsx(Select, { value: selectedScenario, onChange: (e) => setSelectedScenario(e.target.value), options: [{ label: 'Choose a scenario', value: '' }, ...scenarios.map((s) => ({ label: s.title, value: s.id }))], disabled: caseData?.status === 'submitted' }), loadingScenarios && _jsx("p", { className: "text-xs text-slate-500", children: "Loading scenarios\u2026" }), errorScenarios && _jsx("p", { className: "text-xs text-red-500", children: "Failed to load scenarios." }), _jsx(Button, { disabled: !selectedScenario || applyScenarioMutation.isPending || caseData?.status === 'submitted', onClick: () => applyScenarioMutation.mutate(), children: applyScenarioMutation.isPending ? 'Applying…' : 'Apply scenario' }), caseData?.scenario && (_jsxs("div", { className: "rounded-lg bg-slate-50 p-3 text-sm text-slate-700", children: [_jsx("p", { className: "font-semibold", children: caseData.scenario.title }), _jsx("p", { className: "text-slate-500", children: caseData.scenario.summary }), _jsxs("p", { className: "mt-1 text-xs text-slate-500", children: ["Personality: ", caseData.scenario.personality] })] }))] })] })] }));
    }
    function renderReview() {
        return (_jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { className: "flex items-center gap-2 text-sm text-slate-600", children: [_jsx(CheckCircle2, { className: "h-4 w-4 text-emerald-500" }), "Answered ", answeredRequired, "/", requiredCount, " required"] }), _jsxs("div", { className: "flex gap-2 print-hide", children: [_jsxs(Button, { variant: "outline", onClick: () => window.print(), children: [_jsx(Printer, { className: "h-4 w-4" }), " Print / export"] }), _jsx(Button, { variant: "ghost", onClick: () => toast.info('Export to PDF via browser print dialog.'), children: _jsx(Download, { className: "h-4 w-4" }) })] })] }), !hasAnswers && (_jsx(Card, { className: "print:shadow-none", children: _jsxs("div", { className: "space-y-2 p-4 text-sm text-slate-600", children: [_jsx("p", { children: "No answers yet." }), _jsx("p", { children: "Fill out the survey to see review details here." })] }) })), hasAnswers &&
                    sections.map((section) => (_jsxs(Card, { className: "print:shadow-none", children: [_jsx(CardHeader, { title: section }), _jsx("div", { className: "space-y-3", children: groupedQuestions[section]?.map((q) => {
                                    const value = draftAnswers[q.id];
                                    const missing = q.required && (value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0));
                                    return (_jsxs("div", { className: `rounded-xl border p-3 ${missing ? 'border-amber-300 bg-amber-50' : 'border-slate-200'}`, children: [_jsxs("div", { className: "flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-800", children: [q.label, flaggedQuestionIds.has(q.id) && q.redFlagTag && _jsx(Badge, { variant: "danger", children: q.redFlagTag }), missing && _jsx(Badge, { variant: "warning", children: "Missing" })] }), _jsx("p", { className: "text-sm text-slate-700", children: renderAnswerValue(q, value) })] }, q.id));
                                }) })] }, section)))] }));
    }
    function renderAnswerValue(question, value) {
        if (value === null || value === undefined || value === '')
            return '—';
        if (question.type === 'boolean')
            return value ? 'Yes' : 'No';
        if (question.type === 'multi_choice')
            return Array.isArray(value) ? value.join(', ') : String(value);
        return String(value);
    }
    function renderWorkspaceSkeleton() {
        return (_jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3", children: [_jsxs("div", { className: "space-y-2", children: [_jsx(Skeleton, { className: "h-6 w-48" }), _jsx(Skeleton, { className: "h-4 w-64" })] }), _jsx(Skeleton, { className: "h-9 w-20" })] }), _jsx(Card, { children: _jsxs("div", { className: "space-y-3 p-4", children: [_jsx(Skeleton, { className: "h-10 w-full" }), _jsx("div", { className: "grid gap-3 md:grid-cols-2", children: Array.from({ length: 4 }).map((_, idx) => (_jsx(Skeleton, { className: "h-20 w-full" }, `survey-skel-${idx}`))) })] }) }), _jsx(Card, { children: _jsxs("div", { className: "space-y-2 p-4", children: [_jsx(Skeleton, { className: "h-4 w-32" }), _jsx(Skeleton, { className: "h-4 w-48" })] }) })] }));
    }
    const caseErrorMessage = caseError instanceof Error ? caseError.message : 'Failed to load case';
    const questionsErrorMessage = questionsError instanceof Error ? questionsError.message : 'Failed to load questions';
    if (loadingCase || loadingQuestions)
        return renderWorkspaceSkeleton();
    if (errorCase)
        return _jsx("p", { className: "text-sm text-red-500", children: caseErrorMessage });
    if (errorQuestions)
        return _jsx("p", { className: "text-sm text-red-500", children: questionsErrorMessage });
    if (!caseData)
        return _jsx("p", { className: "text-sm text-red-500", children: "Case not found." });
    return (_jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3", children: [_jsxs("div", { children: [_jsx("h1", { className: "text-2xl font-bold", children: caseData.title }), _jsxs("p", { className: "text-sm text-slate-500", children: [caseData.status === 'submitted' ? 'Locked - submitted' : 'Draft', " \u2022 Last updated ", new Date(caseData.updatedAt).toLocaleString()] })] }), _jsxs("div", { className: "flex items-center gap-2", children: [caseData.status === 'submitted' && _jsx(Badge, { variant: "success", children: "Submitted" }), redFlags.length > 0 &&
                                Array.from(new Set(redFlags.map((r) => r.tag))).map((tag) => (_jsx(Tooltip, { content: "Potential risk based on answers", children: _jsx(Badge, { variant: "danger", children: tag }) }, tag))), _jsx(Button, { variant: "outline", onClick: () => nav('/'), children: "Back" })] })] }), _jsx(Tabs, { tabs: [
                    { id: 'survey', label: 'Survey' },
                    { id: 'chat', label: 'Chat' },
                    { id: 'profile', label: 'Profile' },
                    { id: 'review', label: 'Review' }
                ], value: activeTab, onChange: (id) => setActiveTab(id) }), activeTab === 'survey' && renderSurvey(), activeTab === 'chat' && renderChat(), activeTab === 'profile' && renderProfile(), activeTab === 'review' && renderReview()] }));
}
