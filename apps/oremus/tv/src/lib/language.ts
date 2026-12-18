/** Marks words with their language, so a screen reader says them as Latin or Irish: on a phone and in a browser. */
export const inLanguage = (language: string) => ({ accessibilityLanguage: language, lang: language });
