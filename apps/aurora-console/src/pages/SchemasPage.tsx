import { useState } from 'react';

interface ColumnDraft {
  name: string;
  type: string;
  nullable: boolean;
}

interface TableDraft {
  name: string;
  columns: ColumnDraft[];
}

export const SchemasPage = () => {
  const [tables, setTables] = useState<TableDraft[]>([]);
  const [tableName, setTableName] = useState('');
  const [column, setColumn] = useState<ColumnDraft>({ name: '', type: 'text', nullable: false });

  const addTable = () => {
    if (!tableName) return;
    setTables([...tables, { name: tableName, columns: [] }]);
    setTableName('');
  };

  const addColumn = (tableIndex: number) => {
    if (!column.name) return;
    const clone = structuredClone(tables);
    clone[tableIndex].columns.push(column);
    setTables(clone);
    setColumn({ name: '', type: 'text', nullable: false });
  };

  return (
    <div className="space-y-6">
      <section className="glow-card space-y-4">
        <div>
          <p className="text-xs uppercase tracking-[0.35em] text-white/40">Schema</p>
          <h1 className="font-display text-3xl text-white">Designer</h1>
          <p className="text-sm text-white/60">Prototype tables and relationships.</p>
        </div>
        <div className="flex flex-col gap-3 md:flex-row">
          <input
            className="input-field flex-1"
            placeholder="Table name"
            value={tableName}
            onChange={(e) => setTableName(e.target.value)}
          />
          <button onClick={addTable} className="neon-button md:w-auto">
            Add Table
          </button>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        {tables.map((table, index) => (
          <div key={table.name} className="glass-panel space-y-4 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">{table.name}</h2>
              <span className="text-xs text-white/60">{table.columns.length} columns</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                className="input-field flex-1 min-w-[120px]"
                placeholder="Column name"
                value={column.name}
                onChange={(e) => setColumn({ ...column, name: e.target.value })}
              />
              <select
                className="input-field w-32"
                value={column.type}
                onChange={(e) => setColumn({ ...column, type: e.target.value })}
              >
                <option value="text">text</option>
                <option value="int">int</option>
                <option value="uuid">uuid</option>
                <option value="bool">bool</option>
              </select>
              <label className="flex items-center gap-2 text-sm text-white/70">
                <input
                  type="checkbox"
                  checked={column.nullable}
                  onChange={(e) => setColumn({ ...column, nullable: e.target.checked })}
                  className="rounded border-white/20"
                />
                Nullable
              </label>
              <button onClick={() => addColumn(index)} className="rounded-2xl border border-white/10 px-4 py-2 text-sm text-white/80">
                Add column
              </button>
            </div>
            <table className="w-full text-left text-sm">
              <thead className="text-white/60">
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Nullable</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {table.columns.map((col) => (
                  <tr key={col.name} className="text-white/80">
                    <td className="py-2">{col.name}</td>
                    <td className="py-2">{col.type}</td>
                    <td className="py-2">{col.nullable ? 'Yes' : 'No'}</td>
                  </tr>
                ))}
                {!table.columns.length && (
                  <tr>
                    <td colSpan={3} className="py-4 text-center text-white/60">
                      No columns yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </div>
  );
};