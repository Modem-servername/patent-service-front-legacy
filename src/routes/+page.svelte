<script lang="ts">
	import '$lib/styles/app.css';
	import { goto } from '$app/navigation';

	// State for the password input
	let password: string = '';
	let showLoginModal = false;
	let isLoading = false;
	let loginError = '';

	const API_BASE_URL = 'https://trishest36.kro.kr:27223';

	/**
	 * Hashes a password using SHA-256.
	 * @param {string} password - The plain text password.
	 * @returns {Promise<string>} The SHA-256 hash as a lowercase hex string.
	 */
	async function hashPassword(password: string): Promise<string> {
		const encoder = new TextEncoder();
		const data = encoder.encode(password);
		const hashBuffer = await crypto.subtle.digest('SHA-256', data);
		const hashArray = Array.from(new Uint8Array(hashBuffer));
		const hashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
		return hashHex;
	}

	const handleLogin = async () => {
		if (!password) return;

		isLoading = true;
		loginError = '';

		try {
			const passwordHash = await hashPassword(password);

			const response = await fetch(`${API_BASE_URL}/login`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ password_hash: passwordHash })
			});

			if (response.ok) {
				const data = await response.json();
				localStorage.setItem('access_token', data.access_token);
				goto('/dashboard');
			} else {
				const error = await response.json();
				loginError = error.detail === 'Incorrect password' ? '비밀번호가 올바르지 않습니다.' : '로그인에 실패했습니다.';
			}
		} catch (e) {
			loginError = '서버 연결에 실패했습니다.';
		} finally {
			isLoading = false;
		}
	};

	// Modal control functions
	const openLoginModal = () => {
		showLoginModal = true;
		password = '';
		loginError = '';
	};
	const closeLoginModal = () => (showLoginModal = false);

	const handleOverlayClick = (e: MouseEvent) => {
		if (e.currentTarget === e.target) {
			closeLoginModal();
		}
	};

	const handleKeydown = (e: KeyboardEvent) => {
		if (e.key === 'Escape') closeLoginModal();
		if (e.key === 'Enter') handleLogin();
	};

	const features = [
		{
			title: '특허 선별',
			description:
				'AI 기반의 의미론적 연관성 분석을 통해 수천 건의 특허를 신속하게 필터링하여 관련성 높은 핵심 자산을 식별합니다.'
		},
		{
			title: '특허 요약 및 침해 분석',
			description:
				'방대한 기술 문서를 임원 보고용 요약본으로 변환하고, 잠재적인 특허 침해 요소를 자동으로 탐지합니다.'
		},
		{
			title: '선행 기술 조사',
			description:
				'특허 출원 전, 과거 데이터를 심층적으로 분석하여 귀하의 아이디어가 진정으로 독창적인지 확인합니다.'
		}
	];
</script>

