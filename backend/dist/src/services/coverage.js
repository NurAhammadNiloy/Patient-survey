export function computeCoverage(questions, answers) {
    const requiredCount = questions.filter((q) => q.required).length;
    const answeredRequired = answers.filter((a) => {
        const q = questions.find((q) => q.id === a.questionId);
        if (!q)
            return false;
        if (!q.required)
            return false;
        const value = JSON.parse(a.valueJson ?? 'null');
        return value !== null && value !== '' && !(Array.isArray(value) && value.length === 0);
    }).length;
    const answeredPercent = requiredCount === 0 ? 100 : Math.round((answeredRequired / requiredCount) * 100);
    const missingRequired = questions
        .filter((q) => q.required)
        .filter((q) => !answers.some((a) => a.questionId === q.id && JSON.parse(a.valueJson ?? 'null') !== null))
        .map((q) => q.id);
    return {
        answeredRequired,
        requiredCount,
        answeredPercent,
        missingRequired
    };
}
