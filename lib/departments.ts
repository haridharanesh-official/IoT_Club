export const maxDepartmentLength = 120

export const departmentSuggestions = [
  ["Agricultural Engineering","AG"],
  ["Artificial Intelligence and Data Science","AI & DS","AIDS","AI DS","AI and DS"],
  ["Artificial Intelligence and Machine Learning","AI & ML","AIML","AI ML","AI and ML"],
  ["Biomedical Engineering","BME"],
  ["Biotechnology","BT"],
  ["Civil Engineering","CIVIL"],
  ["Computer Science and Engineering","CSE"],
  ["Computer Science and Engineering – Cyber Security","CSE Cyber Security","CSE Cybersecurity","Cyber Security","Cybersecurity"],
  ["Electrical and Electronics Engineering","EEE"],
  ["Electronics and Communication Engineering","ECE"],
  ["Electronics Engineering – VLSI Design and Technology","VLSI"],
  ["Food Technology","FT"],
  ["Information Technology","IT"],
  ["Mechanical Engineering","MECH"],
] as const

export function normalizeDepartment(value: string) {
  const cleaned = value.trim().replace(/\s+/g, ' ')
  if (!cleaned || [...cleaned].length > maxDepartmentLength || /\p{Cc}/u.test(cleaned)) return null
  const match = departmentSuggestions.find(([, ...aliases]) =>
    aliases.some((alias) => alias.toLowerCase() === cleaned.toLowerCase()))
  return match?.[0] ?? cleaned
}
