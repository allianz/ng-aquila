// url=<A1_FILE>?node-id=70159-47068
// source=projects/ng-aquila/src/file-uploader/file-uploader.component.ts
// component=NxFileUploaderComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import type { InstanceHandle } from 'figma';
import figma from 'figma';

const instance = figma.selectedInstance;

// In element text, `<` opens a tag, `{` `}` start interpolation and `@` starts block syntax.
const textEntities: { [key: string]: string } = {
  '<': '&lt;',
  '>': '&gt;',
  '{': '&#123;',
  '}': '&#125;',
  '@': '&#64;',
};
function escapeText(text: string) {
  return text.replace(/[<>@{}]/g, (char) => textEntities[char]);
}
function findAll(root: InstanceHandle, name: string, traverseInstances = false) {
  return root
    .findLayers((node) => node.type === 'INSTANCE' && node.name === name, { traverseInstances })
    .filter((node): node is InstanceHandle => node.type === 'INSTANCE');
}
function find(root: InstanceHandle | undefined, name: string, traverseInstances = false) {
  return root ? findAll(root, name, traverseInstances)[0] : undefined;
}
// Icons are read by name from their own template, like the plain button does.
function iconName(button: InstanceHandle) {
  const swap = button.getInstanceSwap('Icon Name');
  const name = swap?.type === 'INSTANCE' ? swap.executeTemplate().metadata?.props?.name : undefined;
  return typeof name === 'string' ? name : '…';
}

const withCategories = instance.getString('Categories') === 'True';
const filesUploaded = instance.getString('Files Uploaded') === 'True';
const manualUpload = instance.getBoolean('Manual Upload');
const showMessage = instance.getBoolean('Message');

const labelPart = find(instance, 'Label');
const hintPart = find(instance, 'Hint');
const messagePart = showMessage ? find(instance, 'Contained Message') : undefined;
const hint = hintPart?.getString('Text').trim();
const message = messagePart?.getString('Message Text').trim();

const labelText = escapeText(labelPart?.getString('Text').trim() ?? '');
// The Label renders through its own template, like in the slider.
const label = labelPart
  ? labelPart.hasCodeConnect()
    ? figma.html`${labelPart.executeTemplate().example}`
    : figma.html`<nx-label>${labelText}</nx-label>`
  : '';
const hintLine = hint ? `<span nxFileUploadHint>${escapeText(hint)}</span>` : '';

// The upload and submit buttons need `nxFileUploadButton` / `nxFileUploadTriggerFor`, which the
// button templates cannot add, so they are built from the button's properties.
function buttonContent(button: InstanceHandle | undefined, indent: string) {
  const text = escapeText(button?.getString('Label Text').trim() ?? '…');
  const icon = button?.getBoolean('Icon Start')
    ? `\n${indent}  <nx-icon name="${iconName(button)}" nxIconPositionStart aria-hidden="true"></nx-icon>`
    : '';
  return icon ? `${icon}\n${indent}  ${text}\n${indent}` : text;
}
function containedType(button: InstanceHandle | undefined) {
  return (
    button?.getEnum('Type', { Primary: 'primary', Secondary: 'secondary', Tertiary: 'tertiary' }) ??
    'primary'
  );
}

const dropzone = find(instance, 'File Uploader Dropzone ⚛️');
const dragAndDrop = dropzone?.getString('Drag & Drop') === 'True';
const uploadButton = find(dropzone, 'Contained Button', true);
const submitButton = manualUpload
  ? find(find(instance, 'File Uploader Submit ⚛️'), 'Contained Button', true)
  : undefined;

const categories = withCategories ? findAll(instance, 'File Uploader Category ⚛️', true) : [];
const categoryButtons = categories.map((category) => find(category, 'Plain Button'));
const hasIcon = [...(withCategories ? categoryButtons : [uploadButton]), submitButton].some(
  (button) => button?.getBoolean('Icon Start'),
);

const filesNote = filesUploaded
  ? '\n<!-- nx-file-uploader lists the selected files itself, from its value. -->'
  : '';
const messageLine = message ? `<nx-error>${escapeText(message)}</nx-error>\n` : '';

function singleUploader() {
  const button = `<button nxButton="${containedType(uploadButton)}" type="button" nxFileUploadButton>${buttonContent(uploadButton, dragAndDrop ? '    ' : '  ')}</button>`;
  const upload = dragAndDrop
    ? `<nx-file-uploader-drop-zone>\n    ${button}\n  </nx-file-uploader-drop-zone>`
    : button;
  const submit = submitButton
    ? `\n<button nxButton="${containedType(submitButton)}" type="button" [nxFileUploadTriggerFor]="fileUpload">${buttonContent(submitButton, '')}</button>`
    : '';
  return figma.html`<nx-file-uploader #fileUpload multiple [uploader]="uploader">
  ${label}${hintLine ? `\n  ${hintLine}` : ''}
  ${upload}${messageLine ? `\n  ${messageLine.trimEnd()}` : ''}
</nx-file-uploader>${filesNote}${submit}`;
}

