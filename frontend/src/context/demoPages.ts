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

const read = (): DemoPage[] => {
  if (typeof window === 'undefined') return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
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
