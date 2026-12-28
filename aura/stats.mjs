// Busca os dados reais do GitHub e atualiza aura/github-data.json.
// Se algo falhar, sai com erro e o último arquivo válido continua no lugar.
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));

const QUERY = `
query($login: String!, $cursor: String) {
  user(login: $login) {
    repositories(first: 100, after: $cursor, privacy: PUBLIC, ownerAffiliations: OWNER) {
      pageInfo { hasNextPage endCursor }
      nodes { isFork isArchived languages(first: 100) { edges { size node { name } } } }
    }
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount contributionLevel weekday } }
      }
    }
  }
}`;

export async function fetchStats(login, token, request = fetch) {
  const repos = [];
  let calendar;
  let cursor = null;
  do {
    const response = await request('https://api.github.com/graphql', {
      method: 'POST',
      headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-readme' },
      body: JSON.stringify({ query: QUERY, variables: { login, cursor } }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`A API do GitHub respondeu ${response.status}`);
    const { data, errors } = await response.json();
    if (errors?.length || !data?.user) throw new Error('A API do GitHub não devolveu os dados do usuário');
    calendar ??= data.user.contributionsCollection.contributionCalendar;
    repos.push(...data.user.repositories.nodes);
    const { hasNextPage, endCursor } = data.user.repositories.pageInfo;
    cursor = hasNextPage ? endCursor : null;
  } while (cursor);

  const languages = {};
  for (const repo of repos.filter((r) => !r.isFork && !r.isArchived)) {
    for (const { size, node } of repo.languages.edges) languages[node.name] = (languages[node.name] ?? 0) + size;
  }
  const days = calendar.weeks.flatMap((week) => week.contributionDays);
  const sum = days.reduce((total, day) => total + day.contributionCount, 0);
  if (!days.length || sum !== calendar.totalContributions) throw new Error('O calendário de contribuições veio incompleto');

  return {
    username: login,
    fetched_at: new Date().toISOString(),
    languages_bytes: Object.fromEntries(Object.entries(languages).sort((a, b) => b[1] - a[1])),
    calendar,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error('Defina GITHUB_TOKEN para buscar os dados do GitHub');
  const { username } = JSON.parse(await readFile(resolve(HERE, '../profile.json'), 'utf-8'));
  const stats = await fetchStats(username, token);
  await writeFile(resolve(HERE, 'github-data.json'), JSON.stringify(stats, null, 2) + '\n');
  console.log(`Dados de ${username} atualizados: ${stats.calendar.totalContributions} contribuições`);
}
