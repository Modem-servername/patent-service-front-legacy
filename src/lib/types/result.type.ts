export type infringementResult = {
    success: true;
    patent_number: string;
    analysis: patentInfringementAnalysis;
    markdown_report: string;
}

export type patentInfringementAnalysis = {
    title: string;
    applicant: string;
    issued_number: string;
    application_number: string;
    priority_date: string;
    application_date: `${string}-${string}-${string}`;
    independent_claims: string[];
    technology_summary: string;
    potentially_matching_companies: infringementCandidates[];
    independent_claim_analysis: independentClaimAnalysis[];
    follow_up_response?: followUpResponse[];
    analysis_notes: string;
}

type infringementCandidates = {
    company: string;
    product_service: string;
    matching_feature: string;
    relevance_score: number;
    market_size: null;
    source_url: string;
}
type independentClaimAnalysis = {
    claim_number: string;
    claim_original: string;
    claim_korean: string;
    claim_chart: claimChartElement[];
}
type claimChartElement = {
    claim_element: string;
    product_feature: string;
    comment: string;
    infringement_likelihood: string;
}
type followUpResponse = {
    question: string;
    answer: string;
}

export type errorResult = {
    detail: string;
}