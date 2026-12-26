/** A whole number from 0 to 4294967295 that depends on nothing but the text. FNV-1a, with a last stir so that similar texts lead far apart. */
export const hash = (text: string) => {
  let value = 2166136261;

  for (let index = 0; index < text.length; index += 1) {
    value = Math.imul(value ^ text.charCodeAt(index), 16777619);
  }

  value = Math.imul(value ^ (value >>> 15), 2246822507);

  return (value ^ (value >>> 13)) >>> 0;
};
