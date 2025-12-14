import { useQuery } from '@tanstack/react-query';

import { fetchCase, fetchCases, fetchQuestions, fetchScenarios } from '../lib/api';
import { CaseStatus } from '../types/api';

export function useCases(status: CaseStatus) {
  return useQuery({ queryKey: ['cases', status], queryFn: () => fetchCases(status) });
}

export function useCase(id?: string) {
  return useQuery({ queryKey: ['case', id], queryFn: () => fetchCase(id as string), enabled: Boolean(id) });
}

export function useQuestions() {
  return useQuery({ queryKey: ['questions'], queryFn: fetchQuestions });
}

export function useScenarios() {
  return useQuery({ queryKey: ['scenarios'], queryFn: fetchScenarios });
}

export function useChatMessages(caseId?: string) {
  return useQuery({
    queryKey: ['case', caseId],
    queryFn: () => fetchCase(caseId as string),
    enabled: Boolean(caseId),
    select: (data) => data.chat ?? []
  });
}
