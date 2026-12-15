import { NgModule } from '@angular/core';

import { FocusAlwaysVisibleExampleComponent } from './focus-always-visible/focus-always-visible-example';

const EXAMPLES = [FocusAlwaysVisibleExampleComponent];

@NgModule({
  imports: [EXAMPLES],
  exports: [EXAMPLES],
})
export class FocusExamplesModule {
  static components() {
    return {
      'focus-always-visible': FocusAlwaysVisibleExampleComponent,
    };
  }
}
