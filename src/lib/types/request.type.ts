export type infringementRequest = {
    model: string;
    patent_number: string;
    max_candidates?: number;
    create_detailed_chart?: boolean;
    follow_up_questions?: string[] | null;
}

export let defaultInfringementRequest: infringementRequest = {
    model: 'gpt-5',
    patent_number: '',
    max_candidates: 10,
    create_detailed_chart: true,
    follow_up_questions: null
}