import React from 'react';

const Table = ({ headers = [], data = [], renderRow, className = '', emptyMessage = 'No data available' }) => {
  return (
    <div className={`w-full overflow-x-auto rounded-lg border border-edge ${className}`}>
      <table className="min-w-full divide-y divide-[var(--border-color)] bg-surface-muted">
        <thead className="bg-[var(--bg-card-header)]">
          <tr>
            {headers.map((header, idx) => (
              <th
                key={idx}
                scope="col"
                className="px-6 py-3 text-left text-xs font-bold text-content-muted uppercase tracking-wider"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-color)]">
          {data.length > 0 ? (
            data.map((item, index) => renderRow(item, index))
          ) : (
            <tr>
              <td
                colSpan={headers.length}
                className="px-6 py-10 text-center text-sm text-content-muted bg-surface-muted"
              >
                {emptyMessage}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default Table;
