<script lang="ts">
	import Nav from '$lib/components/Nav.svelte';
	import { onMount } from 'svelte';
	import { invalidateAll, goto } from '$app/navigation';
	import { page } from '$app/stores';
	import type { PageData } from './$types';

	// State for refresh button
	let isRefreshing = false;
	// State for cancellation
	let cancellingId: string | null = null;
	let deletingId: string | null = null;
	let isLoading = true;
	let error: string | null = null;

	// Use data from the server load function.
	const API_BASE_URL = 'https://trishest36.kro.kr:27223';

	interface DashboardTask {
		id: string;
		title: string;
		patentId: string | null;
		date: string;
		status: 'analyzing' | 'done' | 'failed' | 'cancelled';
		analysis_mode: 'single' | 'comparison';
	}

	let tasks: DashboardTask[] = [];
	let stats = { total: 0, completed: 0, processing: 0 };
	let currentPage = 1;
	let totalPages = 1;
	let limit = 10;
	let search = '';
	let type = 'all';
	let sort = 'date_desc';

	// --- Relative Time Formatter ---
	// A simple formatter. For production, a library like `date-fns` is recommended.
	const formatRelativeTime = (dateString: string): string => {
		const date = new Date(dateString);
		const now = new Date();
		const seconds = Math.round((now.getTime() - date.getTime()) / 1000);
		const minutes = Math.round(seconds / 60);
		const hours = Math.round(minutes / 60);
		const days = Math.round(hours / 24);

		if (seconds < 60) return `${seconds}초 전`;
		if (minutes < 60) return `${minutes}분 전`;
		if (hours < 24) return `${hours}시간 전`;
		return `${days}일 전`;
	};

	const fetchDashboardData = async () => {
		const token = localStorage.getItem('access_token');
		if (!token) {
			goto('/');
			return;
		}

		isLoading = true;
		error = null;

		try {
			// Fetch stats
			const statsResponse = await fetch(`${API_BASE_URL}/requests?limit=50`, {
				headers: { Authorization: `Bearer ${token}` }
			});
			if (statsResponse.ok) {
				const statsData = await statsResponse.json();
				const processingCount = statsData.requests.filter(
					(r: any) => r.status === 'pending' || r.status === 'processing'
				).length;
				const completedCount = statsData.requests.filter((r: any) => r.status === 'completed').length;
				stats = {
					total: statsData.requests.length,
					completed: completedCount,
					processing: processingCount
				};
			}

			// Fetch all items
			const allItemsResponse = await fetch(`${API_BASE_URL}/requests?limit=1000`, {
				headers: { Authorization: `Bearer ${token}` }
			});
			if (!allItemsResponse.ok) throw new Error('Failed to load analysis history.');
			
			const allItemsData = await allItemsResponse.json();
			
			// Map to DashboardTask
			const allTasks: DashboardTask[] = allItemsData.requests.map((req: any) => {
				let title = 'Unknown Analysis';
				if (req.input_type === 'patent_number' && req.patent_number) {
					title = `특허 ID 분석: ${req.patent_number}`;
				} else if (req.input_type === 'pdf_upload' && req.filename) {
					title = `PDF 분석: ${req.filename}`;
				}

				let frontendStatus: DashboardTask['status'] = 'failed';
				if (req.status === 'pending' || req.status === 'processing') frontendStatus = 'analyzing';
				else if (req.status === 'completed') frontendStatus = 'done';
				else if (req.status === 'failed') frontendStatus = 'failed';
				else if (req.status === 'cancelled') frontendStatus = 'cancelled';

				return {
					id: req.request_id,
					title: title,
					patentId: req.patent_number,
					date: req.created_at,
					status: frontendStatus,
					analysis_mode: req.analysis_mode || 'single'
				};
			});

			// Filter & Sort
			let processedTasks = allTasks;
			if (type !== 'all') processedTasks = processedTasks.filter((t) => t.analysis_mode === type);
			if (search) {
				const term = search.toLowerCase();
				processedTasks = processedTasks.filter(
					(t) => t.title.toLowerCase().includes(term) || (t.patentId && t.patentId.toLowerCase().includes(term))
				);
			}
			processedTasks.sort((a, b) => {
				const dateA = new Date(a.date).getTime();
				const dateB = new Date(b.date).getTime();
				return sort === 'date_asc' ? dateA - dateB : dateB - dateA;
			});

			// Pagination
			const totalItems = processedTasks.length;
			totalPages = Math.ceil(totalItems / limit) || 1;
			const startIndex = (currentPage - 1) * limit;
			tasks = processedTasks.slice(startIndex, startIndex + limit);

		} catch (e) {
			console.error(e);
			error = '데이터를 불러오는 중 오류가 발생했습니다.';
		} finally {
			isLoading = false;
		}
	};

	// --- Data Refresh Logic ---
	const refreshData = async () => {
		if (isRefreshing) return;
		isRefreshing = true;
		await fetchDashboardData();
		isRefreshing = false;
	};

	// --- Cancel Logic ---
	const handleCancel = async (taskId: string) => {
		if (cancellingId) return; // Prevent multiple cancellations at once

		const token = localStorage.getItem('access_token');
		if (!token) return goto('/');

		if (!confirm(`정말로 이 분석 작업(ID: ${taskId})을 취소하시겠습니까?`)) {
			return;
		}

		cancellingId = taskId;

		try {
			const response = await fetch(`${API_BASE_URL}/cancel-request/${taskId}`, {
				method: 'POST'
			});

			const result = await response.json();

			if (response.ok && result.success) {
				await invalidateAll(); // Refresh list to show 'cancelled' status
			} else {
				alert(`취소에 실패했습니다: ${result.message || result.detail || '알 수 없는 오류'}`);
			}
		} catch (error) {
			console.error('Cancellation request failed:', error);
			alert('취소 요청 중 네트워크 오류가 발생했습니다.');
		} finally {
			cancellingId = null;
		}
	};

	// --- Delete Logic ---
	const handleDelete = async (taskId: string) => {
		if (deletingId) return;

		const token = localStorage.getItem('access_token');
		if (!token) return goto('/');

		if (!confirm(`정말로 이 분석 기록을 삭제하시겠습니까? 삭제된 데이터는 복구할 수 없습니다.`)) {
			return;
		}

		deletingId = taskId;

		try {
			const response = await fetch(`${API_BASE_URL}/request/${taskId}`, {
				method: 'DELETE',
				headers: { Authorization: `Bearer ${token}` }
			});

			const result = await response.json();

			if (response.ok && result.success) {
				await fetchDashboardData(); // Refresh list
			} else {
				alert(`삭제에 실패했습니다: ${result.message || result.detail || '알 수 없는 오류'}`);
			}
		} catch (error) {
			console.error('Deletion request failed:', error);
			alert('삭제 요청 중 네트워크 오류가 발생했습니다.');
		} finally {
			deletingId = null;
		}
	};

	// Reactive time updates
	let timeKey = 0;

	// React to URL changes (pagination, search, sort)
	$: {
		const urlParams = $page.url.searchParams;
		currentPage = Number(urlParams.get('page') ?? '1');
		search = urlParams.get('search') ?? '';
		type = urlParams.get('type') ?? 'all';
		sort = urlParams.get('sort') ?? 'date_desc';

		if (typeof localStorage !== 'undefined') {
			fetchDashboardData();
		}
	}

	onMount(() => {
		const token = localStorage.getItem('access_token');
		if (!token) {
			goto('/');
			return;
		}

		const interval = setInterval(() => {
			timeKey++; // Re-render components that use formatRelativeTime
		}, 60000); // Update every minute

		return () => clearInterval(interval);
	});

	// --- URL Builder for Pagination ---
	const buildUrl = (page: number) => {
		const params = new URLSearchParams();
		params.set('page', page.toString());
		if (search) params.set('search', search);
		if (type) params.set('type', type);
		if (sort) params.set('sort', sort);
		return `?${params.toString()}`;
	};
