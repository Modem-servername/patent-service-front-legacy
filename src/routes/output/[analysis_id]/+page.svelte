<script lang="ts">
	import Nav from '$lib/components/Nav.svelte';
	import { goto } from '$app/navigation';
	import { onMount, onDestroy } from 'svelte';
	import type { PageData } from './$types';

	export let data: PageData;

	interface AnalysisResult {
		request_id: string;
		input_type: 'patent_number' | 'pdf_upload';
		patent_number: string | null;
		filename: string | null;
		created_at: string;
		status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
		completed_at?: string;
		processing_time_seconds?: number;
		total_cost?: number;
		total_tokens?: number;
		error_message?: string;
		result_json?: {
			analysis: any;
		};
		markdown_report?: string;
	}

	let analysisData: AnalysisResult | null = null;
	let pollingInterval: number;
	let activeTab: 'summary' | 'candidates' | 'claims' | 'qa' = 'summary';
	let isDeleting = false;

	// --- API & Data Handling ---
	const API_BASE_URL = 'https://trishest36.kro.kr:27223';

	const checkStatus = async () => {
		const token = localStorage.getItem('access_token');
		if (!token) return;

		try {
			const response = await fetch(`${API_BASE_URL}/request-status/${data.analysisId}`, {
				headers: { Authorization: `Bearer ${token}` }
			});
			if (!response.ok) {
				console.error('Polling failed:', response.status);
				if (response.status === 404) clearInterval(pollingInterval);
				return;
			}
			const latestData: AnalysisResult = await response.json();
			analysisData = latestData;

			if (['completed', 'failed', 'cancelled'].includes(latestData.status)) {
				clearInterval(pollingInterval);
			}
		} catch (error) {
			console.error('Error during polling:', error);
			clearInterval(pollingInterval); // Stop polling on network errors
		}
	};

	onMount(() => {
		const token = localStorage.getItem('access_token');
		if (!token) {
			goto('/');
			return;
		}

		// Initial fetch
		checkStatus().then(() => {
			if (analysisData && !['completed', 'failed', 'cancelled'].includes(analysisData.status)) {
				pollingInterval = window.setInterval(checkStatus, 3000); // Poll every 3 seconds
			}
		});
	});

	onDestroy(() => {
		if (pollingInterval) {
			clearInterval(pollingInterval);
		}
	});

	const formatDate = (dateString: string | undefined) => {
		if (!dateString) return 'N/A';
		return new Date(dateString).toLocaleString('ko-KR');
	};

	$: analysisDetails = analysisData?.result_json?.analysis;
	$: topCandidate = analysisDetails?.potentially_matching_companies?.[0];

	const handleDelete = async () => {
		if (isDeleting) return;

		const token = localStorage.getItem('access_token');
		if (!token) return goto('/');

		if (!confirm('정말로 이 분석 결과를 삭제하시겠습니까? 삭제 후에는 복구할 수 없습니다.')) {
			return;
		}

		isDeleting = true;

		try {
			const response = await fetch(`${API_BASE_URL}/request/${data.analysisId}`, {
				method: 'DELETE',
				headers: { Authorization: `Bearer ${token}` }
			});

			if (response.ok) {
				goto('/dashboard');
			} else {
				const result = await response.json();
				alert(`삭제 실패: ${result.detail || result.message || '알 수 없는 오류'}`);
				isDeleting = false;
			}
		} catch (e) {
			console.error(e);
			alert('삭제 요청 중 오류가 발생했습니다.');
			isDeleting = false;
		}
	};
</script>

