// Figma text is pasted into an Angular template, where `<` opens a tag, `{` `}` start
// interpolation and `@` starts block syntax, so "support@allianz" would not compile.
const textEntities: { [char: string]: string } = {
  '<': '&lt;',
  '>': '&gt;',
  '{': '&#123;',
  '}': '&#125;',
  '@': '&#64;',
};

export function escapeText(text: string) {
  return text.replace(/[<>@{}]/g, (char) => textEntities[char]);
}
