import { NxCurrencyInputComponent } from '@allianz/ng-aquila/currency-input';
import { NxFormfieldComponent } from '@allianz/ng-aquila/formfield';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';

/**
 * @title Currency input decimals
 */
@Component({
  selector: 'currency-input-decimals-example',
  templateUrl: './currency-input-decimals-example.html',
  styleUrls: ['./currency-input-decimals-example.css'],
  imports: [FormsModule, NxCurrencyInputComponent, NxFormfieldComponent],
})
export class CurrencyInputDecimalsExampleComponent {
  value: number | null = 25000;
}
