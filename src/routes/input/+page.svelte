<script lang="ts">
	import Nav from '$lib/components/Nav.svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import type { ActionData } from './$types';

	// State to manage the main analysis mode: single source or comparison
	let analysisMode: 'single' | 'comparison' = 'single';

	// State for sub-types
	let comparisonType: 'pdf-vs-id' | 'pdf-vs-pdf' | 'id-vs-id' = 'pdf-vs-id';
	let singleType: 'id' | 'pdf' = 'id';

	// State for form inputs
	let patentId: string = ''; // Used for 'pdf-vs-id' target and 'single' id
	let patentIdA: string = ''; // Used for 'id-vs-id' A
	let patentIdB: string = ''; // Used for 'id-vs-id' B
	let pdfFile1: FileList | null = null; // Used for 'pdf-vs-id' source and 'single' pdf
	let pdfFileA: FileList | null = null; // Used for 'pdf-vs-pdf' A
	let pdfFileB: FileList | null = null; // Used for 'pdf-vs-pdf' B

	// State for model selection
	let selectedModel: 'gpt-5' | 'gpt-5-mini' | 'gpt-5.1' = 'gpt-5';

	// State for submission
	let isLoading = false;
	let errorMessage = '';
	const API_BASE_URL = 'https://trishest36.kro.kr:27223';

	// --- Prompt State ---
	let followupQuestionPrompt = '';

	onMount(() => {
		const token = localStorage.getItem('access_token');
		if (!token) {
			goto('/');
		}
	});

	const handleSubmit = async () => {
		const token = localStorage.getItem('access_token');
		if (!token) return goto('/');

		isLoading = true;
		errorMessage = '';

		try {
			if (analysisMode === 'single') {
				if (singleType === 'id') {
					if (!patentId || patentId.trim() === '') {
						throw new Error('Patent ID is required.');
					}

					// Start the analysis request
					// Note: The backend might be synchronous (blocking), so we don't await the result immediately.
					// Instead, we poll for the created request to navigate quickly.
					const analysisPromise = fetch(`${API_BASE_URL}/analyze-infringement`, {
						method: 'POST',
						headers: {
							'Content-Type': 'application/json',
							Authorization: `Bearer ${token}`
						},
						body: JSON.stringify({
							patent_number: patentId,
							model: selectedModel,
							follow_up_questions: followupQuestionPrompt || null,
							max_candidates: 5,
							create_detailed_chart: true
						})
					});

					// Poll for the request ID to navigate immediately
					let foundId: string | null = null;
					const pollStart = Date.now();

					// Poll for 10 seconds (usually DB insert is instant)
					while (Date.now() - pollStart < 10000) {
						await new Promise((r) => setTimeout(r, 1000));
						try {
							const reqsResponse = await fetch(`${API_BASE_URL}/requests?limit=5`, {
								headers: { Authorization: `Bearer ${token}` }
							});
							if (reqsResponse.ok) {
								const data = await reqsResponse.json();
								const match = data.requests.find(
									(r: any) => r.patent_number === patentId.trim().toUpperCase()
								);
								if (match) {
									foundId = match.request_id;
									break;
								}
							}
						} catch (ignore) {}
					}

					if (foundId) {
						goto(`/output/${foundId}`);
					} else {
						// Fallback: wait for the actual response if polling failed
						const response = await analysisPromise;
						if (!response.ok) {
							const err = await response.json();
							throw new Error(err.detail || 'Analysis request failed.');
						}
						const result = await response.json();
						goto(`/output/${result.request_id}`);
					}
				} else if (singleType === 'pdf') {
					if (!pdfFile1 || !pdfFile1[0]) {
						throw new Error('A PDF file is required.');
					}

					const body = new FormData();
					body.append('file', pdfFile1[0]);
					body.append('model', selectedModel);
					if (followupQuestionPrompt) {
						body.append('follow_up_questions', followupQuestionPrompt);
					}
					body.append('max_candidates', '10');
					body.append('create_detailed_chart', 'true');

					const response = await fetch(`${API_BASE_URL}/api/upload-pdf-analysis`, {
						method: 'POST',
						headers: {
							Authorization: `Bearer ${token}`
						},
						body: body
					});

					if (!response.ok) {
						const err = await response.json();
						throw new Error(err.detail || 'PDF analysis request failed.');
					}

					const result = await response.json();
					goto(`/output/${result.request_id}`);
				}
			} else {
				throw new Error('Comparison analysis is not implemented yet.');
			}
		} catch (e: any) {
			console.error(e);
			errorMessage = e.message || 'An unknown error occurred.';
		} finally {
			isLoading = false;
		}
	};
</script>

