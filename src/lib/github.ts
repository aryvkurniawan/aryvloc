export type GithubLanguage = {
	name: string;
	color: string | null;
	bytes: number;
	percent: number;
};

export type GithubRepo = {
	id: number;
	name: string;
	fullName: string;
	owner: string;
	source: 'personal' | 'jengkeran';
	visibility: 'private' | 'public';
	isFork: boolean;
	isArchived: boolean;
	isEmpty: boolean;
	description: string | null;
	url: string;
	homepage: string | null;
	createdAt: string;
	updatedAt: string;
	pushedAt: string;
	defaultBranch: string | null;
	primaryLanguage: string | null;
	primaryLanguageColor: string | null;
	languages: GithubLanguage[];
	stars: number;
	forks: number;
	watchers: number;
	openIssues: number;
	license: string | null;
	topics: string[];
};

export type GithubSnapshot = {
	generatedAt: string;
	profile: {
		login: string;
		name: string | null;
		url: string;
		avatarUrl: string;
		bio: string | null;
		company: string | null;
		createdAt: string;
		followers: number;
		following: number;
	};
	organization: {
		login: string;
		name: string | null;
		url: string;
		avatarUrl: string;
		description: string | null;
		createdAt: string;
		totalPrivateRepos: number;
	};
	repositories: GithubRepo[];
};

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
	day: 'numeric',
	month: 'short',
	year: 'numeric'
});

const dateTimeFormatter = new Intl.DateTimeFormat('id-ID', {
	day: 'numeric',
	month: 'short',
	year: 'numeric',
	hour: '2-digit',
	minute: '2-digit'
});

export function formatDate(value: string | null | undefined): string {
	if (!value) return '—';
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? '—' : dateFormatter.format(date);
}

export function formatDateTime(value: string | null | undefined): string {
	if (!value) return '—';
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? '—' : dateTimeFormatter.format(date);
}

export function sourceLabel(repo: GithubRepo): string {
	return repo.source === 'jengkeran' ? 'Jengkeran' : 'Personal';
}

export function visibilityLabel(repo: GithubRepo): string {
	return repo.visibility === 'private' ? 'Private' : 'Public';
}

export function repoSummary(repo: GithubRepo): string {
	if (repo.description?.trim()) return repo.description.trim();
	const language = repo.primaryLanguage ?? 'tanpa bahasa utama';
	const kind = repo.isFork ? 'fork' : 'repo sumber';
	return `${repo.fullName} — ${kind} ${sourceLabel(repo).toLowerCase()}, ${language}. Dibuat ${formatDate(repo.createdAt)}, terakhir dipush ${formatDate(repo.pushedAt)}.`;
}

export function languageColor(language: string | null | undefined): string {
	const colors: Record<string, string> = {
		Astro: '#ff5d01',
		Blade: '#f7523f',
		CSS: '#663399',
		Dockerfile: '#384d54',
		Go: '#00add8',
		HTML: '#e34c26',
		JavaScript: '#f1e05a',
		MQL4: '#7a5c2e',
		MQL5: '#7a5c2e',
		PHP: '#4F5D95',
		Python: '#3572a5',
		Ruby: '#701516',
		SCSS: '#c6538c',
		Shell: '#89e051',
		Svelte: '#ff3e00',
		TypeScript: '#3178c6',
		Vue: '#41b883'
	};
	return (language && colors[language]) || '#8b949e';
}

export function featuredScore(repo: GithubRepo): number {
	if (repo.isFork || repo.isArchived || repo.isEmpty) return -Infinity;
	const newest = Date.parse('2026-12-17T00:00:00Z');
	const ageDays = Math.max(0, (newest - Date.parse(repo.pushedAt)) / 86_400_000);
	let score = 1000 - ageDays;
	if (repo.description) score += 120;
	if (repo.homepage) score += 80;
	if (repo.primaryLanguage) score += 25;
	score += Math.min(repo.topics.length, 8) * 4;
	score += Math.min(repo.languages.length, 6) * 4;
	score += Math.min(repo.openIssues, 20);
	return score;
}
