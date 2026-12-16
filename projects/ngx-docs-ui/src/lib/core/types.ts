export class DocVersions {
  currentChannel!: string;
  channels!: DocVersionChannel[];
  currentVersion!: string;
}

export class DocVersionChannel {
  name!: string;
  url!: string;
}

export class LogoPath {
  logoWithTitlePath!: string;
  /** Square brand mark shown next to `productName` in the rail. Falls back to `logoWithTitlePath`. */
  logoPath?: string;
  /**
   * Tint `logoPath` with `color` on light surfaces and with white on dark ones.
   * Only for single-colored marks.
   */
  monochrome?: boolean;
  /** Color of a `monochrome` logo on light surfaces. Defaults to the surrounding text color. */
  color?: string;
  productName?: string;
}

export class GithubLinkConfig {
  repoLink!: string;
  logoAltText!: string;
  /** Source link of a component page, `{id}` is replaced by the component id. */
  componentSourceUrl?: string;
}

export interface NxvDocumentationConfig {
  welcomeComponent: any;
  footerComponent: any;
}

export interface NxAnnouncement {
  title: string;
  link?: {
    title: string;
    url: string;
  };
  endTime: Date;
}
