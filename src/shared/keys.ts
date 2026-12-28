export const alphabetRows = ['ABCDEFGHI','JKLMNOPQR','STUVWXYZ'];
export const colours = ['#ea465a','#ffbb33','#33c6de','#ac72e6'];
export type Panel = `spell:${string}` | `echo:${string}`;
export function isPanel(v:unknown): v is Panel {
  return typeof v==='string' && /^(spell:[A-Z]{0,8}|echo:[wp][0-4])$/.test(v);
}
export function isKey(v:unknown): v is string {
  return typeof v==='string' && /^(?:[A-Z0-3]|erase|hear|check)$/.test(v);
}
