export interface Category {
  name: string;
}

export const CATEGORIES: Category[] = [
  { name: "Technology" },
  { name: "Philosophy" },
  { name: "Culture" },
  { name: "Science" },
  { name: "Politics" },
  { name: "Personal" },
];

export const CATEGORY_NAMES = CATEGORIES.map((c) => c.name);

export function getCategoryByName(name: string): Category | undefined {
  return CATEGORIES.find((c) => c.name === name);
}
