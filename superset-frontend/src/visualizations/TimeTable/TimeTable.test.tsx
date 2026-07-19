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
import { render, screen, within, userEvent } from '@superset-ui/core/spec';
import TimeTable from './TimeTable';

const mockData = {
  '2003-01-01 00:00:00': {
    'SUM(sales)': 3516979.54,
  },
  '2004-01-01 00:00:00': {
    'SUM(sales)': 4724162.6,
  },
  '2005-01-01 00:00:00': {
    'SUM(sales)': 1791486.71,
  },
};

const mockRows = [
  {
    aggregate: 'SUM',
    column: {
      column_name: 'sales',
      id: 745,
      type: 'DOUBLE PRECISION',
    },
    label: 'SUM(sales)',
    optionName: 'metric_test',
  },
];

const mockColumnConfigs = [
  {
    bounds: [null, null],
    colType: 'spark',
    comparisonType: '',
    d3format: '',
    dateFormat: '',
    height: '',
    key: 'test-sparkline-key',
    label: 'Time series columns',
    showYAxis: false,
    timeLag: 0,
    timeRatio: '',
    tooltip: '',
    width: '',
    yAxisBounds: [null, null],
  },
];

const defaultProps = {
  className: '',
  height: 400,
  data: mockData,
  columnConfigs: mockColumnConfigs,
  rows: mockRows,
  rowType: 'metric' as const,
  url: '',
};

test('should render TimeTable component', () => {
  const { container } = render(<TimeTable {...defaultProps} />);
  expect(container).toBeInTheDocument();
});

test('should render table headers', () => {
  render(<TimeTable {...defaultProps} />);

  const table = screen.getByRole('table');

  const metricHeader = within(table).getByTitle('Metric');
  expect(metricHeader).toBeInTheDocument();

  const allTimeSeriesHeaders = within(table).getAllByText(
    'Time series columns',
  );

  const visibleTimeSeriesHeaders = allTimeSeriesHeaders.filter(
    el => !el.closest('.ant-table-measure-row'),
  );

  expect(visibleTimeSeriesHeaders.length).toBe(1);
  visibleTimeSeriesHeaders.forEach(header => {
    expect(header).toBeInTheDocument();
  });
});
test('should render table with data rows', () => {
  render(<TimeTable {...defaultProps} />);

  const tableRows = screen.getAllByTestId('table-row');

  expect(screen.getByRole('table')).toBeInTheDocument();
  expect(screen.getAllByRole('columnheader')).toHaveLength(2);
  expect(tableRows.length).toBeGreaterThan(0);
});

test('should render sparkline data in table cells', () => {
  render(<TimeTable {...defaultProps} />);

  const tableCells = screen.getAllByTestId('table-row-cell');

  expect(tableCells.length).toBeGreaterThan(0);
});

test('should handle columns with proper id and accessor properties', () => {
  render(<TimeTable {...defaultProps} />);

  const table = screen.getByRole('table');

  expect(table).toBeInTheDocument();
  expect(screen.getAllByTestId('table-row')).toHaveLength(1);
  expect(screen.getAllByTestId('table-row-cell')).toHaveLength(2);
});

test('should render with empty data gracefully', () => {
  const emptyProps = {
    ...defaultProps,
    data: {},
    rows: [],
  };

  const { container } = render(<TimeTable {...emptyProps} />);

  expect(container).toBeInTheDocument();
  expect(screen.getByRole('table')).toBeInTheDocument();
});

test('should render with multiple metrics', () => {
  const multipleMetricsProps = {
    ...defaultProps,
    rows: [
      ...mockRows,
      {
        aggregate: 'AVG',
        column: {
          column_name: 'price',
          id: 746,
          type: 'DOUBLE PRECISION',
        },
        label: 'AVG(price)',
        optionName: 'metric_test_2',
      },
    ],
  };

  render(<TimeTable {...multipleMetricsProps} />);

  expect(screen.getAllByTestId('table-row')).toHaveLength(2);
});

test('should handle column type sparkline correctly', () => {
  render(<TimeTable {...defaultProps} />);

  const table = screen.getByRole('table');
  expect(table).toBeInTheDocument();

  const columnHeaders = screen.getAllByRole('columnheader');
  expect(columnHeaders).toHaveLength(2);

  const allTimeSeriesElements = within(table).getAllByText(
    'Time series columns',
  );
  const visibleTimeSeriesColumns = allTimeSeriesElements.filter(
    el => !el.closest('.ant-table-measure-row'),
  );

  expect(visibleTimeSeriesColumns.length).toBeGreaterThan(0);
  visibleTimeSeriesColumns.forEach(el => {
    expect(el).toBeInTheDocument();
  });
});

// Data set with three dimension rows and a single numeric time-series column,
// used to verify that clicking a column header sorts by that column.
const sortableData = {
  '2021-01-01 00:00:00': { Alpha: 5, Bravo: 5, Charlie: 5 },
  '2021-02-01 00:00:00': { Alpha: 30, Bravo: 10, Charlie: 20 },
};

const sortableColumnConfigs = [
  {
    key: 'value',
    label: 'Value',
    colType: 'time',
    comparisonType: '',
    d3format: '',
    timeLag: 0,
    bounds: [null, null] as [null, null],
  },
];

const sortableRows = [
  { label: 'Charlie', column_name: 'charlie' },
  { label: 'Alpha', column_name: 'alpha' },
  { label: 'Bravo', column_name: 'bravo' },
];

const sortableProps = {
  ...defaultProps,
  data: sortableData,
  columnConfigs: sortableColumnConfigs,
  rows: sortableRows,
  rowType: 'column' as const,
};

const getDimensionOrder = () =>
  screen
    .getAllByTestId('table-row')
    .map(row => within(row).getAllByTestId('table-row-cell')[0].textContent);

const clickHeader = async (name: string) => {
  const header = screen
    .getAllByRole('columnheader')
    .find(
      el =>
        el.textContent?.includes(name) && !el.closest('.ant-table-measure-row'),
    );
  expect(header).toBeDefined();
  await userEvent.click(header as HTMLElement);
};

test('should sort the dimension column alphabetically when its header is clicked', async () => {
  render(<TimeTable {...sortableProps} />);

  await clickHeader('Metric');

  expect(getDimensionOrder()).toEqual(['Alpha', 'Bravo', 'Charlie']);
});

test('should sort a time-series column numerically when its header is clicked', async () => {
  render(<TimeTable {...sortableProps} />);

  await clickHeader('Value');

  // Ascending numeric order: Bravo (10), Charlie (20), Alpha (30)
  expect(getDimensionOrder()).toEqual(['Bravo', 'Charlie', 'Alpha']);
});

test('should not render empty table due to missing column id property', () => {
  render(<TimeTable {...defaultProps} />);

  const table = screen.getByRole('table');
  const dataRows = screen.getAllByTestId('table-row');
  const dataCells = screen.getAllByTestId('table-row-cell');

  expect(table).toBeInTheDocument();
  expect(screen.getAllByRole('columnheader')).toHaveLength(2);
  expect(dataRows).toHaveLength(1);
  expect(dataCells).toHaveLength(2);
});
