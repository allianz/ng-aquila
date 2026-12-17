import { NxCurrencyInputComponent } from '@allianz/ng-aquila/currency-input';
import { NxFormfieldComponent } from '@allianz/ng-aquila/formfield';
import { NxPriceComponent } from '@allianz/ng-aquila/price';
import {
  NxRadioToggleButtonComponent,
  NxRadioToggleComponent,
} from '@allianz/ng-aquila/radio-toggle';
import { NX_CURRENCY_DEFAULT_OPTIONS } from '@allianz/ng-aquila/utils';
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

/**
 * @title Currency input default currency with runtime locale and currency
 */
@Component({
  selector: 'currency-input-default-options-example',
  templateUrl: './currency-input-default-options-example.html',
  styleUrls: ['./currency-input-default-options-example.css'],
  imports: [
    FormsModule,
    NxCurrencyInputComponent,
    NxFormfieldComponent,
    NxPriceComponent,
    NxRadioToggleComponent,
    NxRadioToggleButtonComponent,
  ],
  providers: [
    { provide: NX_CURRENCY_DEFAULT_OPTIONS, useValue: { currency: 'EUR' } },
  ],
})
export class CurrencyInputDefaultOptionsExampleComponent {
  readonly locale = signal('de-DE');
  readonly currency = signal('');
  value: number | null = 1234.56;
}
