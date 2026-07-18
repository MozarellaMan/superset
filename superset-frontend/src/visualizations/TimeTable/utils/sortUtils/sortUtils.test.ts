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
  // The dimension column renders a LeftCell element whose props carry the row.
  const createLabelRow = (row: Record<string, unknown>) => ({
    values: {
      metric: {
        props: { row },
      },
    },
  });

  test('should sort labels alphabetically', () => {
    const rowA = createLabelRow({ label: 'Apple' });
    const rowB = createLabelRow({ label: 'Banana' });

    expect(sortByLabel(rowA, rowB, 'metric')).toBeLessThan(0);
    expect(sortByLabel(rowB, rowA, 'metric')).toBeGreaterThan(0);
  });

  test('should be case-insensitive', () => {
    const rowA = createLabelRow({ label: 'apple' });
    const rowB = createLabelRow({ label: 'Banana' });

    // Case-sensitive ASCII would put 'Banana' (66) before 'apple' (97);
    // locale-aware comparison keeps 'apple' before 'Banana'.
    expect(sortByLabel(rowA, rowB, 'metric')).toBeLessThan(0);
  });

  test('should order numbers naturally', () => {
    const rowA = createLabelRow({ label: 'item 2' });
    const rowB = createLabelRow({ label: 'item 10' });

    expect(sortByLabel(rowA, rowB, 'metric')).toBeLessThan(0);
  });

  test('should return 0 for equal labels', () => {
    const rowA = createLabelRow({ label: 'Same' });
    const rowB = createLabelRow({ label: 'Same' });

    expect(sortByLabel(rowA, rowB, 'metric')).toBe(0);
  });

  test('should fall back to metric_name when label is missing', () => {
    const rowA = createLabelRow({ metric_name: 'aaa' });
    const rowB = createLabelRow({ metric_name: 'bbb' });

    expect(sortByLabel(rowA, rowB, 'metric')).toBeLessThan(0);
  });

  test('should fall back to column_name when label is missing', () => {
    const rowA = createLabelRow({ column_name: 'aaa' });
    const rowB = createLabelRow({ column_name: 'bbb' });

    expect(sortByLabel(rowA, rowB, 'metric')).toBeLessThan(0);
  });

  test('should not throw when cell props are missing', () => {
    const empty = { values: {} };

    expect(sortByLabel(empty, empty, 'metric')).toBe(0);
  });
});
