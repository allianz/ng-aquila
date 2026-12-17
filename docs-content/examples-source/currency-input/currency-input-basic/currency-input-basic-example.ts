import { NxErrorComponent } from '@allianz/ng-aquila/base';
import {
  NX_CURRENCY_INPUT_PARSE_ERROR,
  NxCurrencyInputComponent,
} from '@allianz/ng-aquila/currency-input';
import {
  NxFormfieldComponent,
  NxFormfieldErrorDirective,
  NxFormfieldHintDirective,
} from '@allianz/ng-aquila/formfield';
import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { form, FormField, min, required } from '@angular/forms/signals';

/**
 * @title Currency input basic example
 */
@Component({
  selector: 'currency-input-basic-example',
  templateUrl: './currency-input-basic-example.html',
  styleUrls: ['./currency-input-basic-example.css'],
  imports: [
    FormField,
    NxCurrencyInputComponent,
    NxFormfieldComponent,
    NxFormfieldErrorDirective,
    NxFormfieldHintDirective,
    NxErrorComponent,
    JsonPipe,
  ],
})
export class CurrencyInputBasicExampleComponent {
  readonly model = signal<{ amount: number | null }>({ amount: null });
  readonly amountForm = form(this.model, (path) => {
    required(path.amount);
    min(path.amount, 100);
  });

  hasError(kind: string): boolean {
    return this.amountForm
      .amount()
      .errors()
      .some((error) => error.kind === kind);
  }

  protected readonly parseError = NX_CURRENCY_INPUT_PARSE_ERROR;
}
