export function resolveTheme(choice, systemDark) {
  if (choice === "dark" || choice === "light") return choice;
  return systemDark ? "dark" : "light";
}
