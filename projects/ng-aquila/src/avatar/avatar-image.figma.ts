// url=<A1_FILE>?node-id=66410-70714
// source=projects/ng-aquila/src/avatar/avatar.ts
// component=NxAvatarComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import figma from 'figma';

const instance = figma.selectedInstance;

const size = instance.getEnum('Size', { S: 's', M: 'm', L: 'l', XL: 'xl' });
const disabled = instance.getEnum('State', {
  Resting: false,
  Hover: false,
  Active: false,
  Disabled: true,
});

const showIndicator = instance.getBoolean('Indicator');
const [indicatorLayer] = showIndicator
  ? instance.findLayers(
      (node) => node.type === 'INSTANCE' && node.name.startsWith('Indicator Icon'),
      { traverseInstances: true },
    )
  : [];
const indicatorPart = indicatorLayer?.type === 'INSTANCE' ? indicatorLayer : undefined;
// Only the icon comes from the indicator template: the avatar sets the indicator size itself.
const indicatorIcon = indicatorPart?.executeTemplate().metadata?.props?.icon;
const indicator = !showIndicator
  ? ''
  : indicatorPart
    ? figma.html`
  <!-- Set type="warning | positive | info" if the Signal Type variable mode is not Critical. -->
  <nx-indicator nxAvatarIndicator>
    ${typeof indicatorIcon === 'string' ? indicatorIcon : '<!-- The icon name is not available. -->\n    <nx-icon name="…" aria-hidden="true"></nx-icon>'}
  </nx-indicator>`
    : figma.html`
  <!-- Could not find Indicator Icon in Figma. Add <nx-indicator nxAvatarIndicator> with an icon. -->`;

export default {
  example: figma.html`<div nxAvatar size="${size}"${disabled ? ' disabled' : ''}>
  <figure nxFigure="rounded">
    <img src="…" alt="…" />
  </figure>${indicator}
</div>`,
  imports: [
    showIndicator
      ? "import { NxAvatarComponent, NxAvatarIndicatorDirective } from '@allianz/ng-aquila/avatar';"
      : "import { NxAvatarComponent } from '@allianz/ng-aquila/avatar';",
    "import { NxFigureComponent } from '@allianz/ng-aquila/image';",
    ...(showIndicator
      ? [
          "import { NxIconComponent } from '@allianz/ng-aquila/icon';",
          "import { NxIndicatorComponent } from '@allianz/ng-aquila/indicator';",
        ]
      : []),
  ],
  id: 'nx-avatar-image',
  metadata: { nestable: true },
};
