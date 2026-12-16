import { NxButtonModule } from '@allianz/ng-aquila/button';
import { NxIconModule } from '@allianz/ng-aquila/icon';
import { NxTooltipModule } from '@allianz/ng-aquila/tooltip';
import { ComponentPortal } from '@angular/cdk/portal';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
  Input,
  QueryList,
  ViewChildren,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { CopyService } from '../core/copy.service';
import { ExampleDescriptor } from '../core/manifest';
import { ComponentExample } from '../doc-viewer/component-example';
import { DocViewerComponent } from '../doc-viewer/doc-viewer.component';
import { LazyExampleOutletComponent } from '../lazy-example-outlet/lazy-example-outlet.component';
import { StackBlitzButton } from '../stack-blitz/stack-blitz-button';
import { ManifestService } from './../service/manifest.service';

interface ExampleConfig {
  hideHeader?: boolean;
  hideStackblitzButton?: boolean;
  privateExample?: boolean;
  /** Shows the example on a stage without toolbar, meant for a showcase at the top of a page. */
  stage?: boolean;
}

let nextFestiveVariant = 0;
let nextSourceId = 0;

@Component({
  selector: 'nxv-example-viewer',
  templateUrl: './example-viewer.component.html',
  styleUrls: ['./example-viewer.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NxButtonModule,
    NxIconModule,
    NxTooltipModule,
    RouterLink,
    StackBlitzButton,
    DocViewerComponent,
    LazyExampleOutletComponent,
  ],
})
export class ExampleViewerComponent {
  protected readonly _festiveVariant = nextFestiveVariant++ % 6;
  protected readonly _sourceId = `nxv-example-source-${nextSourceId++}`;
  private readonly _cdr = inject(ChangeDetectorRef);
  moduleId!: string;
  showSourceCode = false;
  activeType = 'html';
  copied = false;
  private readonly _lineCounts: { [key: string]: number } = {};
  exampleData!: ComponentExample;
  exampleDescriptor!: ExampleDescriptor;
  examplePortal!: ComponentPortal<any>;
  exampleDescriptorTypes = [
    { type: 'html', label: 'html' },
    { type: 'ts', label: 'ts' },
    { type: 'css', label: 'css' },
  ];

  @ViewChildren(DocViewerComponent) docViewers!: QueryList<DocViewerComponent>;

  exampleComponent = null;
  exampleModuleFactory = null;

  @Input() set example(id: string) {
    this._example = id;

    if (this.manifestService.hasExample(id)) {
      this.exampleDescriptor = this.manifestService.getExample(id);
    }
  }

  get example() {
    return this._example;
  }
  _example!: string;

  @Input() config?: ExampleConfig | null;

  constructor(
    readonly manifestService: ManifestService,
    readonly copyService: CopyService,
  ) {}

  toggleSourceView() {
    this.showSourceCode = !this.showSourceCode;
  }

  copySourceCode() {
    const currentContent = this._viewer(this.activeType)?.content;
    this.copied = true;

    setTimeout(() => {
      this.copied = false;
      this._cdr.markForCheck();
    }, 1500);

    this.copyService.copyText(currentContent);
  }

  onSourceLoaded() {
    for (const { type } of this.exampleDescriptorTypes) {
      const content: string | undefined = this._viewer(type)?.content;
      this._lineCounts[type] = content ? content.replace(/\n$/, '').split('\n').length : 0;
    }
    this._cdr.markForCheck();
  }

  protected _lines(type: string) {
    return Array.from({ length: this._lineCounts[type] ?? 0 });
  }

  private _viewer(type: string) {
    return this.docViewers?.find((viewer) => viewer.id === type);
  }

  getExampleSourceUrl(type: string, url: string) {
    const file = url.split('###TYPE###').join(type);
    return file;
  }
}
