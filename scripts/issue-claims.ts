const CLAIM_LIMIT = 5;
const CLAIMED_LABEL = 'claimed';
const UNCLAIMED_LABEL = 'unclaimed';
const RESERVATION_MARKER = /^<!-- vizepress-claim:(\d+) -->/;

type Repo = {
  owner: string;
  repo: string;
};

type GitHubUser = {
  id: number;
  login: string;
  type?: string;
};

type IssueLabel = string | {
  name?: string;
};

type IssueData = {
  number: number;
  state: string;
  pull_request?: unknown;
  labels: IssueLabel[];
  assignees: GitHubUser[];
};

type IssueCommentData = {
  id: number;
  body?: string | null;
  user?: {
    login?: string;
  } | null;
};

type Reservation = {
  id: number;
  owner: number;
};

type IssueNumberParams = Repo & {
  issue_number: number;
};

type IssuesApi = {
  get(params: IssueNumberParams): Promise<{ data: IssueData }>;
  listComments(params: IssueNumberParams & { per_page: number }): Promise<{ data: IssueCommentData[] }>;
  deleteComment(params: Repo & { comment_id: number }): Promise<unknown>;
  getLabel(params: Repo & { name: string }): Promise<unknown>;
  createLabel(params: Repo & { name: string; color: string }): Promise<unknown>;
  addLabels(params: IssueNumberParams & { labels: string[] }): Promise<unknown>;
  removeLabel(params: IssueNumberParams & { name: string }): Promise<unknown>;
  addAssignees(params: IssueNumberParams & { assignees: string[] }): Promise<{ data: IssueData }>;
  removeAssignees(params: IssueNumberParams & { assignees: string[] }): Promise<unknown>;
  createComment(params: IssueNumberParams & { body: string; request: { retries: number } }): Promise<unknown>;
  listForRepo(params: Repo & {
    assignee?: string;
    labels?: string;
    state: 'open';
    per_page: number;
  }): Promise<{ data: IssueData[] }>;
};

type ReposApi = {
  getCollaboratorPermissionLevel(params: Repo & { username: string }): Promise<{ data: { permission: string; role_name?: string } }>;
};

type GitHubClient = {
  rest: {
    issues: IssuesApi;
    repos: ReposApi;
  };
  paginate: {
    iterator(fn: unknown, params: unknown): unknown;
  };
  graphql<T>(query: string, variables: Record<string, unknown>): Promise<T>;
};

type RepositoryPayload = {
  owner: {
    login: string;
  };
  name: string;
  default_branch: string;
};

type IssuePayload = {
  number: number;
  pull_request?: unknown;
  state?: string;
};

type CommentPayload = {
  body?: string | null;
  user?: GitHubUser | null;
};

type PullRequestPayload = {
  number: number;
  base: {
    ref: string;
  };
  user?: GitHubUser | null;
};

type ClaimsPayload = {
  action?: string;
  repository: RepositoryPayload;
  issue?: IssuePayload;
  comment?: CommentPayload;
  pull_request?: PullRequestPayload;
};

type ClaimResult = {
  scaffoldIssue?: number;
};

type ClaimOptions = {
  automatic?: boolean;
  explicit?: boolean;
  feedbackIssueNumber?: number;
};

type IssueState = {
  open: boolean;
  claimed: boolean;
};

type ClosingIssuesResponse = {
  repository: {
    pullRequest: {
      state: string;
      closingIssuesReferences: {
        nodes: Array<{
          number: number;
          repository: {
            nameWithOwner: string;
          };
        }>;
        pageInfo: {
          hasNextPage: boolean;
          endCursor: string | null;
        };
      };
    } | null;
  };
};

function errorStatus(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null || !('status' in error)) return undefined;
  const status = (error as { status?: unknown }).status;
  return typeof status === 'number' ? status : undefined;
}

function labelName(label: IssueLabel): string {
  return typeof label === 'string' ? label : label.name ?? '';
}

