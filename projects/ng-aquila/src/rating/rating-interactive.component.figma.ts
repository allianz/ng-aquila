// url=<A1_FILE>?node-id=20614-36116
// source=projects/ng-aquila/src/rating/rating.component.ts
// component=NxRatingComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import type { InstanceHandle } from 'figma';
import figma from 'figma';

const instance = figma.selectedInstance;

function findPart(parent: InstanceHandle, namePrefix: string, traverseInstances = false) {
  const [found] = parent.findLayers(
    (node) => node.type === 'INSTANCE' && node.name.startsWith(namePrefix),
    { traverseInstances },
  );
  return found?.type === 'INSTANCE' ? (found as InstanceHandle) : undefined;
}
function escape(text: string) {
  return text.replace(/"/g, '&quot;');
}
// Text in an Angular template must not start interpolation, block syntax or a tag.
const textEntities: { [key: string]: string } = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '@': '&#64;',
  '{': '&#123;',
  '}': '&#125;',
};
function escapeText(text: string) {
  return text.replace(/[&<>@{}]/g, (char) => textEntities[char]);
}

// The code default is size "l", which Figma does not have, so the size is always written.
const size = instance.getEnum('Size', { S: 's', M: 'm' });
// Resting Signal is the error state, which the forms API sets.
const state = instance.getEnum('State', {
  Resting: undefined,
  'Resting Signal': 'signal',
  Disabled: 'disabled',
});

const showLabel = instance.getBoolean('Label');
const showHint = instance.getBoolean('Hint');
const showMessage = state === 'signal' && instance.getBoolean('Message');
const labelPart = showLabel ? findPart(instance, 'Label') : undefined;
const hintPart = showHint ? findPart(instance, 'Hint') : undefined;
const messagePart = showMessage ? findPart(instance, 'Plain Message') : undefined;
const group = findPart(instance, 'Rating Star Interactive Group');

const label = labelPart?.getString('Text').trim();
const hint = hintPart?.getString('Text').trim();
const value = Number(group?.getString('Rating'));
const rangeLabels = instance.getBoolean('Range Labels');
const message = messagePart?.getString('Text').trim();
const signalIcon = messagePart
  ? findPart(messagePart, 'Functional Signal Filled Icon Presets', true)
  : undefined;
const critical = signalIcon?.getEnum('Signal Type', {
  Critical: true,
  Positive: false,
  Warning: false,
  Info: false,
});

const missingParts = [
  ['Label', showLabel, labelPart],
  ['Hint', showHint, hintPart],
  ['Plain Message', showMessage, messagePart],
  ['Rating Star Interactive Group', true, group],
]
  .filter(([, shown, part]) => shown && !part)
  .map(([name]) => name);
const notes = [
  ...(missingParts.length
    ? [`Could not find ${missingParts.join(', ')} in Figma. This snippet may be incomplete.`]
    : []),
  // The nested label template cannot see the Hint layer, and in code the hint is an input of `nx-label`.
  ...(showHint
    ? [
        `${labelPart ? 'Add' : 'Add an nx-label with'} hint="${escape(hint ?? '…')}" ${
          labelPart ? 'to the nx-label below' : 'to show the hint'
        }.`,
      ]
    : []),
  ...(state === 'signal'
    ? [
        'The error state comes from the Angular forms API. It shows when the control is invalid and touched or the form is submitted.',
      ]
    : []),
  ...(showMessage && critical === undefined
    ? [
        'The signal type of the message is not available. Use nx-error for an error, nx-message for the other types.',
      ]
    : []),
]
  .map((note) => `<!-- ${note} -->\n`)
  .join('');

const attributes = `${size ? ` size="${size}"` : ''}${value > 0 ? ` value="${value}"` : ''}${
  rangeLabels
    ? ` startLabel="${escape(instance.getString('Range Label Start Text'))}" endLabel="${escape(
        instance.getString('Range Label End Text'),
      )}"`
    : ''
}${
  label !== undefined
    ? ` ariaRatingGroupLabel="${escape(label)}"`
    : ' ariaRatingGroupLabel="Add an aria label of the rating"'
}${state === 'disabled' ? ' disabled' : ''}`;

// The error slot only takes `nx-error`, so a message of another type goes after the rating.
const error =
  showMessage && message !== undefined && critical !== false
    ? figma.html`
  <nx-error>${message ? escapeText(message) : '…'}</nx-error>`
    : '';
const otherMessage =
  showMessage && messagePart && critical === false ? messagePart.executeTemplate().example : '';

// `nx-rating` has no label slot, so the label template renders in front of it.
const labelExample = labelPart ? figma.html`${labelPart.executeTemplate().example}\n` : '';

const rating = error
  ? figma.html`<nx-rating${attributes}>${error}
</nx-rating>`
  : figma.html`<nx-rating${attributes}></nx-rating>`;

// The nested label and message templates bring their own imports, so only the parts written here are imported.
export default {
  example: figma.html`${notes}${labelExample}${rating}${otherMessage ? figma.html`\n${otherMessage}` : ''}`,
  imports: [
    "import { NxRatingComponent } from '@allianz/ng-aquila/rating';",
    ...(error ? ["import { NxErrorComponent } from '@allianz/ng-aquila/base';"] : []),
  ],
  id: 'nx-rating-interactive',
  metadata: { nestable: true },
};
