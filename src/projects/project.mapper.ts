import { Project } from './entities/project.entity';

export interface ProjectResponse {
  id: number;
  name: string;
  description: string;
  ownerId: number;
}

export function toProjectResponse(project: Project): ProjectResponse {
  return {
    id: project.id,
    name: project.name,
    description: project.description,
    ownerId: project.ownerId,
  };
}
