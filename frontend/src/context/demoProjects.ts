import type { Member, Project } from '../types';

const STORAGE_KEY = 'pratap-demo-projects-v2';
const ENRICHED_KEY = 'pratap-demo-projects-enriched-v1';

const day = (offset: number) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date.toLocaleDateString('en-CA');
};

const seedProjects: Project[] = [
  { _id: 'vishvas', name: 'Vishvas Foundation', description: 'Web dashboard for foundation programs, beneficiaries, and staff.', category: 'Client delivery', department: 'Development', status: 'In Progress', priority: 'High', startDate: day(-40), estimatedCompletionDate: day(-12), owner: { _id: 'demo-delivery', name: 'Govind' }, assignedMembers: [], tags: ['foundation'], progress: 42, documents: [], finalLinks: {}, isLocked: false, archived: false, createdAt: '2026-07-01T08:00:00.000Z', updatedAt: '2026-11-20T08:00:00.000Z' },
  { _id: 'competitor-resort', name: 'Competitor Analysis (Resort)', description: 'Compare resort positioning, pricing, and channels, then name the next sales action.', category: 'Sales research', department: 'Sales', status: 'In Progress', priority: 'Medium', startDate: day(-30), estimatedCompletionDate: day(3), owner: { _id: 'demo-sales-manager', name: 'Satyam Tiwari' }, assignedMembers: [], tags: ['research', 'resort'], progress: 35, documents: [], finalLinks: {}, isLocked: false, archived: false, createdAt: '2026-07-12T08:00:00.000Z', updatedAt: '2026-11-20T08:00:00.000Z' },
  { _id: 'niko', name: 'Niko Salon Chatbot', description: 'Chat for salon enquiries, booking, and handover to a person.', category: 'AI delivery', department: 'Development', status: 'In Progress', priority: 'High', startDate: day(-35), estimatedCompletionDate: day(-6), owner: { _id: 'demo-lead', name: 'Anush MK' }, assignedMembers: [], tags: ['chatbot'], progress: 58, documents: [], finalLinks: {}, isLocked: false, archived: false, createdAt: '2026-07-08T08:00:00.000Z', updatedAt: '2026-11-20T08:00:00.000Z' },
  { _id: 'real-estate', name: 'Real Estate Complete Module', description: 'Listing draft-to-publish and enquiry assignment for the sales owner.', category: 'Product module', department: 'Development', status: 'Blocked', priority: 'Critical', startDate: day(-50), estimatedCompletionDate: day(-3), owner: { _id: 'demo-delivery', name: 'Govind' }, assignedMembers: [], tags: ['real-estate'], progress: 63, documents: [], finalLinks: {}, isLocked: false, archived: false, createdAt: '2026-06-28T08:00:00.000Z', updatedAt: '2026-11-20T08:00:00.000Z' },
  { _id: 'content-engine', name: 'Content Engine', description: 'Weekly content plan and a human approve, revise, or reject step.', category: 'Internal AI', department: 'Marketing', status: 'In Progress', priority: 'High', startDate: day(-28), estimatedCompletionDate: day(5), owner: { _id: 'demo-cio', name: 'Priyanshu Rajbhar' }, assignedMembers: [], tags: ['content', 'ai'], progress: 47, documents: [], finalLinks: {}, isLocked: false, archived: false, createdAt: '2026-07-10T08:00:00.000Z', updatedAt: '2026-11-20T08:00:00.000Z' },
  { _id: 'hermes-brain', name: 'Hermes + Obsidian Brain', description: 'One approved Hermes source syncing into the Obsidian vault.', category: 'Internal AI', department: 'Development', status: 'On Hold', priority: 'High', startDate: day(-25), estimatedCompletionDate: day(18), owner: { _id: 'demo-cio', name: 'Priyanshu Rajbhar' }, assignedMembers: [], tags: ['knowledge', 'automation'], progress: 31, documents: [], finalLinks: {}, isLocked: false, archived: false, createdAt: '2026-07-15T08:00:00.000Z', updatedAt: '2026-11-20T08:00:00.000Z' },
  { _id: 'ai-interviewer', name: 'AI Interviewer Platform', description: 'Interview scores tied to evidence, with a person approving the decision.', category: 'AI platform', department: 'Development', status: 'Review', priority: 'Critical', startDate: day(-45), estimatedCompletionDate: day(-1), owner: { _id: 'demo-lead', name: 'Anush MK' }, assignedMembers: [], tags: ['interview', 'ai'], progress: 54, documents: [], finalLinks: {}, isLocked: false, archived: false, createdAt: '2026-06-24T08:00:00.000Z', updatedAt: '2026-11-20T08:00:00.000Z' },
];

const mergeSeed = (stored: Project[]) => {
  const extras = stored.filter((project) => !seedProjects.some((seed) => seed._id === project._id));
  const known = seedProjects.map((seed) => {
    const current = stored.find((project) => project._id === seed._id);
    return current ? { ...current, ...seed, assignedMembers: current.assignedMembers?.length ? current.assignedMembers : seed.assignedMembers } : seed;
  });
  return [...known, ...extras];
};

const readStored = (): Project[] => {
  if (typeof window === 'undefined') return seedProjects;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null');
    const stored = Array.isArray(parsed) ? parsed as Project[] : [];
    if (window.localStorage.getItem(ENRICHED_KEY) === '1' && stored.length) return stored;
    const next = mergeSeed(stored);
    writeStored(next);
    window.localStorage.setItem(ENRICHED_KEY, '1');
    return next;
  } catch {
    return seedProjects;
  }
};

const writeStored = (projects: Project[]) => {
  if (typeof window !== 'undefined') window.localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
};

export const getDemoProjects = () => readStored();
export const getDemoProject = (id: string) => readStored().find((project) => project._id === id) || null;

export const createDemoProject = (input: {
  id?: string;
  name: string;
  description?: string;
  category?: string;
  department?: string;
  priority?: Project['priority'];
  startDate?: string;
  estimatedCompletionDate?: string;
  status?: string;
  progress?: number;
  owner?: Project['owner'];
  assignedMembers?: Member[];
  tags?: string[];
}) => {
  const now = new Date().toISOString();
  const project: Project = {
    _id: input.id || `demo-project-${Date.now()}`,
    name: input.name,
    description: input.description || 'New project ready for planning.',
    category: input.category || 'Internal systems',
    department: input.department || 'Engineering',
    status: input.status || 'Planning',
    priority: input.priority || 'Medium',
    startDate: input.startDate || now.slice(0, 10),
    estimatedCompletionDate: input.estimatedCompletionDate || null,
    owner: input.owner || { _id: 'demo-ceo', name: 'Vijendra Pratap Singh' },
    assignedMembers: input.assignedMembers || [],
    tags: input.tags || [],
    progress: input.progress || 0,
    documents: [],
    finalLinks: {},
    isLocked: false,
    archived: false,
    createdAt: now,
    updatedAt: now,
  };
  const current = readStored();
  writeStored([project, ...current.filter((item) => item._id !== project._id)]);
  return project;
};
