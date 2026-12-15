import { Directive } from '@angular/core';

/**
 * @deprecated due to not fulfilling the WCAG accessibility requirements.
 * @deletion-target 23.0.0
 */
@Directive({
  selector: 'table[nxTableCellClip]',
  host: {
    '[style.table-layout]': '"fixed"',
  },
  standalone: true,
})
export class NxTableCellClipDirective {}
