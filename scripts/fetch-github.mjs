import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const QUERY = `
query($login: String!) {
  owner: repositoryOwner(login: $login) {
    login
    ... on User {
      name avatarUrl bio company createdAt url
      followers { totalCount }
      following { totalCount }
    }
    ... on Organization {
      name avatarUrl description url createdAt
    }
    repositories(first: 100, ownerAffiliations: [OWNER], orderBy: {field: UPDATED_AT, direction: DESC}) {
      totalCount
      nodes {
        databaseId name nameWithOwner visibility isFork isArchived isEmpty
        description url homepageUrl createdAt updatedAt pushedAt
        defaultBranchRef { name }
        primaryLanguage { name color }
        languages(first: 10, orderBy: {field: SIZE, direction: DESC}) {
          totalSize
          edges { size node { name color } }
        }
        stargazerCount forkCount
        watchers { totalCount }
        openIssues: issues(states: [OPEN]) { totalCount }
        licenseInfo { spdxId name }
        repositoryTopics(first: 20) { nodes { topic { name } } }
      }
    }
  }
}`;

function ghGraphql(login) {
	const payload = JSON.stringify({ query: QUERY, variables: { login } });
	const stdout = execFileSync('gh', ['api', 'graphql', '--input', '-'], {
		input: payload,
		encoding: 'utf8',
		maxBuffer: 20 * 1024 * 1024
	});
	const parsed = JSON.parse(stdout);
	if (parsed.errors?.length) throw new Error(parsed.errors.map((e) => e.message).join('\n'));
	return parsed.data.owner;
}

function normalize(repo, source) {
	const total = repo.languages?.totalSize ?? 0;
	const languages = (repo.languages?.edges ?? [])
		.map((edge) => ({
			name: edge.node.name,
			color: edge.node.color,
			bytes: edge.size,
			percent: total ? Math.round((edge.size / total) * 1000) / 10 : 0
		}))
		.sort((a, b) => b.bytes - a.bytes);
	return {
		id: repo.databaseId,
		name: repo.name,
		fullName: repo.nameWithOwner,
		owner: repo.nameWithOwner.split('/')[0],
		source,
		visibility: repo.visibility.toLowerCase(),
		isFork: repo.isFork,
		isArchived: repo.isArchived,
		isEmpty: repo.isEmpty,
		description: repo.description,
		url: repo.url,
		homepage: repo.homepageUrl || null,
		createdAt: repo.createdAt,
		updatedAt: repo.updatedAt,
		pushedAt: repo.pushedAt,
		defaultBranch: repo.defaultBranchRef?.name ?? null,
		primaryLanguage: repo.primaryLanguage?.name ?? null,
		primaryLanguageColor: repo.primaryLanguage?.color ?? null,
		languages,
		stars: repo.stargazerCount ?? 0,
		forks: repo.forkCount ?? 0,
		watchers: repo.watchers?.totalCount ?? 0,
		openIssues: repo.openIssues?.totalCount ?? 0,
		license: repo.licenseInfo?.spdxId ?? null,
		topics: repo.repositoryTopics?.nodes?.map((node) => node.topic.name) ?? []
	};
}

const user = ghGraphql('aryvkurniawan');
const org = ghGraphql('jengkeran');
const repositories = [
	...user.repositories.nodes.map((repo) => normalize(repo, 'personal')),
	...org.repositories.nodes.map((repo) => normalize(repo, 'jengkeran'))
].sort((a, b) => b.pushedAt.localeCompare(a.pushedAt));

const snapshot = {
	generatedAt: new Date().toISOString(),
	profile: {
		login: user.login,
		name: user.name,
		url: user.url,
		avatarUrl: user.avatarUrl,
		bio: user.bio,
		company: user.company?.trim(),
		createdAt: user.createdAt,
		followers: user.followers?.totalCount ?? 0,
		following: user.following?.totalCount ?? 0
	},
	organization: {
		login: org.login,
		name: org.name ?? org.login,
		url: org.url,
		avatarUrl: org.avatarUrl,
		description: org.description,
		createdAt: org.createdAt,
		totalPrivateRepos: org.repositories.totalCount
	},
	repositories
};

const out = fileURLToPath(new URL('../src/lib/data/github.json', import.meta.url));
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, `${JSON.stringify(snapshot, null, 2)}\n`);
console.log(`Wrote ${repositories.length} repositories to ${out}`);