// A valid binding name from the category, for example "Driver Documents" → driverDocumentsUploader.
function uploaderName(category: string) {
  const camel = (category.match(/[a-z][\da-z]*/gi) ?? [])
    .map((word, i) =>
      i === 0 ? word.toLowerCase() : word[0].toUpperCase() + word.slice(1).toLowerCase(),
    )
    .join('');
  return `${camel}Uploader`.replace(/^U/, 'u');
}

const categoryNames = categories.map((category) => {
  const nameLayer = category.findText('Category Name');
  return nameLayer.type === 'TEXT' ? nameLayer.textContent.trim() : '';
});
// Each uploader keeps its own queue, so the bindings must not collide.
const uploaderNames = categoryNames.reduce<string[]>((names, category) => {
  const base = uploaderName(category);
  let name = base;
  for (let i = 2; names.includes(name); i++) {
    name = `${base}${i}`;
  }
  return [...names, name];
}, []);

// Built from the label text: the label template's output cannot take the id `ariaDescribedBy` needs.
const sharedParts = [
  ['file-upload-label', labelPart && `<nx-label id="file-upload-label">${labelText}</nx-label>`],
  [
    'file-upload-hint',
    hint && `<span nxFileUploadHint id="file-upload-hint">${escapeText(hint)}</span>`,
  ],
  [
    'file-upload-error',
    message && `<nx-error id="file-upload-error">${escapeText(message)}</nx-error>`,
  ],
].filter((part): part is [string, string] => !!part[1]);
const describedBy = sharedParts.length
  ? ` ariaDescribedBy="${sharedParts.map(([id]) => id).join(' ')}"`
  : '';

function categoryUploader(category: string, i: number) {
  const name = category ? escapeText(category) : '…';
  return `
<nx-file-uploader multiple [uploader]="${uploaderNames[i]}"${describedBy}>
  <div class="uploader-row">
    ${name}
    <button nxPlainButton type="button" nxFileUploadButton aria-label="Add ${name.replace(/"/g, '&quot;')}">${buttonContent(categoryButtons[i], '    ')}</button>
  </div>
</nx-file-uploader>`;
}

function categoryUploaders() {
  const submit = submitButton
    ? `\n<!-- Call uploadFiles() on each nx-file-uploader -->\n<button nxButton="${containedType(submitButton)}" type="button">${buttonContent(submitButton, '')}</button>`
    : '';
  return figma.html`${sharedParts.map(([, line]) => line).join('\n')}${categoryNames
    .map(categoryUploader)
    .join('')}${filesNote}${submit}`;
}

const missingParts = (
  [
    ['Label', true, labelPart],
    ['Contained Message', showMessage, messagePart],
    ['the submit Contained Button', manualUpload, submitButton],
    ['the upload Contained Button', !withCategories, uploadButton],
    ['File Uploader Category ⚛️', withCategories, categories[0]],
  ] as const
)
  .filter(([, shown, part]) => shown && !part)
  .map(([name]) => name);

const notes = [
  ...(dragAndDrop && !withCategories ? ['The drop zone is documented for the Expert theme'] : []),
  ...(missingParts.length
    ? [`Could not find ${missingParts.join(', ')} in Figma. This snippet may be incomplete.`]
    : []),
]
  .map((note) => `<!-- ${note} -->\n`)
  .join('');

const usesPlainButton = withCategories;
const usesContainedButton = !withCategories || !!submitButton;

export default {
  example: figma.html`${notes}${withCategories ? categoryUploaders() : singleUploader()}`,
  imports: [
    `import { ${[
      'NxFileUploaderComponent',
      'NxFileUploaderButtonDirective',
      ...(hintLine ? ['NxFileUploaderHintDirective'] : []),
      ...(dragAndDrop && !withCategories ? ['NxFileUploaderDropZoneComponent'] : []),
      ...(submitButton && !withCategories ? ['NxFileUploaderTriggerDirective'] : []),
    ].join(', ')} } from '@allianz/ng-aquila/file-uploader';`,
    `import { ${[
      ...(usesContainedButton ? ['NxButtonComponent'] : []),
      ...(usesPlainButton ? ['NxPlainButtonComponent'] : []),
    ].join(', ')} } from '@allianz/ng-aquila/button';`,
    ...(hasIcon ? ["import { NxIconComponent } from '@allianz/ng-aquila/icon';"] : []),
    ...(labelPart || message
      ? [
          `import { ${[
            ...(labelPart ? ['NxLabelComponent'] : []),
            ...(message ? ['NxErrorComponent'] : []),
          ].join(', ')} } from '@allianz/ng-aquila/base';`,
        ]
      : []),
  ],
  id: 'nx-file-uploader',
  metadata: { nestable: false },
};
