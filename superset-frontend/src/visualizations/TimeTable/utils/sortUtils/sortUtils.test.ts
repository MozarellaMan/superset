/**
 * Licensed to the Apache Software Foundation (ASF) under one
 * or more contributor license agreements.  See the NOTICE file
 * distributed with this work for additional information
 * regarding copyright ownership.  The ASF licenses this file
 * to you under the Apache License, Version 2.0 (the
 * "License"); you may not use this file except in compliance
 * with the License.  You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing,
 * software distributed under the License is distributed on an
 * "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
 * KIND, either express or implied.  See the License for the
 * specific language governing permissions and limitations
 * under the License.
 */
import { sortNumberWithMixedTypes, sortByLabel } from './sortUtils';
import type { ColumnConfig } from '../../types';

// eslint-disable-next-line no-restricted-globals -- TODO: Migrate from describe blocks
describe('sortNumberWithMixedTypes', () => {
  const createMockRow = (
    value: any,
    columnOverrides: Partial<ColumnConfig> = {},
  ) => ({
    values: {
      testColumn: {
        props: {
          valueField: 'metric',
          column: {
            key: 'testColumn',
            colType: 'time',
            bounds: undefined,
            ...columnOverrides,
          },
          reversedEntries: [{ metric: value }],
        },
      },
    },
  });

  test('should sort numbers in ascending order', () => {
    const rowA = createMockRow(10);
    const rowB = createMockRow(20);

    const result = sortNumberWithMixedTypes(rowA, rowB, 'testColumn');

    expect(result).toBeLessThan(0); // rowA should come before rowB
  });

  test('should sort numbers in descending order', () => {
    const rowA = createMockRow(10);
    const rowB = createMockRow(20);

    const result = sortNumberWithMixedTypes(rowA, rowB, 'testColumn');

    expect(result).toBeLessThan(0);
  });

  test('should handle equal values', () => {
    const rowA = createMockRow(15);
    const rowB = createMockRow(15);

    const result = sortNumberWithMixedTypes(rowA, rowB, 'testColumn');

    expect(result).toBe(0);
  });

  test('should handle null values', () => {
    const rowA = createMockRow(null);
    const rowB = createMockRow(10);

    const result = sortNumberWithMixedTypes(rowA, rowB, 'testColumn');
    expect(typeof result).toBe('number');
  });

  test('should handle string numbers', () => {
    const rowA = createMockRow('10', { colType: undefined });
    const rowB = createMockRow('20', { colType: undefined });

    const result = sortNumberWithMixedTypes(rowA, rowB, 'testColumn');

    expect(typeof result).toBe('number');
    expect(result).toBeLessThan(0);
  });

  test('should handle mixed types', () => {
    const rowA = createMockRow(10);
    const rowB = createMockRow('20');

    const result = sortNumberWithMixedTypes(rowA, rowB, 'testColumn');

    expect(typeof result).toBe('number');
  });

  test('should handle negative numbers', () => {
    const rowA = createMockRow(-10);
    const rowB = createMockRow(5);

    const result = sortNumberWithMixedTypes(rowA, rowB, 'testColumn');

    expect(result).toBeLessThan(0);
  });

  test('should handle zero values', () => {
    const rowA = createMockRow(0);
    const rowB = createMockRow(10);

    const result = sortNumberWithMixedTypes(rowA, rowB, 'testColumn');

    expect(result).toBeLessThan(0);
  });

  test('should not fall back to the first column when comparing another column', () => {
    // Two rows whose only difference is in `otherColumn`. Sorting by
    // `otherColumn` must reflect that column's values rather than always
    // deferring to the first column.
    const makeRow = (firstValue: number, otherValue: number) => ({
      values: {
        firstColumn: {
          props: {
            valueField: 'metric',
            column: { key: 'firstColumn', colType: 'time', bounds: undefined },
            reversedEntries: [{ metric: firstValue }],
          },
        },
        otherColumn: {
          props: {
            valueField: 'metric',
            column: { key: 'otherColumn', colType: 'time', bounds: undefined },
            reversedEntries: [{ metric: otherValue }],
          },
        },
      },
    });

    const rowA = makeRow(1, 20);
    const rowB = makeRow(2, 10);

    expect(sortByLabel).toBeDefined();
    // rowA.otherColumn (20) > rowB.otherColumn (10)
    expect(sortNumberWithMixedTypes(rowA, rowB, 'otherColumn')).toBeGreaterThan(
      0,
    );
    // rowA.firstColumn (1) < rowB.firstColumn (2)
    expect(sortNumberWithMixedTypes(rowA, rowB, 'firstColumn')).toBeLessThan(0);
  });

  test('should sort ValueCell-like props numerically', () => {
    const createValueCellRow = (metricValue: number | null) => ({
      values: {
        testColumn: {
          props: {
            valueField: 'metric',
            column: {
              key: 'testColumn',
              colType: 'time',
              bounds: undefined,
            },
            reversedEntries: [{ metric: metricValue }],
          },
        },
      },
    });

    const smaller = createValueCellRow(1);
    const larger = createValueCellRow(5);

    const result = sortNumberWithMixedTypes(smaller, larger, 'testColumn');

    expect(result).toBeLessThan(0);
  });
});

// eslint-disable-next-line no-restricted-globals -- TODO: Migrate from describe blocks
describe('sortByLabel', () => {
  const createLabelRow = (label: string) => ({
    values: {
      metric: {
        props: {
          row: { label },
          rowType: 'column',
        },
      },
    },
  });

  test('should sort labels alphabetically (ascending)', () => {
    const apple = createLabelRow('Apple');
    const banana = createLabelRow('Banana');

    expect(sortByLabel(apple, banana, 'metric')).toBeLessThan(0);
    expect(sortByLabel(banana, apple, 'metric')).toBeGreaterThan(0);
    expect(sortByLabel(apple, apple, 'metric')).toBe(0);
  });

  test('should be case-insensitive', () => {
    const lower = createLabelRow('apple');
    const upper = createLabelRow('Banana');

    expect(sortByLabel(lower, upper, 'metric')).toBeLessThan(0);
  });

  test('should sort naturally for numeric-containing labels', () => {
    const two = createLabelRow('item 2');
    const ten = createLabelRow('item 10');

    expect(sortByLabel(two, ten, 'metric')).toBeLessThan(0);
  });

  test('should fall back to metric_name when label is missing', () => {
    const a = {
      values: { metric: { props: { row: { metric_name: 'aaa' } } } },
    };
    const b = {
      values: { metric: { props: { row: { metric_name: 'bbb' } } } },
    };

    expect(sortByLabel(a, b, 'metric')).toBeLessThan(0);
  });

  test('should handle missing cells gracefully', () => {
    const empty = { values: {} };
    expect(sortByLabel(empty, empty, 'metric')).toBe(0);
  });
});
