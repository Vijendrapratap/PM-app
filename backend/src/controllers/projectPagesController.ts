import { Request, Response } from 'express';
import { projectPagesService } from '../services/projectPagesService';
import { asyncHandler } from '../utils/asyncHandler';
import { unauthorized } from '../utils/httpError';
import { param } from '../utils/params';

const actorOf = (req: Request) => {
  if (!req.user) throw unauthorized('Not authorized');
  return req.user;
};

export const listProjectPages = asyncHandler(async (req: Request, res: Response) => {
  res.json(await projectPagesService.list(param(req, 'id'), actorOf(req)));
});

export const createProjectPage = asyncHandler(async (req: Request, res: Response) => {
  res.status(201).json(await projectPagesService.create(param(req, 'id'), req.body || {}, actorOf(req)));
});

export const updateProjectPage = asyncHandler(async (req: Request, res: Response) => {
  res.json(await projectPagesService.update(param(req, 'id'), param(req, 'pageId'), req.body || {}, actorOf(req)));
});

export const reorderProjectPages = asyncHandler(async (req: Request, res: Response) => {
  res.json(await projectPagesService.reorder(param(req, 'id'), req.body?.ids, actorOf(req)));
});

export const archiveProjectPage = asyncHandler(async (req: Request, res: Response) => {
  await projectPagesService.archive(param(req, 'id'), param(req, 'pageId'), actorOf(req));
  res.status(204).send();
});
