import { randomUUID } from 'node:crypto';
import { agentWorkflowRepository } from '../repositories/agentWorkflowRepository';
import { activityLogRepository } from '../repositories/activityLogRepository';
import { projectRepository } from '../repositories/projectRepository';
import { canViewProject, type PolicyActor } from '../policies/accessPolicy';
import { badRequest, forbidden, notFound } from '../utils/httpError';
import { canApproveAgentWork } from '../utils/roles';
import { PAGE_TYPE_PREFIX, pageContent, pagesFromDocuments, readPage, normalizePageInput, type ProjectPage } from './projectPages';

type Actor = PolicyActor;

const resourceOf = (project: any) => ({
  organizationId: project.organization_id,
  departmentId: project.department_id,
  ownerUserId: project.owner_id,
  members: (project.project_members || []).map((membership: any) => ({
    userId: membership.user?.id,
    projectRole: membership.project_role,
    permissions: membership.permissions_json,
  })),
});

const loadProject = async (projectId: string, actor: Actor) => {
  const project = await projectRepository.findById(projectId);
  if (!project) throw notFound('Project not found');
  if (!canViewProject(actor, resourceOf(project))) throw forbidden('This project is not assigned to you');
  return project;
};

const assertEdit = (actor: Actor) => {
  if (!canApproveAgentWork(actor.role)) throw forbidden('Only a Project Manager, Lead, or Super Admin can edit project docs');
};

const latestVersion = (document: any) => [...(document.versions || [])].sort((left: any, right: any) => right.version - left.version)[0];

const listRaw = async (projectId: string) => pagesFromDocuments((await agentWorkflowRepository.listWorkspace(projectId)).documents);

const writePage = (input: { title?: unknown; body?: unknown; scope?: unknown; outOfScope?: unknown }) => {
  const normalized = normalizePageInput(input);
  if ('error' in normalized) throw badRequest(normalized.error);
  return normalized.value;
};

export const projectPagesService = {
  async list(projectId: string, actor: Actor): Promise<ProjectPage[]> {
    await loadProject(projectId, actor);
    return listRaw(projectId);
  },

  async create(projectId: string, input: { title?: unknown; body?: unknown; scope?: unknown; outOfScope?: unknown }, actor: Actor): Promise<ProjectPage> {
    const project = await loadProject(projectId, actor);
    assertEdit(actor);
    const page = writePage(input);
    const position = (await listRaw(projectId)).reduce((max, item) => Math.max(max, item.position), 0) + 1;
    const document = await agentWorkflowRepository.findOrCreateDocument(projectId, `${PAGE_TYPE_PREFIX}${randomUUID()}`, page.title, actor.id);
    const version = await agentWorkflowRepository.nextDocumentVersion(document.id);
    await agentWorkflowRepository.createDocumentVersion({
      document_id: document.id,
      version,
      content: page.body,
      structured_content: pageContent({ ...page, position }),
      created_by: actor.id,
      sources_json: [{ type: 'PROJECT', id: projectId }],
      generated_by_agent: false,
    });
    await activityLogRepository.create({
      action: 'Project Page Added', user_id: actor.id, project_id: projectId,
      details: `“${page.title}” was added to ${project.name}.`,
    });
    const created = (await listRaw(projectId)).find((item) => item._id === document.id);
    if (!created) throw notFound('Project page not found');
    return created;
  },

  async update(projectId: string, pageId: string, input: { title?: unknown; body?: unknown; scope?: unknown; outOfScope?: unknown }, actor: Actor): Promise<ProjectPage> {
    const project = await loadProject(projectId, actor);
    assertEdit(actor);
    const document = await agentWorkflowRepository.findDocumentById(pageId);
    const current = document && document.project_id === projectId ? readPage(document) : null;
    if (!document || !current) throw notFound('Project page not found');
    const version = latestVersion(document);
    if (!version || version.status === 'Approved') throw badRequest('This page is locked');
    const page = writePage(input);
    const saved = await agentWorkflowRepository.savePageVersion(version.id, page.body, pageContent({ ...page, position: current.position }));
    if (!saved) throw badRequest('This page is locked');
    await agentWorkflowRepository.renameDocument(document.id, page.title);
    await activityLogRepository.create({
      action: 'Project Page Updated', user_id: actor.id, project_id: projectId,
      details: `“${page.title}” was updated on ${project.name}.`,
    });
    const updated = readPage(await agentWorkflowRepository.findDocumentById(pageId));
    if (!updated) throw notFound('Project page not found');
    return updated;
  },

  async reorder(projectId: string, ids: unknown, actor: Actor): Promise<ProjectPage[]> {
    await loadProject(projectId, actor);
    assertEdit(actor);
    if (!Array.isArray(ids) || ids.some((id) => typeof id !== 'string')) throw badRequest('Page order is out of date');
    const pages = await listRaw(projectId);
    const known = new Set(pages.map((page) => page._id));
    if (ids.length !== pages.length || ids.some((id) => !known.has(id))) throw badRequest('Page order is out of date');
    for (const [index, id] of ids.entries()) {
      const document = await agentWorkflowRepository.findDocumentById(id);
      const page = document ? readPage(document) : null;
      const version = document ? latestVersion(document) : null;
      if (!page || !version) throw notFound('Project page not found');
      const saved = await agentWorkflowRepository.savePageVersion(version.id, page.body, pageContent({ ...page, position: index + 1 }));
      if (!saved) throw badRequest('This page is locked');
    }
    return listRaw(projectId);
  },

  async archive(projectId: string, pageId: string, actor: Actor): Promise<void> {
    const project = await loadProject(projectId, actor);
    assertEdit(actor);
    const document = await agentWorkflowRepository.findDocumentById(pageId);
    const page = document && document.project_id === projectId ? readPage(document) : null;
    if (!page) throw notFound('Project page not found');
    await agentWorkflowRepository.archiveDocument(pageId);
    await activityLogRepository.create({
      action: 'Project Page Removed', user_id: actor.id, project_id: projectId,
      details: `“${page.title}” was removed from ${project.name}.`,
    });
  },
};
