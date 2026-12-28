export type Pair = [string, string];
export interface Deep { pat?: Pair[]; mix?: string[][]; pp?: string[]; quiz?: Quiz; note?: string }
export interface Quiz { q: string; c: string[]; a: number; why: string; ko?: string; x?: string[] }
export interface Word { w: string; m: Pair[]; t: string; lv: number; ipa: string; f: string[]; co: Pair[]; ex: string[][]; syn?: string[]; ant?: string[]; fam?: Pair[]; src: string; chk: number; rv?: string; lo?: 1; d?: Deep }
export interface Q {
  id: string; t: string; lv?: number; g?: string; q: string; c: string[]; a: number; x: string[]; why: string; ko?: string; qko?: string; cko?: string[];
  pt?: string; aim?: string; st?: string; tip?: string; w?: string[]; v?: Quiz; ev?: (number | [number, number | string])[]; pp?: Pair; trap?: string; rv?: string; ex?: number;
}
export interface Doc { kind: string; head?: Pair[]; s: string[][]; table?: { cols: string[]; rows: string[][] }; }
export interface PSet { id: string; kind?: string; set?: string; lv: number; title: string; head?: Pair[]; s?: string[][]; docs?: Doc[]; qs: Q[]; flow?: string; w?: string[]; ex?: number }
export interface LcItem { id: string; part: 1 | 2 | 3 | 4; kind?: string; lv?: number; title?: string; sp?: Record<string, string>; s?: string[][]; graphic?: { title: string; cols: string[]; rows: string[][] }; qs?: Q[]; say: [string, string, number][];
  img?: string; alt?: string; credit?: string; t: string; q: string; c: string[]; a: number; x: string[]; why: string; qko?: string; cko?: string[]; trap?: string; w?: string[]; rv?: string; ex?: number }
export interface Unit { id: string; cat: string; title: string; level: number; rel: string[]; easy: string; def: string; formula: string[]; st: { st: string; ko: string; note?: string }[]; basic: Pair[]; real: Pair[]; cmp: string[][]; miss: string[][]; asked: string[]; steps: string[]; look: { q: string; dir: 'before' | 'after' | 'both'; key: string[]; why: string }; cards: Pair[]; sum: string[]; qs: Q[] }
export interface PP { id: string; a: string; b: string; ko: string; lv: number; cat: string; note: string; ea: string; eb: string; eko: string; no?: string }
export interface Exam { id: number; p1: string[]; p2: string[]; p3: string[]; p4: string[]; p5: string[]; p6: string[]; p7: string[] }
/** 문제 풀이 화면이 다루는 단위: 지문(또는 음성) 하나와 거기 딸린 문항들 */
export interface Block { id: string; part: number; set?: PSet; lc?: LcItem; qs: Q[] }
