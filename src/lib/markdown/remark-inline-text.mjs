// Markdown represents inline HTML tags as siblings of the content they surround.
export function protectedTagAfter(value, protectedTag) {
  const tag = /^<(\/?)(a|code|kbd|pre|script|style|textarea)(?=[\s>])/i.exec(value);
  if (!tag) return protectedTag;
  const name = tag[2].toLowerCase();
  if (tag[1]) return protectedTag === name ? undefined : protectedTag;
  return protectedTag ?? name;
}