</script>

<div class="page-wrapper">
	<Nav />
	<main class="page-container">
		<header class="page-header">
			<div class="header-title">
				<h1>대시보드</h1>
				<p>진행중이거나 완료된 분석 작업을 확인하고 관리하세요.</p>
			</div>
			<div class="header-actions">
				<button class="refresh-button" on:click={refreshData} disabled={isRefreshing}>
					<span class="material-symbols-rounded" class:spin={isRefreshing}>refresh</span>
					새로고침
				</button>
				<a href="/input" class="new-analysis-button">
					<span class="material-symbols-rounded">add</span>
					새 분석
				</a>
			</div>
		</header>

		<!-- Statistics -->
		<div class="stats-grid">
			<div class="stat-card">
				<h3>총 분석 (최근 50건)</h3>
				<span class="stat-number">{stats.total}</span>
			</div>
			<div class="stat-card">
				<h3>완료</h3>
				<span class="stat-number green">{stats.completed}</span>
			</div>
			<div class="stat-card">
				<h3>진행중</h3>
				<span class="stat-number blue">{stats.processing}</span>
			</div>
		</div>

		<!-- Filter Bar -->
		<section class="filter-section">
			<form method="GET" class="filter-form">
				<div class="search-group">
					<span class="material-symbols-rounded">search</span>
					<input
						type="search"
						name="search"
						placeholder="특허 ID 또는 파일명으로 검색..."
						value={search}
					/>
				</div>

				<div class="select-group">
					<label for="type-filter">분석 종류</label>
					<select name="type" id="type-filter" on:change={(e) => e.currentTarget.form?.submit()}>
						<option value="all" selected={type === 'all'}>전체</option>
						<option value="single" selected={type === 'single'}>침해 분석</option>
						<option value="comparison" selected={type === 'comparison'}>비교 분석</option>
					</select>
				</div>

				<div class="select-group">
					<label for="sort-filter">정렬</label>
					<select name="sort" id="sort-filter" on:change={(e) => e.currentTarget.form?.submit()}>
						<option value="date_desc" selected={sort === 'date_desc'}>최신순</option>
						<option value="date_asc" selected={sort === 'date_asc'}>오래된순</option>
					</select>
				</div>

				<button type="submit" class="search-submit-button">
					<span class="material-symbols-rounded">search</span>
					<span>검색</span>
				</button>
			</form>
		</section>

		<!-- Recent Activity -->
		<section class="recent-activity-section">
			<div class="card">
				{#if isLoading}
					<div class="empty-state">데이터를 불러오는 중...</div>
				{:else if error}
					<div class="empty-state error-state">{error}</div>
				{:else}
					<div class="activity-list">
						{#each tasks as task (task.id)}
							{@const relativeTime = formatRelativeTime(task.date)}
							{@const unused = timeKey}
							<!-- timeKey is used to force re-render -->
							<div class="activity-item">
								<div class="activity-icon">
									<span class="material-symbols-rounded">description</span>
								</div>
								<div class="activity-content">
									<span class="activity-title">{task.title}</span>
									<span class="activity-meta">
										{#if task.patentId}{task.patentId} &bull;{/if}
										{relativeTime}
									</span>
								</div>
								<div class="activity-status">
									{#if task.status === 'done'}
										<span class="status-chip done">완료</span>
									{:else if task.status === 'failed'}
										<span class="status-chip failed">실패</span>
									{:else if task.status === 'analyzing'}
										<span class="status-chip analyzing">진행중</span>
									{:else if task.status === 'cancelled'}
										<span class="status-chip cancelled">취소됨</span>
									{/if}
								</div>
								<div class="activity-actions">
									{#if task.status === 'analyzing'}
										<button
											class="cancel-button"
											on:click={() => handleCancel(task.id)}
											disabled={cancellingId === task.id}
										>
											{#if cancellingId === task.id}
												<span class="material-symbols-rounded spin">progress_activity</span>
												취소 중...
											{:else}
												<span class="material-symbols-rounded">cancel</span>
												분석 취소
											{/if}
										</button>
									{:else}
										<button
											class="delete-icon-button"
											on:click={() => handleDelete(task.id)}
											disabled={deletingId === task.id}
											title="삭제"
										>
											{#if deletingId === task.id}
												<span class="material-symbols-rounded spin">progress_activity</span>
											{:else}
												<span class="material-symbols-rounded">delete</span>
											{/if}
										</button>
										<a href="/output/{task.id}" class="output-button"><span>결과 보기</span><span class="material-symbols-rounded">chevron_right</span></a>
									{/if}
								</div>
							</div>
						{:else}
							<div class="empty-state">활동 기록이 없습니다.</div>
						{/each}
					</div>
				{/if}
			</div>
		</section>

		<!-- Pagination -->
		{#if !error && tasks.length > 0}
			<nav class="pagination-nav">
				<a href={buildUrl(currentPage - 1)} class="page-link" aria-disabled={currentPage <= 1}>
					이전
				</a>
				{#if totalPages}
					<span class="page-info">{currentPage} / {totalPages}</span>
				{:else}
					<span class="page-info">Page {currentPage}</span>
				{/if}
				<a
					href={buildUrl(currentPage + 1)}
					class="page-link"
					aria-disabled={totalPages
						? currentPage >= totalPages
						: tasks.length < limit}>다음</a
				>
			</nav>
		{/if}
	</main>
</div>

<style>
	/* Page Layout */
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
	.page-header h1 {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
	}
	.header-title h1 {
		font-size: var(--font-size-200);
		font-weight: var(--font-weight-bold);
	}
	.header-title p {
		margin-top: 0.5rem;
		color: var(--color-mono-600);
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

	.refresh-button {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		background-color: var(--color-mono-50);
		color: var(--color-mono-800);
		border: 1px solid var(--color-mono-300);
		padding: 0.75rem 1.25rem;
		border-radius: 8px;
		font-weight: var(--font-weight-medium);
		transition: all 150ms ease;
	}
	.refresh-button:hover:not(:disabled) {
		background-color: var(--color-mono-200);
	}
	.refresh-button:disabled {
		cursor: not-allowed;
		opacity: 0.7;
	}
	.refresh-button .spin {
		animation: spin 1s linear infinite;
	}
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}
	/* Stats */
	.stats-grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 1.5rem;
	}
	.stat-card {
		background-color: var(--color-mono-50);
		padding: 1.5rem;
		border-radius: 12px;
		box-shadow: 0 4px 12px rgb(0 0 0 / 0.05);
	}
	.stat-card h3 {
		font-size: var(--font-size-100);
		font-weight: var(--font-weight-medium);
		color: var(--color-mono-600);
	}
	.stat-number {
		display: block; 
		font-size: var(--font-size-250);
		font-weight: var(--font-weight-bold);
		margin-top: 0.5rem; 
		color: var(--color-mono-900);
	}
	.stat-number.green {
		color: var(--colorsuccess-600);
	}
	.stat-number.blue {
		color: var(--colorprimary-600);
	}

	/* Recent Activity */
	.card {
		background-color: var(--color-mono-50);
		border-radius: 12px;
		box-shadow: 0 4px 12px rgb(0 0 0 / 0.05);
		padding: 1rem;
	}
	.activity-item {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 1rem;
		border-radius: 8px;
	}
	.activity-item:hover {
		background-color: var(--color-mono-100);
	}
	.activity-item {
		display: flex;
		display: grid;
		grid-template-columns: auto 1fr auto auto;
		align-items: center;
		gap: 1rem;
		padding: 1rem;
		border-radius: 8px;
	}
	.activity-icon {
		color: var(--color-mono-500);
	}
	.activity-content {
		flex-grow: 1;
		display: flex;
		flex-direction: column;
	}
	.activity-title {
		font-weight: var(--font-weight-medium);
		color: var(--color-mono-800);
	}
	.activity-meta {
		font-size: var(--font-size-90);
		color: var(--color-mono-500);
	}
	.status-chip {
		font-size: var(--font-size-80);
		font-weight: var(--font-weight-medium);
		padding: 0.25rem 0.75rem;
		border-radius: 99px;
		width: 60px;
		text-align: center;
	}
	.status-chip.done { /* Completed */
		background-color: var(--color-success-100);
		color: var(--color-success-700);
	}
	.status-chip.failed { /* Failed */
		background-color: var(--color-error-100);
		color: var(--color-error-700);
	}
	.status-chip.analyzing { /* Ongoing */
		background-color: var(--color-warning-100);
		color: var(--color-warning-700);
	}
	.status-chip.cancelled {
		background-color: var(--color-mono-200);
		color: var(--color-mono-600);
	}
	.activity-actions {
		justify-self: end;
		display: flex;
		gap: 0.5rem;
	}
	.output-button {
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: var(--font-size-90);
		font-weight: var(--font-weight-medium);
		color: var(--color-mono-700);
		padding: 0.5rem 1rem;
		border-radius: 6px;
		background-color: var(--color-mono-50);
		border: 1px solid var(--color-mono-300);
		transition: background-color 150ms ease;
	}
	.output-button:hover {
		background-color: var(--color-mono-200);
	}
	.cancel-button {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		font-size: var(--font-size-90);
		font-weight: var(--font-weight-medium);
		color: var(--color-error-700);
		padding: 0.5rem 1rem;
		border-radius: 6px;
		background-color: var(--color-error-100);
		border: 1px solid var(--color-error-200);
		transition: all 150ms ease;
		min-width: 100px; /* To prevent layout shift */
	}
	.cancel-button:hover:not(:disabled) {
		background-color: var(--color-error-200);
		border-color: var(--color-error-300);
	}
	.cancel-button:disabled {
		cursor: not-allowed;
		opacity: 0.5;
	}
	.cancel-button .spin {
		animation: spin 1s linear infinite;
	}
	.delete-icon-button {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 36px;
		height: 36px;
		border-radius: 6px;
		color: var(--color-mono-500);
		background-color: transparent;
		border: 1px solid transparent;
		transition: all 150ms ease;
	}
	.delete-icon-button:hover:not(:disabled) {
		color: var(--color-error-600);
		background-color: var(--color-error-50);
		border-color: var(--color-error-200);
	}
	.delete-icon-button .spin {
		animation: spin 1s linear infinite;
		font-size: 20px;
	}
	.empty-state {
		text-align: center;
		padding: 3rem;
		color: var(--color-mono-500);
	}

	.empty-state.error-state {
		color: var(--color-error-600);
		font-weight: var(--font-weight-medium);
	}

	/* Filter Section */
	.filter-form {
		display: grid;
		grid-template-columns: 1fr auto auto auto;
		gap: 1rem;
		align-items: flex-end;
		background-color: var(--color-mono-50);
		padding: 1.5rem;
		border-radius: 12px;
		box-shadow: 0 4px 12px rgb(0 0 0 / 0.05);
	}

	.search-group {
		position: relative;
	}
	.search-group .material-symbols-rounded {
		position: absolute;
		left: 1rem;
		top: 50%;
		transform: translateY(-50%);
		color: var(--color-mono-500);
		pointer-events: none;
	}
	.search-group input {
		width: 100%;
		padding: 0.75rem 1rem 0.75rem 3rem;
		border: 1px solid var(--color-mono-300);
		border-radius: 8px;
		background-color: var(--color-mono-100);
	}

	.select-group {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}
	.select-group label {
		font-size: var(--font-size-80);
		font-weight: var(--font-weight-medium);
		color: var(--color-mono-600);
		padding-left: 0.25rem;
	}
	.select-group select {
		padding: 0.75rem 2.5rem 0.75rem 1rem;
		border: 1px solid var(--color-mono-300);
		border-radius: 8px;
		background-color: var(--color-mono-100);
		-webkit-appearance: none;
		appearance: none;
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' height='24' viewBox='0 -960 960 960' width='24'%3E%3Cpath d='M480-345 240-585l56-56 184 184 184-184 56 56-240 240Z' fill='%236B7280'/%3E%3C/svg%3E");
		background-repeat: no-repeat;
		background-position: right 0.75rem center;
	}

	.search-submit-button {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		padding: 0.75rem 1.5rem;
		background-color: var(--color-mono-800);
		color: var(--color-mono-50);
		border-radius: 8px;
		font-weight: var(--font-weight-medium);
	}
	.search-submit-button:hover {
		background-color: var(--color-mono-900);
	}

	/* Pagination */
	.pagination-nav {
		display: flex;
		justify-content: center;
		align-items: center;
		gap: 1.5rem;
		margin-top: 1rem;
	}
	.page-link {
		padding: 0.5rem 1rem;
		border-radius: 6px;
		border: 1px solid var(--color-mono-300);
		background-color: var(--color-mono-50);
		font-weight: var(--font-weight-medium);
	}
	.page-link:hover {
		background-color: var(--color-mono-200);
	}
	.page-link[aria-disabled='true'] {
		pointer-events: none;
		opacity: 0.5;
	}
	.page-info {
		font-weight: var(--font-weight-medium);
		color: var(--color-mono-600);
	}
</style>