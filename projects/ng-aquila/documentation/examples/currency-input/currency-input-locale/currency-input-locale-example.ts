import { NxCurrencyInputComponent } from '@allianz/ng-aquila/currency-input';
import { NxFormfieldComponent } from '@allianz/ng-aquila/formfield';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';

/**
 * @title Currency input with different locales
 */
@Component({
  selector: 'currency-input-locale-example',
  templateUrl: './currency-input-locale-example.html',
  styleUrls: ['./currency-input-locale-example.css'],
  imports: [FormsModule, NxCurrencyInputComponent, NxFormfieldComponent],
})
export class CurrencyInputLocaleExampleComponent {
  value: number | null = 1234.56;
}
