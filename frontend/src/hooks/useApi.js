import { useQuery } from '@tanstack/react-query';
import { fetchCase, fetchCases, fetchQuestions, fetchScenarios } from '../lib/api';
export function useCases(status) {
    return useQuery({ queryKey: ['cases', status], queryFn: () => fetchCases(status) });
}
export function useCase(id) {
    return useQuery({ queryKey: ['case', id], queryFn: () => fetchCase(id), enabled: Boolean(id) });
}
export function useQuestions() {
    return useQuery({ queryKey: ['questions'], queryFn: fetchQuestions });
}
export function useScenarios() {
    return useQuery({ queryKey: ['scenarios'], queryFn: fetchScenarios });
}
export function useChatMessages(caseId) {
    return useQuery({
        queryKey: ['case', caseId],
        queryFn: () => fetchCase(caseId),
        enabled: Boolean(caseId),
        select: (data) => data.chat ?? []
    });
}
