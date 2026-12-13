import { expect, test } from 'vitest';
import {
  matches,
  ordered,
  selectionDecisions,
  type Selection,
  type Option,
} from '../../src/lib/engine/actions';
import type { Action, Choice, Decision } from '../../src/lib/engine/types';

const pick = (value: string): Choice => ({ field: 'card', value });

test('ordre JSON récursif, sans tri numérique ni dépendance à la locale', () => {
  function option(decision: Decision): Option {
    return { decision, apply: (state) => ({ state, events: [] }) };
  }
  const a = option({ kind: 'pick', choice: { value: 'I2a', field: 'card' } });
  const b = option({ kind: 'pick', choice: pick('I10a') });
  const c = option({ kind: 'pass' });
  expect(ordered([c, a, b])).toEqual([b, a, c]);
  expect(() =>
    ordered([a, option({ kind: 'pick', choice: pick('I2a') })]),
  ).toThrow(/double/);
});

test('les clés peuvent changer d’ordre, les champs doivent correspondre exactement', () => {
  const expected: Action = {
    actor: 0,
    revision: 0,
    decision: { kind: 'pick', choice: pick('I2a') },
  };
  expect(
    matches(expected, {
      revision: 0,
      decision: { choice: { value: 'I2a', field: 'card' }, kind: 'pick' },
      actor: 0,
    }),
  ).toBe(true);
  expect(
    matches(expected, {
      ...expected,
      decision: {
        ...expected.decision,
        choice: { ...pick('I2a'), extra: undefined },
      },
    }),
  ).toBe(false);
});

test('INT04 · la défausse doit laisser une cible pour le jeu intégré', () => {
  const plan: Selection = {
    field: 'card',
    minimum: 2,
    ordered: true,
    ids: ['a', 'b', 'c'],
    reserve: ['a', 'b'],
  };
  expect(selectionDecisions(plan, [pick('a')])).toEqual([
    { kind: 'pick', choice: pick('c') },
  ]);
  expect(selectionDecisions({ ...plan, minimum: 3 }, [])).toEqual([]);
  expect(selectionDecisions({ ...plan, reserve: ['a'] }, [])).toHaveLength(2);
  expect(selectionDecisions(plan, [pick('inconnue')])).toEqual([]);
  expect(selectionDecisions(plan, [pick('a'), pick('a')])).toEqual([]);
});

test('INT04 · quatre pièces distinctes en ordre croissant, arrêt facultatif dès quatre', () => {
  const plan: Selection = {
    field: 'piece',
    minimum: 4,
    ordered: false,
    variable: true,
    ids: ['e', 'c', 'b', 'd', 'a'],
  };
  const picked: Choice[] = [];
  for (const id of ['a', 'b', 'c', 'd']) {
    const options = selectionDecisions(plan, picked);
    expect(options).toHaveLength(2);
    expect(options[0]).toEqual({
      kind: 'pick',
      choice: { field: 'piece', value: id },
    });
    expect(options.some((d) => d.kind === 'finishSelection')).toBe(false);
    picked.push({ field: 'piece', value: id });
  }
  expect(selectionDecisions(plan, picked)).toEqual([
    { kind: 'finishSelection' },
    { kind: 'pick', choice: { field: 'piece', value: 'e' } },
  ]);
  expect(
    selectionDecisions({ ...plan, ids: plan.ids.slice(1) }, picked),
  ).toEqual([{ kind: 'finishSelection' }]);
  expect(selectionDecisions(plan, [...picked].reverse())).toEqual([]);
});

test('INT04 · neuf cartes dans un ordre choisi, seules les prochaines options sont produites', () => {
  const ids = Array.from({ length: 9 }, (_, i) => 'carte' + i);
  const plan: Selection = { field: 'card', minimum: 9, ordered: true, ids };
  const picked: Choice[] = [];
  for (const id of [...ids].reverse()) {
    const options = selectionDecisions(plan, picked);
    expect(options).toHaveLength(ids.length - picked.length);
    expect(options).toContainEqual({ kind: 'pick', choice: pick(id) });
    picked.push(pick(id));
  }
  expect(selectionDecisions(plan, picked)).toEqual([]);
});