async function getIssue(github: GitHubClient, repo: Repo, issueNumber: number): Promise<IssueData> {
  const { data } = await github.rest.issues.get({
    ...repo,
    issue_number: issueNumber,
  });
  return data;
}

async function* paginate<T>(github: GitHubClient, endpoint: unknown, params: unknown): AsyncGenerator<T[]> {
  const pages = github.paginate.iterator(endpoint, params) as AsyncIterable<{ data: T[] }>;
  for await (const { data } of pages) yield data;
}

async function findReservation(github: GitHubClient, repo: Repo, issueNumber: number): Promise<Reservation | undefined> {
  let latest: Reservation | undefined;
  for await (const comments of paginate<IssueCommentData>(github, github.rest.issues.listComments, {
    ...repo,
    issue_number: issueNumber,
    per_page: 100,
  })) {
    for (const comment of comments) {
      if (comment.user?.login !== 'github-actions[bot]') continue;
      const match = RESERVATION_MARKER.exec(comment.body || '');
      const owner = match?.[1];
      if (owner) {
        latest = {
          id: comment.id,
          owner: Number(owner),
        };
      }
    }
  }
  return latest;
}

async function deleteReservation(github: GitHubClient, repo: Repo, reservation: Reservation | undefined): Promise<void> {
  if (!reservation) return;
  try {
    await github.rest.issues.deleteComment({
      ...repo,
      comment_id: reservation.id,
    });
  } catch (error) {
    if (errorStatus(error) !== 404) throw error;
  }
}

async function ensureLabel(github: GitHubClient, repo: Repo, name: string, color: string): Promise<void> {
  try {
    await github.rest.issues.getLabel({ ...repo, name });
  } catch (error) {
    if (errorStatus(error) !== 404) throw error;
    try {
      await github.rest.issues.createLabel({ ...repo, name, color });
    } catch (createError) {
      if (errorStatus(createError) !== 422) throw createError;
    }
  }
}

async function syncClaimLabels(github: GitHubClient, repo: Repo, issueNumber: number, claimed: boolean): Promise<void> {
  const issue = await getIssue(github, repo, issueNumber);
  const labels = issue.labels.map(labelName);
  const wanted = claimed ? CLAIMED_LABEL : UNCLAIMED_LABEL;
  const obsolete = claimed ? UNCLAIMED_LABEL : CLAIMED_LABEL;

  if (!labels.includes(wanted)) {
    await ensureLabel(
      github,
      repo,
      wanted,
      claimed ? 'c5def5' : 'c2e0c6',
    );
    await github.rest.issues.addLabels({
      ...repo,
      issue_number: issueNumber,
      labels: [wanted],
    });
  }

  if (labels.includes(obsolete)) {
    try {
      await github.rest.issues.removeLabel({
        ...repo,
        issue_number: issueNumber,
        name: obsolete,
      });
    } catch (error) {
      if (errorStatus(error) !== 404) throw error;
    }
  }
}

async function countOpenClaims(github: GitHubClient, repo: Repo, user: GitHubUser): Promise<number> {
  const claimedIssues = new Set<number>();
  const filters: Array<{ assignee: string; labels?: string }> = [
    { assignee: user.login },
    { assignee: 'none', labels: CLAIMED_LABEL },
  ];

  for (const filter of filters) {
    for await (const issues of paginate<IssueData>(github, github.rest.issues.listForRepo, {
      ...repo,
      ...filter,
      state: 'open',
      per_page: 100,
    })) {
      for (const issue of issues) {
        if (issue.pull_request) continue;
        if (
          filter.assignee === 'none' &&
          (await findReservation(github, repo, issue.number))?.owner !== user.id
        ) {
          continue;
        }
        claimedIssues.add(issue.number);
        if (claimedIssues.size >= CLAIM_LIMIT) return claimedIssues.size;
      }
    }
  }

  return claimedIssues.size;
}

async function commentOnIssue(github: GitHubClient, repo: Repo, issueNumber: number, body: string): Promise<void> {
  await github.rest.issues.createComment({
    ...repo,
    issue_number: issueNumber,
    body,
    request: { retries: 0 },
  });
}

