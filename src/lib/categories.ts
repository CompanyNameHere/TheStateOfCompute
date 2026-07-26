export interface Category {
  name: string;
  bgLight: string;
  borderLight: string;
  textLight: string;
  bgDark: string;
  borderDark: string;
  textDark: string;
}

export const CATEGORIES: Category[] = [
  {
    name: "Technology",
    bgLight: "#E8EEF2", borderLight: "#A6BBC9", textLight: "#3F6379",
    bgDark:  "#141A1E", borderDark:  "#45627A", textDark:  "#8AADC0",
  },
  {
    name: "Philosophy",
    bgLight: "#EEEBF5", borderLight: "#BDB4D0", textLight: "#4F4668",
    bgDark:  "#16141D", borderDark:  "#655E98", textDark:  "#AEA5D0",
  },
  {
    name: "Culture",
    bgLight: "#F2EDE5", borderLight: "#C9AE92", textLight: "#6B5233",
    bgDark:  "#1A1611", borderDark:  "#876346", textDark:  "#BF9C70",
  },
  {
    name: "Science",
    bgLight: "#EAF0EC", borderLight: "#99BFA6", textLight: "#376B48",
    bgDark:  "#121A15", borderDark:  "#477055", textDark:  "#8BBEA0",
  },
  {
    name: "Politics",
    bgLight: "#F0E9E9", borderLight: "#C4A5A5", textLight: "#6B3838",
    bgDark:  "#1A1211", borderDark:  "#874848", textDark:  "#BF9595",
  },
  {
    name: "Personal",
    bgLight: "#EFECE4", borderLight: "#BCB3A1", textLight: "#5C5442",
    bgDark:  "#181611", borderDark:  "#6E6353", textDark:  "#AFA68C",
  },
];

export const CATEGORY_NAMES = CATEGORIES.map((c) => c.name);

export function getCategoryByName(name: string): Category | undefined {
  return CATEGORIES.find((c) => c.name === name);
}

export const DEFAULT_CATEGORY = CATEGORIES[0];
