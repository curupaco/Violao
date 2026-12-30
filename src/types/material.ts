export type MaterialCategory = 'iniciantes' | 'tecnica' | 'teoria' | 'cifras';

export interface MaterialDefinition {
  id: string;
  order: number;
  title: string;
  author: string;
  category: MaterialCategory;
  pages: number;
  fileSizeLabel: string;
  filePath: string;
  downloadFilename: string;
  description: string;
  topics: string[];
  isScanned?: boolean;
}

export interface MaterialBookmark {
  id: string;
  page: number;
  label: string;
  created_at: string;
}

export interface MaterialProgressRecord {
  material_id: string;
  last_page: number;
  bookmarks: MaterialBookmark[];
  updated_at: string;
}
