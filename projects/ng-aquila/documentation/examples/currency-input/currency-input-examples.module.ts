import { NgModule } from '@angular/core';

import { CurrencyInputBasicExampleComponent } from './currency-input-basic/currency-input-basic-example';
import { CurrencyInputDecimalsExampleComponent } from './currency-input-decimals/currency-input-decimals-example';
import { CurrencyInputDefaultOptionsExampleComponent } from './currency-input-default-options/currency-input-default-options-example';
import { CurrencyInputLocaleExampleComponent } from './currency-input-locale/currency-input-locale-example';

const EXAMPLES = [
  CurrencyInputBasicExampleComponent,
  CurrencyInputLocaleExampleComponent,
  CurrencyInputDecimalsExampleComponent,
  CurrencyInputDefaultOptionsExampleComponent,
];

@NgModule({
  imports: [EXAMPLES],
  exports: [EXAMPLES],
})
export class CurrencyInputExamplesModule {
  static components() {
    return {
      'currency-input-basic': CurrencyInputBasicExampleComponent,
      'currency-input-locale': CurrencyInputLocaleExampleComponent,
      'currency-input-decimals': CurrencyInputDecimalsExampleComponent,
      'currency-input-default-options':
        CurrencyInputDefaultOptionsExampleComponent,
    };
  }
}