<div class="page-wrapper">
	<Nav />
	<main class="page-container">
		<header class="page-header">
			<div class="header-title">
				<h1>분석 결과</h1>
				<p>분석 ID: {data.analysisId}</p>
			</div>
			<div class="header-actions">
				<button class="delete-analysis-button" on:click={handleDelete} disabled={isDeleting}>
					<span class="material-symbols-rounded">delete</span>
					삭제
				</button>
				<a href="/input" class="new-analysis-button">
					<span class="material-symbols-rounded">add</span>
					새 분석
				</a>
			</div>
		</header>

		{#if !analysisData}
			<div class="card status-card">
				<div class="spinner"></div>
				<h2>데이터 불러오는 중...</h2>
				<p>잠시만 기다려주세요.</p>
			</div>
		{:else if analysisData.status === 'pending' || analysisData.status === 'processing'}
			<div class="card status-card">
				<div class="spinner"></div>
				<h2>분석 진행 중...</h2>
				<p>AI가 특허를 분석하고 있습니다. 잠시만 기다려주세요.</p>
				<div class="status-details">
					<span><strong>상태:</strong> {analysisData.status}</span>
					<span><strong>생성 시각:</strong> {formatDate(analysisData.created_at)}</span>
				</div>
			</div>
		{:else if analysisData.status === 'failed'}
			<div class="card status-card error">
				<span class="material-symbols-rounded icon-large">error</span>
				<h2>분석 실패</h2>
				<p>분석을 완료하는 중 오류가 발생했습니다.</p>
				<div class="error-message-box">
					{analysisData.error_message || '알 수 없는 오류가 발생했습니다.'}
				</div>
			</div>
		{:else if analysisData.status === 'cancelled'}
			<div class="card status-card cancelled">
				<span class="material-symbols-rounded icon-large">cancel</span>
				<h2>분석 취소됨</h2>
				<p>사용자에 의해 분석 요청이 취소되었습니다.</p>
			</div>
		{:else if analysisData.status === 'completed' && analysisDetails}
			<!-- Completed Analysis Results -->
			<div class="results-container">
				<div class="tabs">
					<button
						class="tab-button"
						class:active={activeTab === 'summary'}
						on:click={() => (activeTab = 'summary')}>요약</button
					>
					<button
						class="tab-button"
						class:active={activeTab === 'candidates'}
						on:click={() => (activeTab = 'candidates')}>침해 후보</button
					>
					<button
						class="tab-button"
						class:active={activeTab === 'claims'}
						on:click={() => (activeTab = 'claims')}>청구항 분석</button
					>
					{#if analysisDetails.follow_up_responses && analysisDetails.follow_up_responses.length > 0}
						<button
							class="tab-button"
							class:active={activeTab === 'qa'}
							on:click={() => (activeTab = 'qa')}>커스텀 프롬프트</button
						>
					{/if}
				</div>

				<div class="card tab-content">
					{#if activeTab === 'summary'}
						<section>
							<div class="summary-header">
								<h2>{analysisDetails.title || '제목 없음'}</h2>
								<a
									href="{API_BASE_URL}/download-patent-pdf/{data.analysisId}"
									target="_blank"
									rel="noopener noreferrer"
									class="download-pdf-button"
								>
									<span class="material-symbols-rounded">download</span>
									원본 특허 PDF 다운로드
								</a>
							</div>
							<div class="info-grid">
								<div class="info-item">
									<strong>특허 번호</strong><span>{analysisDetails.issued_number || 'N/A'}</span>
								</div>
								<div class="info-item">
									<strong>출원인</strong><span>{analysisDetails.applicant || 'N/A'}</span>
								</div>
								<div class="info-item">
									<strong>출원일</strong><span>{analysisDetails.application_date || 'N/A'}</span>
								</div>
								<div class="info-item">
									<strong>독립항</strong><span
										>{analysisDetails.independent_claims?.join(', ') || 'N/A'}</span
									>
								</div>
							</div>
							<h3 class="section-title">기술 요약</h3>
							<p class="summary-text">{analysisDetails.technology_summary || '요약 정보 없음'}</p>
							
							<h3 class="section-title">분석 메타데이터</h3>
							<div class="info-grid">
								<div class="info-item">
									<strong>처리 시간</strong>
									<span>{analysisData.processing_time_seconds ? analysisData.processing_time_seconds.toFixed(2) + '초' : 'N/A'}</span>
								</div>
								<div class="info-item">
									<strong>총 비용</strong>
									<span>${analysisData.total_cost ? analysisData.total_cost.toFixed(4) : '0.0000'}</span>
								</div>
								<div class="info-item">
									<strong>총 토큰</strong>
									<span>{analysisData.total_tokens ? analysisData.total_tokens.toLocaleString() : '0'}</span>
								</div>
								<div class="info-item">
									<strong>독립항</strong>
									<span>{analysisDetails?.independent_claims?.join(', ') || 'N/A'}</span>
								</div>
							</div>
						</section>
					{:else if activeTab === 'candidates'}
						<section>
							<h2>🎯 잠재적 침해 후보 기업</h2>
							<div class="candidate-list">
								{#each analysisDetails.potentially_matching_companies as candidate, i}
									<div class="candidate-card">
										<div class="candidate-header">
											<span class="candidate-title">{i + 1}. {candidate.company}</span>
											<span class="relevance-score"
												>유사도: {(candidate.relevance_score * 100).toFixed(0)}%</span
											>
										</div>
										<p class="candidate-detail">
											<strong>제품/서비스:</strong>
											{candidate.product_service}
										</p>
										<p class="candidate-detail">
											<strong>매칭 특징:</strong>
											{candidate.matching_feature}
										</p>
									</div>
								{:else}
									<p>침해 후보 기업을 찾을 수 없습니다.</p>
								{/each}
							</div>
						</section>
					{:else if activeTab === 'claims'}
						<section>
							{#if topCandidate}
								<h2>📊 독립항 분석 (vs. {topCandidate.company})</h2>
							{:else}
								<h2>📊 독립항 분석</h2>
							{/if}

							{#if topCandidate}
								<p class="target-info">
									비교 대상: <strong>{topCandidate.company}</strong>의
									<strong>{topCandidate.product_service}</strong>
								</p>
							{/if}

							{#each analysisDetails.independent_claim_analyses as claimAnalysis}
								<div class="claim-analysis-section">
									<h3 class="claim-title">청구항 {claimAnalysis.claim_number}</h3>
									{#if claimAnalysis.claim_chart && claimAnalysis.claim_chart.length > 0}
										<div class="table-wrapper">
											<table class="claim-chart-table">
												<thead>
													<tr>
														<th>청구항 구성요소</th>
														<th>제품 기능</th>
														<th>분석 코멘트</th>
														<th>침해 가능성</th>
													</tr>
												</thead>
												<tbody>
													{#each claimAnalysis.claim_chart as element}
														<tr>
															<td>{element.claim_element}</td>
															<td>{element.product_feature}</td>
															<td>{element.comment}</td>
															<td>
																<span
																	class="likelihood-chip {element.infringement_likelihood?.toLowerCase()}"
																>
																	{element.infringement_likelihood}
																</span>
															</td>
														</tr>
													{/each}
												</tbody>
											</table>
										</div>
									{:else}
										<p>이 청구항에 대한 Claim Chart가 생성되지 않았습니다.</p>
									{/if}
								</div>
							{:else}
								<p>청구항 분석 정보가 없습니다.</p>
							{/each}
						</section>
					{:else if activeTab === 'qa'}
						<section>
							<h2>💬 커스텀 프롬프트 결과</h2>
							<p class="section-description">
								분석 요청 시 함께 전달된 커스텀 프롬프트에 대한 AI의 답변입니다.
							</p>
							<div class="qa-history">
								{#each analysisDetails.follow_up_responses as qaPair}
									<div class="qa-pair">
										<div class="qa-question">
											<strong>Q:</strong>
											<p>{qaPair.question}</p>
										</div>
										<div class="qa-answer">
											<strong>A:</strong>
											<p>{@html qaPair.answer.replace(/\n/g, '<br>')}</p>
										</div>
									</div>
								{/each}
							</div>
						</section>
					{/if}
				</div>
			</div>
		{:else}
			<div class="card status-card error">
				<span class="material-symbols-rounded icon-large">help</span>
				<h2>데이터를 표시할 수 없음</h2>
				<p>분석이 완료되었지만 결과 데이터를 불러올 수 없습니다. 관리자에게 문의하세요.</p>
			</div>
		{/if}
	</main>
</div>

<style>
	/* Basic page layout from other pages */
	.page-wrapper {
		display: flex;
		height: 100vh;
		background-color: var(--color-mono-100);
	}
	.page-container {
		flex: 1;
		padding: 2.5rem;
		overflow-y: auto;
		display: flex;
		flex-direction: column;
		gap: 2.5rem;
	}
	.page-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	.header-title h1 {
		font-size: var(--font-size-200);
		font-weight: var(--font-weight-bold);
	}
	.header-title p {
		margin-top: 0.5rem;
		color: var(--color-mono-600);
		font-family: monospace;
	}
	.header-actions {
		display: flex;
		gap: 0.75rem;
	}
	.new-analysis-button {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		background-color: var(--color-mono-800);
		color: var(--color-mono-50);
		padding: 0.75rem 1.25rem;
		border-radius: 8px;
		font-weight: var(--font-weight-medium);
		transition: background-color 150ms ease;
	}
	.new-analysis-button:hover {
		background-color: var(--color-mono-900);
	}
	.delete-analysis-button {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		background-color: var(--color-mono-50);
		color: var(--color-error-700);
		border: 1px solid var(--color-mono-300);
		padding: 0.75rem 1.25rem;
		border-radius: 8px;
		font-weight: var(--font-weight-medium);
		transition: all 150ms ease;
	}
	.delete-analysis-button:hover:not(:disabled) {
		background-color: var(--color-error-50);
		border-color: var(--color-error-200);
	}
	.card {
		background-color: var(--color-mono-50);
		border-radius: 16px;
		padding: 2.5rem;
		box-shadow: 0 4px 12px rgb(0 0 0 / 0.05);
	}

	/* Status Card (Loading, Error, etc.) */
	.status-card {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		text-align: center;
		padding: 4rem 2rem;
		gap: 1rem;
	}
	.status-card h2 {
		font-size: var(--font-size-150);
		font-weight: var(--font-weight-bold);
	}
	.status-card p {
		color: var(--color-mono-600);
		max-width: 400px;
	}
	.status-card.error h2 {
		color: var(--color-error-600);
	}
	.status-card.error .icon-large {
		color: var(--color-error-500);
	}
	.status-card.cancelled h2 {
		color: var(--color-mono-700);
	}
	.status-card.cancelled .icon-large {
		color: var(--color-mono-500);
	}
	.icon-large {
		font-size: 48px;
	}
	.error-message-box {
		background-color: var(--color-error-100);
		color: var(--color-error-800);
		padding: 1rem;
		border-radius: 8px;
		margin-top: 1rem;
		font-family: monospace;
		text-align: left;
		max-width: 100%;
		word-break: break-all;
	}
	.status-details {
		margin-top: 1.5rem;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		font-size: var(--font-size-90);
		color: var(--color-mono-500);
	}

	/* Spinner Animation */
	.spinner {
		border: 4px solid var(--color-mono-200);
		border-top: 4px solid var(--color-mono-800);
		border-radius: 50%;
		width: 50px;
		height: 50px;
		animation: spin 1s linear infinite;
	}
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	/* Results View */
	.tabs {
		display: flex;
		gap: 0.25rem;
		border-bottom: 1px solid var(--color-mono-200);
		margin-bottom: -1px; /* Overlap with card border */
		padding: 0 1.5rem;
	}
	.tab-button {
		padding: 0.75rem 1.25rem;
		font-weight: var(--font-weight-medium);
		color: var(--color-mono-600);
		border-bottom: 3px solid transparent;
		transition: all 150ms ease;
	}
	.tab-button:hover {
		color: var(--color-mono-900);
		background-color: var(--color-mono-100);
	}
	.tab-button.active {
		color: var(--color-mono-900);
		border-bottom-color: var(--color-mono-800);
	}
	.tab-content {
		border-top-left-radius: 0;
		border-top-right-radius: 0;
	}
	section > h2 {
		font-size: var(--font-size-150);
		font-weight: var(--font-weight-bold);
		margin-bottom: 2rem;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		color: var(--color-mono-800);
	}
	.section-description {
		color: var(--color-mono-600);
		margin-top: -1.5rem;
		margin-bottom: 2rem;
	}
	.section-title {
		font-size: var(--font-size-130);
		font-weight: var(--font-weight-semibold);
		margin-top: 2rem;
		margin-bottom: 1rem;
		padding-bottom: 0.5rem;
		border-bottom: 1px solid var(--color-mono-200);
		color: var(--color-mono-800);
	}
	.info-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
		gap: 1rem;
		margin-bottom: 1.5rem;
	}
	.info-item {
		background-color: var(--color-mono-100);
		padding: 1rem;
		border-radius: 8px;
	}
	.info-item strong {
		display: block;
		font-size: var(--font-size-90);
		color: var(--color-mono-600);
		margin-bottom: 0.25rem;
	}
	.summary-text {
		line-height: 1.7;
		color: var(--color-mono-700);
	}
	.target-info {
		background-color: var(--color-mono-100);
		padding: 1rem;
		border-radius: 8px;
		margin-bottom: 2rem;
		border-left: 4px solid var(--color-primary-400);
		color: var(--color-mono-700);
	}
	.target-info strong {
		font-weight: var(--font-weight-semibold);
		color: var(--color-mono-900);
	}

	.summary-header {
		display: flex;
		flex-direction: row;
		align-items: flex-start;
		justify-content: space-between;
	}
	.summary-header h2 {
		font-size: var(--font-size-150);
		font-weight: var(--font-weight-bold);
		margin-bottom: 0;
	}
	.download-pdf-button {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		background-color: var(--color-success-100);
		color: var(--color-success-800);
		padding: 0.6rem 1.2rem;
		border-radius: 8px;
		font-weight: var(--font-weight-medium);
		transition: background-color 150ms ease;
	}
	.download-pdf-button:hover {
		background-color: var(--color-success-200);
	}

	/* Candidate List */
	.candidate-list {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}
	.candidate-card {
		border: 1px solid var(--color-mono-200);
		border-left: 5px solid var(--color-primary-400);
		padding: 1.5rem;
		border-radius: 12px;
		transition: box-shadow 150ms ease;
	}
	.candidate-card:hover {
		box-shadow: 0 4px 12px rgb(0 0 0 / 0.08);
	}
	.candidate-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 1rem;
	}
	.candidate-title {
		font-size: var(--font-size-110);
		font-weight: var(--font-weight-semibold);
	}
	.relevance-score {
		background-color: var(--color-primary-100);
		color: var(--color-primary-700);
		padding: 0.25rem 0.75rem;
		border-radius: 99px;
		font-size: var(--font-size-80);
		font-weight: var(--font-weight-medium);
	}
	.candidate-detail {
		margin-bottom: 0.5rem;
		color: var(--color-mono-700);
		line-height: 1.6;
	}
	.candidate-detail strong {
		color: var(--color-mono-800);
		font-weight: var(--font-weight-semibold);
	}

	/* Claim Chart Table */
	.claim-analysis-section {
		margin-bottom: 3rem;
	}
	.claim-title {
		font-size: var(--font-size-130);
		font-weight: var(--font-weight-semibold);
		margin-bottom: 1rem;
		color: var(--color-mono-800);
	}
	.table-wrapper {
		overflow-x: auto;
		border: 1px solid var(--color-mono-200);
		border-radius: 8px;
	}
	.claim-chart-table {
		width: 100%;
		border-collapse: collapse;
		font-size: var(--font-size-90);
	}
	.claim-chart-table th,
	.claim-chart-table td {
		padding: 0.75rem 1rem;
		text-align: left;
		border-bottom: 1px solid var(--color-mono-200);
	}
	.claim-chart-table th {
		background-color: var(--color-mono-100);
		font-weight: var(--font-weight-semibold);
	}
	.claim-chart-table tbody td:first-child {
		font-weight: var(--font-weight-semibold);
		color: var(--color-mono-800);
	}
	.claim-chart-table tr:last-child td {
		border-bottom: none;
	}
	.likelihood-chip {
		font-weight: var(--font-weight-medium);
		padding: 0.2rem 0.6rem;
		border-radius: 99px;
		text-transform: capitalize;
	}
	.likelihood-chip.high {
		background-color: var(--color-error-100);
		color: var(--color-error-700);
	}
	.likelihood-chip.medium {
		background-color: var(--color-warning-100);
		color: var(--color-warning-700);
	}
	.likelihood-chip.low {
		background-color: var(--color-success-100);
		color: var(--color-success-700);
	}

	/* Markdown & JSON */
	.download-pdf-button {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		background-color: var(--color-success-100);
		color: var(--color-success-800);
		padding: 0.6rem 1.2rem;
		border-radius: 8px;
		font-weight: var(--font-weight-medium);
		margin-bottom: 1.5rem;
		transition: background-color 150ms ease;
	}
	.download-pdf-button:hover {
		background-color: var(--color-success-200);
	}
	.markdown-content {
		background-color: var(--color-mono-100);
		padding: 1.5rem;
		border-radius: 8px;
		line-height: 1.7;
	}
	/* Q&A Section Styles */
	.qa-history {
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
		margin-bottom: 2rem;
	}
	.qa-pair {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}
	.qa-question,
	.qa-answer {
		padding: 1.5rem;
		border-radius: 12px;
		line-height: 1.7;
	}
	.qa-question {
		background-color: var(--color-mono-100);
		border: 1px solid var(--color-mono-200);
		align-self: flex-end;
		width: 95%;
	}
	.qa-answer {
		background-color: var(--color-primary-50);
		border: 1px solid var(--color-primary-200);
		align-self: flex-start;
		width: 95%;
	}
	.qa-question strong,
	.qa-answer strong {
		display: block;
		margin-bottom: 0.5rem;
		font-weight: var(--font-weight-bold);
	}
	.qa-question strong {
		color: var(--color-mono-700);
	}
	.qa-answer strong {
		color: var(--color-primary-700);
	}
	.qa-question p,
	.qa-answer p {
		margin: 0;
		color: var(--color-mono-800);
	}
</style>
