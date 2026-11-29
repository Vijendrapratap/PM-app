export const PAGE_TYPE_PREFIX = 'PAGE:';

export interface ProjectPage {
  _id: string;
  projectId: string;
  title: string;
  body: string;
  scope: string;
  outOfScope: string;
  position: number;
  updatedAt: string;
}

export interface PageWrite {
  title: string;
  body: string;
  scope: string;
  outOfScope: string;
}

const clip = (value: unknown, max: number) => String(value ?? '').trim().slice(0, max);

export const normalizePageInput = (input: { title?: unknown; body?: unknown; scope?: unknown; outOfScope?: unknown }): { error: string } | { value: PageWrite } => {
  const title = clip(input.title, 160);
  if (!title) return { error: 'Add a page title' };
  return {
    value: {
      title,
      body: clip(input.body, 20000),
      scope: clip(input.scope, 2000),
      outOfScope: clip(input.outOfScope, 2000),
    },
  };
};

export const readPage = (document: any): ProjectPage | null => {
  if (!String(document?.document_type || '').startsWith(PAGE_TYPE_PREFIX) || document.archived_at) return null;
  const version = [...(document.versions || [])].sort((left: any, right: any) => right.version - left.version)[0];
  const structured = version?.structured_content || {};
  return {
    _id: document.id,
    projectId: document.project_id,
    title: document.title || 'Untitled',
    body: version?.content || '',
    scope: typeof structured.scope === 'string' ? structured.scope : '',
    outOfScope: typeof structured.outOfScope === 'string' ? structured.outOfScope : '',
    position: Number.isFinite(Number(structured.position)) ? Number(structured.position) : 0,
    updatedAt: version?.updated_at || document.updated_at,
  };
};

export const pagesFromDocuments = (documents: any[]): ProjectPage[] => documents
  .map(readPage)
  .filter((page): page is ProjectPage => Boolean(page))
  .sort((left, right) => left.position - right.position || left.title.localeCompare(right.title));

export const pageContent = (page: Pick<ProjectPage, 'scope' | 'outOfScope' | 'position'>) => ({
  kind: 'page',
  scope: page.scope,
  outOfScope: page.outOfScope,
  position: page.position,
});
