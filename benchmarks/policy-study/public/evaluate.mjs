export function evaluate(rules, input) {
  const labels = new Set()
  for (const {label, when} of rules) {
    if (Object.entries(when).every(([key, allowed]) => {
      const value = input[key]
      return Number.isInteger(value)
        ? allowed[0] <= value && value <= allowed[1]
        : allowed.includes(value)
    })) labels.add(label)
  }
  return [...labels]
}
