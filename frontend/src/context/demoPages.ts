export interface DemoPage {
  _id: string;
  projectId: string;
  title: string;
  body: string;
  scope: string;
  outOfScope: string;
  position: number;
  updatedAt: string;
}

export interface DemoPageInput {
  title: string;
  body: string;
  scope: string;
  outOfScope: string;
}

const STORAGE_KEY = 'pratap-demo-pages-v1';
const SEEDED_KEY = 'pratap-demo-pages-seeded-v1';
const updatedAt = '2026-11-20T08:00:00.000Z';

const page = (id: string, projectId: string, position: number, title: string, scope: string, outOfScope: string, body: string): DemoPage => ({
  _id: id, projectId, position, title, scope, outOfScope, body, updatedAt,
});

const seedPages: DemoPage[] = [
  page('vishvas-dashboard', 'vishvas', 1, 'Beneficiary dashboard', 'A web dashboard for programs, beneficiaries, and foundation staff.', 'A native mobile app or a new payments provider.', 'Govind owns the next review. Checkout stays on the current provider.'),
  page('vishvas-reporting', 'vishvas', 2, 'Program reporting', 'Weekly program numbers the foundation can export.', 'A finance or grant-accounting system.', 'Saransh checks the mobile layout before the review.'),
  page('resort-comparison', 'competitor-resort', 1, 'Resort comparison', 'Positioning, pricing, channels, and guest experience against named resorts.', 'A new booking product.', 'Sunny is comparing. Satyam owns the commercial read.'),
  page('resort-summary', 'competitor-resort', 2, 'Opportunity summary', 'The decisions and the next sales action from the research.', 'A full market-sizing study.', 'Govind receives the summary for the commercial review.'),
  page('niko-booking', 'niko', 1, 'Booking conversation', 'Enquiry, booking intent, and confirmation in chat.', 'In-salon point of sale or taking payment.', 'Devesh is on the booking path. Anush reviews it.'),
  page('niko-handover', 'niko', 2, 'Human handover', 'A fallback that reaches a person when the bot is unsure.', 'Replacing the front desk.', 'Disha tests unclear enquiries and the handover reply.'),
  page('estate-assignment', 'real-estate', 1, 'Enquiry assignment', 'A new property enquiry routed to the right sales owner.', 'A replacement CRM.', 'Blocked until Govind confirms the assignment rule.'),
  page('estate-listing', 'real-estate', 2, 'Listing approval', 'Draft, review, and publish for a property listing.', 'A public property portal.', 'Saransh has the workflow in review.'),
  page('content-plan', 'content-engine', 1, 'Weekly content plan', 'Topics, formats, channels, and the person who approves each one.', 'Publishing with no human approval.', 'Priyanshu drafts the plan. Govind approves it.'),
  page('content-review', 'content-engine', 2, 'Draft review', 'Approve, revise, or reject a batch, with a reason.', 'A new visual design system.', 'Return any draft that misses its channel.'),
  page('hermes-rules', 'hermes-brain', 1, 'Ingestion rules', 'What Hermes may write, and how each Obsidian source stays traceable.', 'An open write into the whole vault.', 'Priyanshu writes the rule. Anush reviews it. Work is on hold until that rule is signed.'),
  page('hermes-sync', 'hermes-brain', 2, 'First sync path', 'One approved source syncing into the vault.', 'Every Hermes automation.', 'Devesh builds the path after the rule is signed.'),
  page('interview-scoring', 'ai-interviewer', 1, 'Scoring workflow', 'Scores tied to review evidence, then a human decision.', 'An unsupervised hire or reject.', 'The rubric approver is still open. Anush owns the proposal.'),
  page('interview-permissions', 'ai-interviewer', 2, 'Review permissions', 'Reviewers see and approve only the interviews assigned to them.', 'A company-wide HR suite.', 'Disha is checking the permission cases.'),
];

const readStored = (): DemoPage[] => {
  if (typeof window === 'undefined') return seedPages;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const read = (): DemoPage[] => {
  const stored = readStored();
  if (typeof window === 'undefined') return seedPages;
  if (window.localStorage.getItem(SEEDED_KEY) === '1') return stored;
  const ids = new Set(stored.map((item) => item._id));
  const merged = [...stored, ...seedPages.filter((item) => !ids.has(item._id))];
  write(merged);
  window.localStorage.setItem(SEEDED_KEY, '1');
  return merged;
};

const write = (pages: DemoPage[]) => {
  if (typeof window !== 'undefined') window.localStorage.setItem(STORAGE_KEY, JSON.stringify(pages));
};

const sorted = (pages: DemoPage[]) => [...pages].sort((left, right) => left.position - right.position || left.title.localeCompare(right.title));

export const listDemoPages = (projectId: string) => sorted(read().filter((page) => page.projectId === projectId));

export const createDemoPage = (projectId: string, input: DemoPageInput) => {
  const pages = read();
  const position = pages.filter((page) => page.projectId === projectId).reduce((max, page) => Math.max(max, page.position), 0) + 1;
  const page: DemoPage = {
    _id: `page-${Date.now()}`,
    projectId,
    title: input.title.trim(),
    body: input.body.trim(),
    scope: input.scope.trim(),
    outOfScope: input.outOfScope.trim(),
    position,
    updatedAt: new Date().toISOString(),
  };
  write([...pages, page]);
  return page;
};

export const updateDemoPage = (projectId: string, pageId: string, input: DemoPageInput) => {
  const now = new Date().toISOString();
  let updated: DemoPage | null = null;
  const pages = read().map((page) => {
    if (page.projectId !== projectId || page._id !== pageId) return page;
    updated = { ...page, title: input.title.trim(), body: input.body.trim(), scope: input.scope.trim(), outOfScope: input.outOfScope.trim(), updatedAt: now };
    return updated;
  });
  write(pages);
  if (!updated) throw new Error('Project page not found');
  return updated;
};

export const reorderDemoPages = (projectId: string, ids: string[]) => {
  const pages = read().map((page) => {
    if (page.projectId !== projectId) return page;
    const index = ids.indexOf(page._id);
    return index === -1 ? page : { ...page, position: index + 1 };
  });
  write(pages);
  return listDemoPages(projectId);
};

export const removeDemoPage = (projectId: string, pageId: string) => {
  write(read().filter((page) => !(page.projectId === projectId && page._id === pageId)));
};