async function createReservation(github: GitHubClient, repo: Repo, issueNumber: number, user: GitHubUser): Promise<void> {
  await commentOnIssue(
    github,
    repo,
    issueNumber,
    `<!-- vizepress-claim:${user.id} -->\n` +
      `Claimed by @${user.login}. Comment \`/claim\` here to retry assignment or \`/unclaim\` to release the issue.`,
  );
}

async function claimIssue(
  github: GitHubClient,
  repo: Repo,
  issueNumber: number,
  user: GitHubUser,
  options: ClaimOptions = {},
): Promise<'unavailable' | 'already-claimed' | 'taken' | 'limit' | 'claimed'> {
  const issue = await getIssue(github, repo, issueNumber);
  if (issue.pull_request || issue.state !== 'open') return 'unavailable';

  const reservation = await findReservation(github, repo, issueNumber);
  const assigned = issue.assignees.some((person) => person.id === user.id);
  const mine = reservation?.owner === user.id;

  if (assigned || (mine && options.automatic)) {
    await syncClaimLabels(github, repo, issueNumber, true);
    return 'already-claimed';
  }

  if (issue.assignees.length > 0 || (reservation && !mine)) {
    if (options.explicit) {
      await commentOnIssue(github, repo, issueNumber, 'This issue is already claimed.');
    }
    return 'taken';
  }

  if (!mine) {
    const openClaims = await countOpenClaims(github, repo, user);
    if (openClaims >= CLAIM_LIMIT) {
      await commentOnIssue(
        github,
        repo,
        options.feedbackIssueNumber ?? issueNumber,
        `@${user.login}, you've reached the limit of ${CLAIM_LIMIT} open claimed issues. ` +
          'Use `/unclaim` on one before claiming more.',
      );
      return 'limit';
    }
  }

  let assignmentSucceeded = false;
  try {
    const { data: updated } = await github.rest.issues.addAssignees({
      ...repo,
      issue_number: issueNumber,
      assignees: [user.login],
    });
    assignmentSucceeded = updated.assignees.some((person) => person.id === user.id);
  } catch (error) {
    if (errorStatus(error) !== 422) throw error;
  }

  if (assignmentSucceeded) {
    if (mine) await deleteReservation(github, repo, reservation);
  } else if (!mine) {
    await createReservation(github, repo, issueNumber, user);
  }

  await syncClaimLabels(github, repo, issueNumber, true);
  return 'claimed';
}

async function canManageIssues(github: GitHubClient, repo: Repo, user: GitHubUser): Promise<boolean> {
  try {
    const { data } = await github.rest.repos.getCollaboratorPermissionLevel({
      ...repo,
      username: user.login,
    });
    return ['admin', 'maintain', 'write'].includes(data.permission) || data.role_name === 'triage';
  } catch (error) {
    const status = errorStatus(error);
    if (status === 403 || status === 404) return false;
    throw error;
  }
}

async function unclaimIssue(
  github: GitHubClient,
  repo: Repo,
  issueNumber: number,
  user: GitHubUser,
): Promise<'unavailable' | 'not-claimed' | 'unclaimed'> {
  const issue = await getIssue(github, repo, issueNumber);
  if (issue.pull_request) return 'unavailable';

  const reservation = await findReservation(github, repo, issueNumber);
  const assigned = issue.assignees.some((person) => person.id === user.id);
  const mine = reservation?.owner === user.id;
  const manager = !assigned && !mine && await canManageIssues(github, repo, user);

  if (!assigned && !mine && !manager) return 'not-claimed';

  let assignees: string[] = [];
  if (assigned) {
    assignees = [user.login];
  } else if (manager) {
    assignees = issue.assignees.map((person) => person.login);
  }
  if (assignees.length > 0) {
    try {
      await github.rest.issues.removeAssignees({
        ...repo,
        issue_number: issueNumber,
        assignees,
      });
    } catch (error) {
      if (errorStatus(error) !== 422) throw error;
    }
  }
  if (mine || (manager && reservation)) await deleteReservation(github, repo, reservation);

  const updated = await getIssue(github, repo, issueNumber);
  const remainingReservation = await findReservation(github, repo, issueNumber);
  await syncClaimLabels(
    github,
    repo,
    issueNumber,
    updated.assignees.length > 0 || Boolean(remainingReservation),
  );
  return 'unclaimed';
}

