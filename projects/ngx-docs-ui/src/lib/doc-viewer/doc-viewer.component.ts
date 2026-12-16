import { HttpClient } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  inject,
  Input,
  Output,
} from '@angular/core';

import { CopyService } from '../core/copy.service';
import { NxvVersionHashService } from '../core/version-hash';

const COPY_ICON =
  '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>';

const LANGUAGE_LABELS: Record<string, string> = {
  bash: 'terminal',
  console: 'terminal',
  sh: 'terminal',
  shell: 'terminal',
  typescript: 'ts',
};

@Component({
  selector: 'nxv-doc-viewer',
  template: 'Loading document...',
  styleUrls: ['./doc-viewer.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
})
export class DocViewerComponent {
  private readonly _hashService = inject(NxvVersionHashService);
  private readonly _copyService = inject(CopyService);
  @Input() set fileUrl(url: string) {
    this._fetchDocument(url);
  }

  private _loadedContent: any;

  @Output() readonly contentLoaded = new EventEmitter<any>();

  constructor(
    private readonly _http: HttpClient,
    private readonly _elementRef: ElementRef,
  ) {
    // one listener for the copy buttons of all code blocks, they are plain DOM from the markdown
    this._elementRef.nativeElement.addEventListener('click', (event: MouseEvent) => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>(
        '.nxv-code-block__copy',
      );
      const code = button?.closest('.nxv-code-block')?.querySelector('code');
      if (button && code) {
        this._copyService.copyText(code.textContent ?? '');
        button.setAttribute('aria-label', 'Copied');
        setTimeout(() => button.setAttribute('aria-label', 'Copy code'), 1500);
      }
    });
  }

  get content() {
    return this._loadedContent;
  }

  get id() {
    return this._elementRef.nativeElement.id;
  }

  private _fetchDocument(url: string) {
    const versionedUrl = this._hashService.appendVersion(url);
    this._http.get(versionedUrl, { responseType: 'text' }).subscribe(
      (document) => this.updateContent(document),
      (error) => this.handleError(url, error),
    );
  }

  updateContent(content: string) {
    if (content) {
      this._elementRef.nativeElement.innerHTML = content;
      this._enhanceCodeBlocks();
    } else {
      const codeType = this.id ? this.id : 'code';
      this._elementRef.nativeElement.innerHTML = `<span class="hljs-comment">/** no ${codeType} available for this example. */</span>`;
    }
    this._loadedContent = this._elementRef.nativeElement.textContent;
    this.contentLoaded.emit();
  }

  /** Turns the markdown code blocks into consoles with a language label and a copy button. */
  private _enhanceCodeBlocks() {
    const blocks: NodeListOf<HTMLPreElement> =
      this._elementRef.nativeElement.querySelectorAll('pre');
    blocks.forEach((pre) => {
      const code = pre.querySelector(':scope > code');
      if (!code) {
        return;
      }
      const language = /language-([\w-]+)/.exec(code.className)?.[1] ?? '';
      const label = LANGUAGE_LABELS[language] ?? language;

      const bar = document.createElement('div');
      bar.className = 'nxv-code-block__bar';
      const languageLabel = document.createElement('span');
      languageLabel.className = 'nxv-code-block__language';
      languageLabel.textContent = label;
      const copyButton = document.createElement('button');
      copyButton.type = 'button';
      copyButton.className = 'nxv-code-block__copy';
      copyButton.setAttribute('aria-label', 'Copy code');
      copyButton.innerHTML = COPY_ICON;
      bar.append(languageLabel, copyButton);

      pre.classList.add('nxv-code-block');
      pre.prepend(bar);
    });
  }

  handleError(url: string, error: any) {
    console.log('error', url, error);
  }
}
