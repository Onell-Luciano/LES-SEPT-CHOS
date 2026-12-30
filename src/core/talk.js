import { apply } from './state.js';

const val = (x, s) => (typeof x === 'function' ? x(s) : x);

/**
 * Déroule un dialogue. Format d'un nœud :
 * { who, text, fx?, go?, choices?: [{ tone, text, fx?, go?, if? }] }
 * `text` et `go` peuvent être des fonctions de l'état. Sans `go`, la scène se termine.
 */
export class Talk {
  constructor(graph, state) {
    this.graph = graph;
    this.state = state;
    this.enter('start');
  }

  enter(id) {
    this.id = id;
    if (!id) { this.node = null; return; }
    const n = this.graph[id];
    if (!n) throw Error(`réplique introuvable : ${id}`);
    apply(this.state, val(n.fx, this.state));
    if (!n.text) { this.enter(val(n.go, this.state)); return; } // simple aiguillage
    this.node = {
      who: n.who,
      text: val(n.text, this.state),
      choices: n.choices?.filter((c) => !c.if || c.if(this.state)) ?? null,
      go: n.go,
    };
  }

  next(choice) {
    const n = this.node;
    if (!n) return;
    if (n.choices) {
      const c = n.choices[choice];
      if (!c) return;
      apply(this.state, val(c.fx, this.state));
      this.enter(val(c.go, this.state));
    } else this.enter(val(n.go, this.state));
  }
}