async function syncIssueState(github: GitHubClient, repo: Repo, issueNumber: number): Promise<IssueState> {
  const issue = await getIssue(github, repo, issueNumber);
  if (issue.pull_request) return { open: false, claimed: false };

  const reservation = await findReservation(github, repo, issueNumber);
  if (issue.assignees.length > 0 && reservation) {
    await deleteReservation(github, repo, reservation);
  }

  const updated = await getIssue(github, repo, issueNumber);
  const remainingReservation = await findReservation(github, repo, issueNumber);
  const claimed = updated.assignees.length > 0 || Boolean(remainingReservation);
  await syncClaimLabels(github, repo, issueNumber, claimed);
  return { open: updated.state === 'open', claimed };
}

async function* closingIssues(github: GitHubClient, repo: Repo, pullNumber: number): AsyncGenerator<number> {
  let after: string | null = null;
  do {
    const response: ClosingIssuesResponse = await github.graphql<ClosingIssuesResponse>(
      `query($owner: String!, $repo: String!, $number: Int!, $after: String) {
        repository(owner: $owner, name: $repo) {
          pullRequest(number: $number) {
            state
            closingIssuesReferences(first: 100, after: $after) {
              nodes {
                number
                repository { nameWithOwner }
              }
              pageInfo { hasNextPage endCursor }
            }
          }
        }
      }`,
      { ...repo, number: pullNumber, after },
    );

    const repository: ClosingIssuesResponse['repository'] = response.repository;
    const pullRequest: ClosingIssuesResponse['repository']['pullRequest'] = repository.pullRequest;
    if (!pullRequest || pullRequest.state !== 'OPEN') return;
    const nodes = pullRequest.closingIssuesReferences.nodes;
    const pageInfo = pullRequest.closingIssuesReferences.pageInfo;
    for (const issue of nodes) {
      if (issue.repository.nameWithOwner === `${repo.owner}/${repo.repo}`) {
        yield issue.number;
      }
    }
    after = pageInfo.hasNextPage ? pageInfo.endCursor : null;
  } while (after);
}

export async function handleClaims(payload: ClaimsPayload, github: GitHubClient): Promise<ClaimResult> {
  const { action, repository, issue, comment, pull_request: pullRequest } = payload;
  const repo = {
    owner: repository.owner.login,
    repo: repository.name,
  };

  if (pullRequest) {
    if (
      pullRequest.base.ref !== repository.default_branch ||
      pullRequest.user?.type !== 'User'
    ) {
      return {};
    }
    for await (const issueNumber of closingIssues(github, repo, pullRequest.number)) {
      const user = pullRequest.user;
      if (!user) return {};
      const result = await claimIssue(github, repo, issueNumber, user, {
        automatic: true,
        feedbackIssueNumber: pullRequest.number,
      });
      if (result === 'limit') return {};
    }
    return {};
  }

  if (comment) {
    if (!issue || issue.pull_request) return {};
    if (comment.user?.type !== 'User') return {};

    const command = comment.body?.trim() ?? '';
    if (command === '/claim') {
      const user = comment.user;
      if (!user) return {};
      const result = await claimIssue(github, repo, issue.number, user, { explicit: true });
      if (result === 'claimed' || result === 'already-claimed') {
        return { scaffoldIssue: issue.number };
      }
    } else if (command === '/unclaim') {
      const user = comment.user;
      if (!user) return {};
      await unclaimIssue(github, repo, issue.number, user);
    }
    return {};
  }

  if (issue && !issue.pull_request) {
    const current = await syncIssueState(github, repo, issue.number);
    if (action === 'assigned' && current.open && current.claimed) {
      return { scaffoldIssue: issue.number };
    }
  }
  return {};
}
