// Notification titles are written by the server, some of them in Title Case
// and with decoration. Show them the way the rest of the app writes headings.
export const tidyTitle = (title) => {
  const text = String(title || "")
    .replace(/\p{Extended_Pictographic}|\uFE0F/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/!+$/, "");
  const words = text.split(" ");
  const isTitleCase = words.length > 1 && words.every((word) => /^[A-Z]/.test(word));
  if (!isTitleCase) return text;
  return words
    .map((word, index) => (index === 0 || /^[A-Z0-9]+$/.test(word) ? word : word.toLowerCase()))
    .join(" ");
};