<main class="main">
	<div class="main-container">
		<div class="main-left">
			<h1>Patent Service</h1>
		</div>
		<div class="main-right">
			<div class="description">
				<h2>특허 관리 및 분석을 위한 원스톱 솔루션</h2>
				<p>
					저희 서비스를 통해 복잡한 특허 데이터를 손쉽게 관리하고, 심층적인 분석을 통해 비즈니스
					인사이트를 발견하세요.
				</p>
			</div>

			<button class="login-button" on:click={openLoginModal}>서비스 시작하기</button>
		</div>
	</div>

	{#if showLoginModal}
		<div
			class="modal-overlay"
			on:click={handleOverlayClick}
			role="dialog"
			aria-modal="true"
			tabindex="-1"
			on:keydown={handleKeydown}
		>
			<form class="login-form" on:submit|preventDefault={handleLogin}>
				<div class="modal-header">
					<h2>서비스 로그인</h2>
					<button class="modal-close-button" on:click|preventDefault={closeLoginModal} aria-label="Close modal">
						<span class="material-symbols-rounded">close</span>
					</button>
				</div>
				<div class="form-body">
					<label for="password-input" class="form-label">비밀번호</label>
					<input
						type="password"
						id="password-input"
						bind:value={password}
						placeholder="서비스 접속 비밀번호를 입력하세요"
						disabled={isLoading}
						on:keydown={(e) => {
							if (e.key === 'Enter') {
								e.preventDefault();
								handleLogin();
							}
						}}
					/>
					{#if loginError}
						<p class="error-message">{loginError}</p>
					{/if}
				</div>
				<button type="submit" class="form-submit" disabled={isLoading}>
					{#if isLoading}
						<span class="material-symbols-rounded spin">progress_activity</span>
					{:else}
						로그인
					{/if}
				</button>
			</form>
		</div>
	{/if}

	<section class="features">
		{#each features as feature, i}
			<div class="feature-card" class:active={i === 1}>
				<h3>{feature.title}</h3>
				<p>{feature.description}</p>
			</div>
		{/each}
	</section>
</main>

<svelte:window on:keydown={handleKeydown} />

<style scoped>
	.main {
		height: 100%;
		width: 100%;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		background-color: var(--color-mono-100);
		padding: 2rem;
		gap: 5rem;

		.main-container {
			display: flex;
			width: 100%;
			max-width: 1200px;
			gap: 4rem;
			align-items: center;
		}
	}

	.main-left {
		flex: 1;
		text-align: left;

		h1 {
			font-size: clamp(3rem, 8vw, 6rem);
			font-weight: var(--font-weight-bold);
			line-height: 1.1;
			color: var(--color-mono-900);
		}
	}

	.main-right {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 2.5rem;
		max-width: 450px;
	}

	.description {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;

		h2 {
			font-size: var(--font-size-150);
			font-weight: var(--font-weight-semibold);
			color: var(--color-mono-800);
		}

		p {
			font-size: var(--font-size-100);
			color: var(--color-mono-600);
			line-height: 1.6;
		}
	}

	.login-button {
		background-color: var(--color-mono-800);
		color: var(--color-mono-50);
		padding: 1rem 1.5rem;
		width: 100%;
		border-radius: 8px;
		transition: background-color ease-in-out 150ms;
		font-weight: var(--font-weight-medium);
		font-size: var(--font-size-100);
	}

	.login-button:hover {
		background-color: var(--color-mono-900);
	}

	.login-form {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
		padding: 2.5rem;
		background-color: var(--color-mono-50);
		width: 100%;
		max-width: 450px;
		border-radius: 16px;
		box-shadow:
			0 10px 25px -5px rgb(0 0 0 / 0.1),
			0 8px 10px -6px rgb(0 0 0 / 0.1);
	}

	.form-body {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.form-label {
		font-size: var(--font-size-90);
		font-weight: var(--font-weight-medium);
		color: var(--color-mono-700);
	}

	input[type='password'] {
		padding: 0.75rem 1rem;
		border: 1px solid var(--color-mono-300);
		border-radius: 8px;
		font-size: var(--font-size-100);
		background-color: var(--color-mono-100);
		transition: box-shadow 150ms ease-in-out;

		&:focus {
			outline: 2px solid transparent;
			outline-offset: 2px;
			border-color: var(--color-mono-800);
			box-shadow: 0 0 0 2px var(--color-mono-200);
		}
	}

	.error-message {
		color: var(--color-error-600);
		font-size: var(--font-size-90);
		margin-top: 0.25rem;
	}

	.form-submit {
		background-color: var(--color-mono-800);
		color: var(--color-mono-50);
		padding: 0.8rem;
		width: 100%;
		border-radius: 8px;
		transition: background-color ease-in-out 150ms;
		font-weight: var(--font-weight-medium);
		display: flex;
		justify-content: center;
		align-items: center;
		min-height: 48px;

		&:hover:not(:disabled) {
			background-color: var(--color-mono-900);
		}

		&:disabled {
			opacity: 0.7;
			cursor: not-allowed;
		}
	}

	.spin {
		animation: spin 1s linear infinite;
	}

	.features {
		display: flex;
		gap: 2rem;
		width: 100%;
		max-width: 1200px;
	}

	.feature-card {
		flex: 1;
		padding: 2rem;
		border-radius: 16px;
		text-align: left;
		border: 1px solid var(--color-mono-300);
		background-color: var(--color-mono-100);
		opacity: 0.5;
		transform: translateY(20px);
		transition:
			opacity 300ms ease-in-out,
			transform 300ms ease-in-out;

		h3 {
			font-size: var(--font-size-110);
			font-weight: var(--font-weight-semibold);
			color: var(--color-mono-800);
			margin-bottom: 0.75rem;
		}

		p {
			font-size: var(--font-size-90);
			color: var(--color-mono-600);
			line-height: 1.6;
		}
	}

	.feature-card.active {
		opacity: 1;
		transform: translateY(0);
		background-color: var(--color-mono-50);
		border-color: transparent;
		box-shadow:
			0 10px 25px -5px rgb(0 0 0 / 0.1),
			0 8px 10px -6px rgb(0 0 0 / 0.1);

		h3 {
			color: var(--color-mono-900);
		}
	}

	/* Modal Styles */
	.modal-overlay {
		position: fixed;
		inset: 0;
		background-color: rgba(0, 0, 0, 0.5);
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 1000;
	}

	.modal-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 1rem;
	}

	.modal-header h2 {
		font-size: var(--font-size-120);
		font-weight: var(--font-weight-semibold);
		color: var(--color-mono-900);
	}

	.modal-close-button {
		color: var(--color-mono-500);
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.modal-close-button:hover {
		color: var(--color-mono-800);
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}
</style>
