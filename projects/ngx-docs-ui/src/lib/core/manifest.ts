export interface Manifest {
  components: ComponentDescriptor[];
  guides: GuideDescriptor[];
  examples: ExampleDescriptor[];
  api: ApiDescriptor[];
}

export interface ComponentDescriptor {
  id: string;
  examples: object[];
  title: string;
  category: string;
  apiFile: string;
  overviewFile: string;
  slotsFile: string;
  noApi: boolean;
  deprecated: boolean;
  private: boolean;
  a1?: boolean;
  a1Full?: boolean;
  a1Light?: boolean;
  a1Densities?: boolean;
  alias?: string;
  group?: string | string[];
  description?: string;
  /** Design guidelines of the component, from the front matter. */
  guidelines?: string;
  /** Figma file of the component, from the front matter. */
  figma?: string;
}

export interface GuideDescriptor {
  id: string;
  title: string;
  file: string;
  /** Rail section of the guide, from the front matter. `resources` if not set. */
  category?: string;
  /** Position within its section, from the front matter. Guides without one follow sorted by title. */
  order?: number;
}

export interface ApiDescriptor {
  id: string;
  hasSlots?: boolean;
}

export interface ExampleDescriptor {
  id: string;
  module: string;
  title: string;
  url: string;
  types: string[];
}
