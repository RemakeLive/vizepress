import { accelerators } from './binding.ts'

export class DependencyGraph {
  readonly edges = new Map<string, string[]>()
  private readonly native = accelerators()

  track(owner: string, inputs: Iterable<string>) {
    this.edges.set(owner, [...new Set(inputs)])
  }

  affected(changed: Iterable<string>) {
    const queue = [...changed]
    if (this.native) {
      return new Set(
        this.native.affected(JSON.stringify(Object.fromEntries(this.edges)), queue),
      )
    }
    const parents = new Map<string, string[]>()
    for (const [owner, inputs] of this.edges) {
      for (const input of inputs) {
        let items = parents.get(input)
        if (!items) parents.set(input, (items = []))
        items.push(owner)
      }
    }
    const seen = new Set(queue)
    for (const id of seen) for (const parent of parents.get(id) ?? []) seen.add(parent)
    return seen
  }
}
