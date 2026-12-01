// url=<A1_FILE>?node-id=27455-1581
// source=projects/ng-aquila/src/message/message-toast/message-toast.service.ts
// component=NxMessageToastService
/// <reference types="@figma/code-connect/figma-types-no-require" />
import figma from 'figma';

const instance = figma.selectedInstance;

// The code has no headline input. Examples put a bold span and a <br /> in front of the text.
const headline = instance.getBoolean('Headline') ? instance.getString('Headline Text') : undefined;
const text = instance.getString('Message Text');
const showIcon = instance.getBoolean('Icon');
const closable = instance.getBoolean('Closable');
const showActions = instance.getBoolean('Actions');

const [signal] = instance.findLayers(
  (n) => n.type === 'INSTANCE' && n.name.startsWith('Functional Signal Filled Icon Presets'),
  { traverseInstances: true },
);
const context =
  signal?.type === 'INSTANCE'
    ? signal.getEnum('Signal Type', {
        Info: 'info',
        Critical: 'critical',
        Positive: 'positive',
        Warning: 'warning',
      })
    : undefined;

// The toast wraps its content in its own `nx-message`, with `context` and `showContextIcon` coming from the config.
const configParts = [
  `context: ${context ? `'${context}'` : '<signal type>'}`,
  showIcon ? undefined : 'showContextIcon: false',
].filter((part) => !!part);
const config = `, { ${configParts.join(', ')} }`;
// A toast has no close button and no actions in code.
const notes = [
  `<!-- Open it with NxMessageToastService.openFromTemplate(this.toast${config}). -->`,
  context
    ? undefined
    : '<!-- Replace <signal type> with the signal type from Figma ("info", "critical", "positive" or "warning"). It is a variable mode, which Code Connect cannot read. -->',
  closable ? '<!-- A close button on a toast is not available in code yet. -->' : undefined,
  showActions ? '<!-- Actions on a toast are not available in code yet. -->' : undefined,
]
  .filter((note) => !!note)
  .map((note) => `${note}\n`)
  .join('');

export default {
  example: figma.html`${notes}<ng-template #toast>${
    headline
      ? figma.html`
  <span class="nx-font-weight-bold">${headline}</span><br />`
      : ''
  }
  ${text}
</ng-template>`,
  imports: ["import { NxMessageToastService } from '@allianz/ng-aquila/message';"],
  id: 'nx-message-toast',
  metadata: { nestable: true },
};
