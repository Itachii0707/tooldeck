import type { ComponentType, LazyExoticComponent } from 'react';
import type { LucideIcon } from 'lucide-react';

export type CategoryId =
  | 'images'
  | 'pdf'
  | 'developer'
  | 'data'
  | 'text'
  | 'design'
  | 'security'
  | 'files'
  | 'utilities'
  | 'business'
  | 'social'
  | 'media';

export interface CategoryMeta {
  id: CategoryId;
  colorVar: string;
  icon: LucideIcon;
}

export type TaskGroup = 'organize' | 'optimize' | 'convert' | 'edit';

export interface ToolDefinition {
  id: string;
  category: CategoryId;
  icon: LucideIcon;
  featured?: boolean;
  /** Hides redundant micro-preset cards in clean default browse while preserving search & URLs */
  presetVariant?: boolean;
  /** Mental-model task group used in Operate category views (Organize / Optimize / Convert / Edit) */
  taskGroup?: TaskGroup;
  /** Default English title/summary/description for extended catalog tools */
  title?: string;
  summary?: string;
  description?: string;
  /** Extra bilingual search aliases for instant search across languages */
  keywords: string[];
  accepts?: string[];
  component: LazyExoticComponent<ComponentType<{ toolId?: string }>>;
}