<div class="page-wrapper">
	<Nav />
	<main class="page-container">
		<header class="page-header">
			<h1>특허 분석 입력</h1>
			<p>분석할 대상의 종류를 선택하고 파일을 업로드하세요.</p>
		</header>

		<div class="card">
			{#if errorMessage}
				<div class="error-message">{errorMessage}</div>
			{/if}

			<!-- Analysis Mode Toggle -->
			<div class="mode-toggle-container">
				<button
					class="mode-toggle-button"
					class:active={analysisMode === 'single'}
					on:click={() => (analysisMode = 'single')}
				>
					<span class="material-symbols-rounded">description</span>
					침해 사례 탐색
				</button>
				<button
					class="mode-toggle-button"
					class:active={analysisMode === 'comparison'}
					on:click={() => (analysisMode = 'comparison')}
				>
					<span class="material-symbols-rounded">compare_arrows</span>
					비교 분석
				</button>
			</div>

			<!-- Model Selection -->
			<div class="input-group" style="margin-bottom: 2rem;">
				<label for="model-select" class="input-label">분석 모델</label>
				<div class="select-wrapper">
					<select id="model-select" name="model" bind:value={selectedModel}>
						<option value="gpt-5">GPT-5</option>
						<option value="gpt-5-mini">GPT-5 mini</option>
						<option value="gpt-5.1">GPT-5.1</option>
					</select>
				</div>
			</div>

			<!-- Prompt Section -->
			<div class="input-group" style="margin-bottom: 2.5rem;">
				<label for="followup-prompt-textarea" class="input-label">추가 프롬프트</label>
				<textarea
					id="followup-prompt-textarea"
					bind:value={followupQuestionPrompt}
					rows="6"
					placeholder="예: 선행 기술과 비교하여 다음 특허의 신규성, 진보성을 평가해주세요."
				></textarea>
			</div>

			{#if analysisMode === 'comparison'}
				<!-- Comparison Analysis Section -->
				<div class="toggle-container">
					<button
						class="toggle-button"
						class:active={comparisonType === 'pdf-vs-id'}
						on:click={() => (comparisonType = 'pdf-vs-id')}
					>
						PDF와 특허 ID
					</button>
					<button
						class="toggle-button"
						class:active={comparisonType === 'pdf-vs-pdf'}
						on:click={() => (comparisonType = 'pdf-vs-pdf')}
					>
						PDF와 PDF
					</button>
					<button
						class="toggle-button"
						class:active={comparisonType === 'id-vs-id'}
						on:click={() => (comparisonType = 'id-vs-id')}
					>
						특허 ID와 특허 ID
					</button>
				</div>

				<!-- Conditional Input Forms -->
				<form class="input-form" on:submit|preventDefault={handleSubmit}>
					<input type="hidden" name="analysisMode" value="comparison" />
					<input type="hidden" name="comparisonType" value={comparisonType} />
					<input type="hidden" name="model" value={selectedModel} />
					<input type="hidden" name="followupQuestionPrompt" value={followupQuestionPrompt} />
					{#if comparisonType === 'pdf-vs-id'}
						<div class="input-group">
							<label for="pdf-input-1" class="input-label">분석할 PDF 파일</label>
							<label class="file-dropzone">
								{#if pdfFile1 && pdfFile1[0]}
									<div class="file-display">
										<span class="material-symbols-rounded icon-pdf">picture_as_pdf</span>
										<span class="file-name">{pdfFile1[0].name}</span>
										<button
											class="file-clear"
											type="button"
											on:click|preventDefault={() => (pdfFile1 = null)}>clear</button
										>
									</div>
								{:else}
									<span class="material-symbols-rounded">upload_file</span>
									<span>파일을 드래그하거나 클릭하여 업로드하세요</span>
								{/if}
								<input
									type="file"
									id="pdf-input-1"
									name="file"
									accept=".pdf"
									bind:files={pdfFile1}
								/>
							</label>
						</div>
						<div class="input-group">
							<label for="patent-id" class="input-label">비교할 특허 ID</label>
							<input
								type="text"
								id="patent-id"
								name="patentId"
								placeholder="예: KR1020220012345"
								bind:value={patentId}
							/>
						</div>
					{:else if comparisonType === 'pdf-vs-pdf'}
						<div class="input-group">
							<label for="pdf-input-a" class="input-label">첫 번째 PDF 파일</label>
							<label class="file-dropzone">
								{#if pdfFileA && pdfFileA[0]}
									<div class="file-display">
										<span class="material-symbols-rounded icon-pdf">picture_as_pdf</span>
										<span class="file-name">{pdfFileA[0].name}</span>
										<button
											class="file-clear"
											type="button"
											on:click|preventDefault={() => (pdfFileA = null)}>clear</button
										>
									</div>
								{:else}
									<span class="material-symbols-rounded">upload_file</span>
									<span>파일을 드래그하거나 클릭하여 업로드하세요</span>
								{/if}
								<input
									type="file"
									id="pdf-input-a"
									name="fileA"
									accept=".pdf"
									bind:files={pdfFileA}
								/>
							</label>
						</div>
						<div class="input-group">
							<label for="pdf-input-b" class="input-label">두 번째 PDF 파일</label>
							<label class="file-dropzone">
								{#if pdfFileB && pdfFileB[0]}
									<div class="file-display">
										<span class="material-symbols-rounded icon-pdf">picture_as_pdf</span>
										<span class="file-name">{pdfFileB[0].name}</span>
										<button
											class="file-clear"
											type="button"
											on:click|preventDefault={() => (pdfFileB = null)}>clear</button
										>
									</div>
								{:else}
									<span class="material-symbols-rounded">upload_file</span>
									<span>파일을 드래그하거나 클릭하여 업로드하세요</span>
								{/if}
								<input
									type="file"
									id="pdf-input-b"
									name="fileB"
									accept=".pdf"
									bind:files={pdfFileB}
								/>
							</label>
						</div>
					{:else if comparisonType === 'id-vs-id'}
						<div class="input-group">
							<label for="patent-id-a" class="input-label">첫 번째 특허 ID</label>
							<input
								type="text"
								id="patent-id-a"
								name="patentIdA"
								placeholder="예: KR1020220012345"
								bind:value={patentIdA}
							/>
						</div>
						<div class="input-group">
							<label for="patent-id-b" class="input-label">두 번째 특허 ID</label>
							<input
								type="text"
								id="patent-id-b"
								name="patentIdB"
								placeholder="예: US20220123456A1"
								bind:value={patentIdB}
							/>
						</div>
					{/if}
					<button type="submit" class="submit-button" disabled={isLoading}>
						{#if isLoading}
							분석 중...
						{:else}
							분석 시작
						{/if}
					</button>
				</form>
			{:else}
				<!-- Single Analysis Section -->
				<div class="toggle-container">
					<button
						class="toggle-button"
						class:active={singleType === 'id'}
						on:click={() => (singleType = 'id')}
					>
						특허 ID
					</button>
					<button
						class="toggle-button"
						class:active={singleType === 'pdf'}
						on:click={() => (singleType = 'pdf')}
					>
						PDF 파일
					</button>
				</div>

				<form class="input-form" on:submit|preventDefault={handleSubmit}>
					<input type="hidden" name="analysisMode" value="single" />
					<input type="hidden" name="singleType" value={singleType} />
					<input type="hidden" name="model" value={selectedModel} />
					<input type="hidden" name="followupQuestionPrompt" value={followupQuestionPrompt} />
					{#if singleType === 'id'}
						<div class="input-group">
							<label for="patent-id" class="input-label">분석할 특허 ID</label>
							<input
								type="text"
								id="patent-id"
								name="patentId"
								placeholder="예: KR1020220012345"
								bind:value={patentId}
							/>
						</div>
					{:else}
						<!-- singleType === 'pdf' -->
						<div class="input-group">
							<label for="pdf-input-1" class="input-label">분석할 PDF 파일</label>
							<label class="file-dropzone">
								{#if pdfFile1 && pdfFile1[0]}
									<div class="file-display">
										<span class="material-symbols-rounded icon-pdf">picture_as_pdf</span>
										<span class="file-name">{pdfFile1[0].name}</span>
										<button
											class="file-clear"
											type="button"
											on:click|preventDefault={() => (pdfFile1 = null)}>clear</button
										>
									</div>
								{:else}
									<span class="material-symbols-rounded">upload_file</span>
									<span>파일을 드래그하거나 클릭하여 업로드하세요</span>
								{/if}
								<input
									type="file"
									id="pdf-input-1"
									name="file"
									accept=".pdf"
									bind:files={pdfFile1}
								/>
							</label>
						</div>
					{/if}
					<button type="submit" class="submit-button" disabled={isLoading}>
						{#if isLoading}
							분석 중...
						{:else}
							분석 시작
						{/if}
					</button>
				</form>
			{/if}
		</div>
	</main>
</div>

<style>
	.page-wrapper {
		display: flex;
		height: 100vh;
		background-color: var(--color-mono-100);
	}

	.page-container {
		display: flex;
		flex-direction: column;
		gap: 2rem;
		flex: 1;
		padding: 2.5rem;
		overflow-y: auto;
	}

	.page-header h1 {
		font-size: var(--font-size-200);
		font-weight: var(--font-weight-bold);
		color: var(--color-mono-900);
	}

	.page-header p {
		margin-top: 0.5rem;
		font-size: var(--font-size-100);
		color: var(--color-mono-600);
	}

	.card {
		background-color: var(--color-mono-50);
		border-radius: 16px;
		padding: 2.5rem;
		box-shadow: 0 4px 12px rgb(0 0 0 / 0.05);
	}

	.mode-toggle-container {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
		margin-bottom: 2.5rem;
	}

	.mode-toggle-button {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.75rem;
		padding: 1.5rem;
		border-radius: 12px;
		font-size: var(--font-size-100);
		font-weight: var(--font-weight-semibold);
		color: var(--color-mono-700);
		background-color: var(--color-mono-100);
		border: 2px solid transparent;
		transition: all 150ms ease-in-out;
	}

	.mode-toggle-button .material-symbols-rounded {
		font-size: 2rem;
	}

	.mode-toggle-button.active {
		color: var(--color-mono-900);
		background-color: var(--color-mono-50);
		border-color: var(--color-mono-800);
		box-shadow: 0 4px 12px rgb(0 0 0 / 0.1);
	}

	.toggle-container {
		display: inline-flex;
		background-color: var(--color-mono-100);
		border-radius: 8px;
		padding: 0.25rem;
		margin-bottom: 2rem;
	}

	.toggle-button {
		padding: 0.6rem 1.25rem;
		border-radius: 6px;
		font-size: var(--font-size-90);
		font-weight: var(--font-weight-medium);
		color: var(--color-mono-600);
		transition: all 150ms ease-in-out;
	}

	.toggle-button.active {
		background-color: var(--color-mono-50);
		color: var(--color-mono-900);
		box-shadow: 0 2px 4px rgb(0 0 0 / 0.05);
	}

	.input-form {
		display: flex;
		flex-direction: column;
		gap: 2rem;
	}

	.input-group {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.input-label {
		font-weight: var(--font-weight-semibold);
		color: var(--color-mono-800);
	}

	.file-dropzone {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.75rem;
		padding: 2.5rem;
		border: 2px dashed var(--color-mono-300);
		border-radius: 12px;
		background-color: var(--color-mono-100);
		color: var(--color-mono-500);
		cursor: pointer;
		transition: background-color 150ms ease-in-out;
	}

	.file-dropzone:hover {
		background-color: var(--color-mono-200);
	}

	.file-dropzone input[type='file'] {
		position: absolute;
		inset: 0;
		opacity: 0;
		cursor: pointer;
	}

	.file-display {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		color: var(--color-mono-800);
		font-weight: var(--font-weight-medium);
	}

	.file-display .icon-pdf {
		color: var(--color-danger-500);
	}

	.file-name {
		max-width: 250px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.file-clear {
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: var(--font-size-80);
		color: var(--color-mono-500);
		background-color: var(--color-mono-200);
		border-radius: 99px;
		padding: 0.1rem 0.5rem;
		transition: background-color 150ms ease;
	}

	.file-clear:hover {
		background-color: var(--color-mono-300);
	}

	.submit-button {
		margin-top: 1rem;
		background-color: var(--color-mono-800);
		color: var(--color-mono-50);
		padding: 0.8rem;
		width: 100%;
		border-radius: 8px;
		transition: background-color ease-in-out 150ms;
		font-weight: var(--font-weight-medium);
	}

	.submit-button:disabled {
		background-color: var(--color-mono-400);
		cursor: not-allowed;
	}

	.submit-button:hover:not(:disabled) {
		background-color: var(--color-mono-900);
	}

	.select-wrapper {
		position: relative;
	}

	.select-wrapper::after {
		content: 'expand_more';
		font-family: 'Material Symbols Rounded';
		position: absolute;
		top: 50%;
		right: 0.75rem;
		transform: translateY(-50%);
		pointer-events: none;
		color: var(--color-mono-600);
		font-size: 24px;
	}

	/* Re-using styles from root page for text input */
	input[type='text'],
	select,
	textarea {
		width: 100%;
		padding: 0.75rem 1rem;
		border: 1px solid var(--color-mono-300);
		border-radius: 8px;
		font-size: var(--font-size-100);
		background-color: var(--color-mono-100);
		transition: box-shadow 150ms ease-in-out;
	}

	select {
		-webkit-appearance: none;
		-moz-appearance: none;
		appearance: none;
		padding-right: 2.5rem; /* Make space for arrow */
		cursor: pointer;
	}

	textarea {
		resize: vertical;
		font-family: inherit;
	}

	input[type='text']:focus,
	select:focus,
	textarea:focus {
		outline: 2px solid transparent;
		outline-offset: 2px;
		border-color: var(--color-mono-800);
		box-shadow: 0 0 0 2px var(--color-mono-200);
	}

	.error-message {
		background: #f8d7da;
		color: #721c24;
		padding: 1rem;
		border-radius: 8px;
		border: 1px solid #f5c6cb;
		margin-bottom: 2rem;
	}
</style>
