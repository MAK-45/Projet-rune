import type { Action, Choice, Decision, GameState, Transition } from './types';

export class IllegalAction extends Error {
  constructor() {
    super('Action interdite ou périmée');
    this.name = 'IllegalAction';
  }
}

// Les exécuteurs restent hors de l'état sérialisé. Seule l'option retenue est exécutée.
export type Option = {
  decision: Decision;
  apply: (state: GameState) => Transition;
};

function canonical(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  const fields = Object.entries(value).sort(([a], [b]) =>
    a < b ? -1 : a > b ? 1 : 0,
  );
  return (
    '{' +
    fields.map(([k, v]) => JSON.stringify(k) + ':' + canonical(v)).join(',') +
    '}'
  );
}

export function ordered(options: readonly Option[]) {
  const entries = options.map((option) => ({
    key: canonical(option.decision),
    option,
  }));
  entries.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  for (let i = 1; i < entries.length; i++) {
    if (entries[i].key === entries[i - 1].key)
      throw new Error('Décision en double');
  }
  return entries.map((entry) => entry.option);
}

// Comparer aux champs attendus sans sérialiser l'entrée (undefined, champs supplémentaires).
export function matches(expected: Action, received: unknown): boolean {
  function same(a: unknown, b: unknown): boolean {
    if (a === null || typeof a !== 'object') return a === b;
    if (b === null || typeof b !== 'object' || Array.isArray(b)) return false;
    const entries = Object.entries(a);
    return (
      entries.length === Reflect.ownKeys(b).length &&
      entries.every(([key, value]) => {
        const field = Object.getOwnPropertyDescriptor(b, key);
        return (
          !!field?.enumerable && 'value' in field && same(value, field.value)
        );
      })
    );
  }
  return same(expected, received);
}

export type Selection = {
  field: Choice['field'];
  ids: readonly string[];
  minimum: number;
  // Un ensemble est sélectionné par ID croissant. Une défausse conserve l'ordre.
  ordered: boolean;
  variable?: boolean;
  // Au moins une cible de ce groupe doit subsister après le coût.
  reserve?: readonly string[];
};

export function selectionDecisions(
  plan: Selection,
  picked: readonly Choice[],
): Decision[] {
  const { field, minimum, ordered, variable, reserve } = plan;
  const ids = [...new Set(plan.ids)].sort();
  const used = new Set(picked.map((c) => c.value));
  if (
    !Number.isSafeInteger(minimum) ||
    minimum < 1 ||
    used.size !== picked.length ||
    picked.some(
      (c, i) =>
        c.field !== field ||
        typeof c.value !== 'string' ||
        !ids.includes(c.value) ||
        (!ordered && i > 0 && picked[i - 1].value >= c.value),
    )
  )
    return [];
  const last = picked.at(-1)?.value;
  const remaining = ids.filter(
    (id) => !used.has(id) && (ordered || last === undefined || id > last),
  );
  const targets = reserve?.filter((id) => !used.has(id));
  if (targets?.length === 0) return [];
  const decisions: Decision[] = [];
  if (picked.length >= minimum) {
    if (!variable) return [];
    decisions.push({ kind: 'finishSelection' });
  }
  const needed = minimum - picked.length - 1;
  for (const [index, id] of remaining.entries()) {
    const available = ordered
      ? remaining.length - 1
      : remaining.length - index - 1;
    if (available < needed) continue;
    if (targets) {
      const left = targets.filter((t) => t !== id);
      if (!left.length) continue;
      // Si toutes les cibles seraient consommées, aucune suite n'est légale.
      if (
        available === needed &&
        left.every((t) => remaining.includes(t) && (ordered || t > id))
      )
        continue;
    }
    decisions.push({ kind: 'pick', choice: { field, value: id } });
  }
  return decisions;
}
