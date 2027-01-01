// Cloudflare Worker: rebuilds back2church.org a few minutes after a change in Notion.
// Every 5 minutes it asks "was anything in the B2C master database edited since the
// site was last built?" and, if so, starts the GitHub workflow "Sync Notion wiki & deploy".
// What gets published is decided only by scripts/sync-notion.mjs (Status = Published).
//
// Secrets (Cloudflare → Worker → Settings → Variables and Secrets, never in this file):
//   NOTION_TOKEN  read-only Notion integration secret
//   GITHUB_TOKEN  fine-grained token: repository back2church/website, Actions: read and write
// Cron trigger: */5 * * * *

const DATABASE_ID = '2cc4485380c34b78b457c486a96afc5a';
const SITE_DATA = 'https://back2church.org/data/wiki.json';
const WORKFLOW = 'https://api.github.com/repos/back2church/website/actions/workflows/deploy.yml';
const PAUSE_ON_SABBATH = true; // no runs Friday 18:00 to Saturday 18:00 (Europe/Zurich)
const RETRY_AFTER_FAILURE_MS = 60 * 60 * 1000;

function isSabbath(date) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Zurich', weekday: 'short', hour: '2-digit', hourCycle: 'h23',
  }).formatToParts(date).map(p => [p.type, p.value]));
  const hour = Number(parts.hour);
  return (parts.weekday === 'Fri' && hour >= 18) || (parts.weekday === 'Sat' && hour < 18);
}

// "generated" is the first field of wiki.json, so reading the start of the file is enough.
async function lastBuilt() {
  const res = await fetch(`${SITE_DATA}?t=${Date.now()}`);
  if (!res.ok) throw new Error(`wiki.json: ${res.status}`);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let head = '', match = null;
  while (!match && head.length < 1000) {
    const { value, done } = await reader.read();
    if (done) break;
    head += decoder.decode(value, { stream: true });
    match = /"generated":"([^"]+)"/.exec(head);
  }
  await reader.cancel();
  if (!match) throw new Error('wiki.json has no "generated" date');
  return new Date(match[1]);
}

async function editedSince(date, token) {
  // Notion rounds edit times down to the minute, so compare from the start of that minute.
  const since = new Date(Math.floor(date.getTime() / 60000) * 60000).toISOString();
  const res = await fetch(`https://api.notion.com/v1/databases/${DATABASE_ID}/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Notion-Version': '2022-06-28', 'Content-Type': 'application/json' },
    body: JSON.stringify({ page_size: 1, filter: { timestamp: 'last_edited_time', last_edited_time: { on_or_after: since } } }),
  });
  if (!res.ok) throw new Error(`Notion: ${res.status} ${await res.text()}`);
  return (await res.json()).results.length > 0;
}

const github = (url, token, init = {}) => fetch(url, {
  ...init,
  headers: {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'back2church-notion-watch',
  },
});

async function check(env, now = new Date()) {
  if (PAUSE_ON_SABBATH && isSabbath(now)) return 'paused (Sabbath)';
  if (!(await editedSince(await lastBuilt(), env.NOTION_TOKEN))) return 'no change';

  const runs = await github(`${WORKFLOW}/runs?per_page=1`, env.GITHUB_TOKEN);
  if (!runs.ok) throw new Error(`GitHub runs: ${runs.status}`);
  const last = (await runs.json()).workflow_runs[0];
  if (last && last.status !== 'completed') return 'build already running';
  if (last?.conclusion === 'failure' && now - new Date(last.updated_at) < RETRY_AFTER_FAILURE_MS) return 'last build failed, waiting';

  const res = await github(`${WORKFLOW}/dispatches`, env.GITHUB_TOKEN, { method: 'POST', body: JSON.stringify({ ref: 'main' }) });
  if (!res.ok) throw new Error(`GitHub dispatch: ${res.status} ${await res.text()}`);
  return 'build started';
}

export default {
  async scheduled(event, env) {
    console.log(await check(env));
  },
};
