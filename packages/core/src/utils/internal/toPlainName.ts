/** `CustomerSchema` is called `customer`. */
export const toPlainName = (name: string) => {
  const short = name.replace(/Schema$/, "");

  return short.charAt(0).toLowerCase() + short.slice(1);
};
