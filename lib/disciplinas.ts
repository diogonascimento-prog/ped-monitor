export const DISCIPLINA_GROUP: Record<string, string> = {
  'CIVIL': 'CIVIL', 'CIVIL/SUPR': 'CIVIL', 'CIVIL/LIC': 'CIVIL/LIC',
  'EMEC': 'EMEC', 'EMEC/SUPR': 'EMEC', 'EMEC/EQUIP': 'EMEC',
  'ELET': 'ELET', 'ELET/EQUIP': 'ELET',
  'QUAL': 'QUAL',
}

export function groupDisciplina(d: string): string {
  return DISCIPLINA_GROUP[d] ?? d
}
