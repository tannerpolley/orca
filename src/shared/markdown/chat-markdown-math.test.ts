import type { InlineMath } from 'mdast-util-math'
import remarkParse from 'remark-parse'
import { unified } from 'unified'
import { visit } from 'unist-util-visit'
import { describe, expect, it } from 'vitest'
import { chatMarkdownRemarkPlugins } from './chat-markdown-pipeline'

function inlineMath(source: string): string[] {
  const processor = unified().use(remarkParse).use(chatMarkdownRemarkPlugins)
  const found: string[] = []
  visit(processor.runSync(processor.parse(source)), 'inlineMath', (node: InlineMath) => {
    found.push(node.value)
  })
  return found
}

describe('chat inline math beside currency', () => {
  it.each([
    [
      String.raw`Verdict: Clean future process-intensification work (max KKT $4.3 \times 10^{-8}$, Li residual $1.5 \times 10^{-14}$ mol/L, heat $2.3 \times 10^{-9}$ MJ/h) — genuine ~$180/t upside`,
      [
        String.raw`4.3 \times 10^{-8}`,
        String.raw`1.5 \times 10^{-14}`,
        String.raw`2.3 \times 10^{-9}`
      ]
    ],
    [
      String.raw`$16,052.79 → $15,873.10/t (–$179.68/t) at residual $1.5 \times 10^{-14}$`,
      [String.raw`1.5 \times 10^{-14}`]
    ],
    ['$10^{-3}$ and $10^{-6}$', ['10^{-3}', '10^{-6}']],
    [String.raw`$3.14 \pm 0.01$`, [String.raw`3.14 \pm 0.01`]],
    [String.raw`$5 \text{a {b} mol}$`, [String.raw`5 \text{a {b} mol}`]],
    [String.raw`$5 \text{a {b {c}} mol}$`, [String.raw`5 \text{a {b {c}} mol}`]],
    ['$5 mol x^2$', []],
    [String.raw`$5 \text{ mol}$`, [String.raw`5 \text{ mol}`]],
    ['$2x + 1$', ['2x + 1']],
    ['$16,052.79 → $15,873.10/t (–$179.68/t)', []],
    ['saves ~$180/t', []],
    ['$5 and $10', []],
    ['between $5 (low) and $10; maybe $5?', []],
    ['$5 for x_1 and ($y$)', ['y']]
  ])('%s', (source, expected) => {
    expect(inlineMath(source)).toEqual(expected)
  })
})
