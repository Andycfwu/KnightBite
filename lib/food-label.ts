// Leave mixed-case brand names and the original source identity intact.
export function foodLabel(name: string) {
  if (name !== name.toUpperCase()) return name;
  return name.charAt(0) + name.slice(1).toLowerCase().replace(/\b(bbq|blt|gf|usda)\b/g, word => word.toUpperCase());
}
