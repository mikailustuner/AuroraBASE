import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import { useNavigate } from 'react-router-dom';
import { useProjects } from '../api/projects';

interface Table {
  table_schema: string;
  table_name: string;
  table_type: string;
  columns: Column[];
}

interface Column {
  column_name: string;
  data_type: string;
  is_nullable: string;
  column_default: string | null;
}

export const SchemaBrowser = () => {
  const [expandedSchemas, setExpandedSchemas] = useState<string[]>(['public']);
  const [expandedTables, setExpandedTables] = useState<string[]>([]);
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  const navigate = useNavigate();

  // useProjects hook'unu kullan (duplicate query'yi önlemek için)
  const { data: projects } = useProjects();

  const projectId = projects?.[0]?.id || '';

  const { data: schema, isLoading } = useQuery<{ tables: Table[] }>({
    queryKey: ['database-schema', projectId],
    queryFn: async () => {
      const response = await api.get('/database/schema', {
        params: { projectId },
      });
      return response.data;
    },
    enabled: !!projectId,
  });

  const toggleSchema = (schemaName: string) => {
    setExpandedSchemas((prev) =>
      prev.includes(schemaName) ? prev.filter((s) => s !== schemaName) : [...prev, schemaName],
    );
  };

  const toggleTable = (tableName: string) => {
    setExpandedTables((prev) =>
      prev.includes(tableName) ? prev.filter((t) => t !== tableName) : [...prev, tableName],
    );
  };

  const handleTableClick = (table: Table) => {
    setSelectedTable(table);
  };

  const handleOpenInSqlEditor = (tableName: string) => {
    navigate(`/database/sql?table=${tableName}`);
  };

  const handleOpenInTableEditor = (tableName: string) => {
    navigate(`/database/tables?table=${tableName}`);
  };

  if (isLoading) {
    return <div className="text-slate-400">Loading schema...</div>;
  }

  const schemas = schema?.tables.reduce((acc: Record<string, Table[]>, table) => {
    if (!acc[table.table_schema]) {
      acc[table.table_schema] = [];
    }
    acc[table.table_schema].push(table);
    return acc;
  }, {}) || {};

  return (
    <div className="flex gap-4 h-full">
      {/* Schema Tree */}
      <div className="w-80 border-r border-slate-800 overflow-y-auto">
        <div className="p-4">
          <h3 className="text-sm font-medium text-slate-300 mb-4">Database Schema</h3>
          <div className="space-y-2">
            {Object.entries(schemas).map(([schemaName, tables]) => {
              const isSchemaExpanded = expandedSchemas.includes(schemaName);
              return (
                <div key={schemaName}>
                  <button
                    onClick={() => toggleSchema(schemaName)}
                    className="w-full flex items-center space-x-2 px-2 py-1 text-sm text-slate-300 hover:bg-slate-800 rounded"
                  >
                    <span>{isSchemaExpanded ? '▼' : '▶'}</span>
                    <span className="font-medium">{schemaName}</span>
                    <span className="text-slate-500 text-xs">({tables.length})</span>
                  </button>
                  {isSchemaExpanded && (
                    <div className="ml-4 mt-1 space-y-1">
                      {tables.map((table) => {
                        const isTableExpanded = expandedTables.includes(table.table_name);
                        return (
                          <div key={table.table_name}>
                            <div className="flex items-center space-x-2">
                              <button
                                onClick={() => toggleTable(table.table_name)}
                                className="text-slate-400 hover:text-slate-300"
                              >
                                {isTableExpanded ? '▼' : '▶'}
                              </button>
                              <button
                                onClick={() => handleTableClick(table)}
                                className="flex-1 text-left text-sm text-slate-400 hover:text-slate-200 px-2 py-1 rounded hover:bg-slate-800"
                              >
                                {table.table_name}
                              </button>
                            </div>
                            {isTableExpanded && (
                              <div className="ml-6 mt-1 space-y-1">
                                {table.columns.map((col) => (
                                  <div key={col.column_name} className="text-xs text-slate-500 px-2 py-0.5">
                                    <span className="font-mono">{col.column_name}</span>
                                    <span className="text-slate-600 ml-2">({col.data_type})</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Table Details */}
      <div className="flex-1 p-4">
        {selectedTable ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-white">{selectedTable.table_name}</h2>
                <p className="text-sm text-slate-400">Schema: {selectedTable.table_schema}</p>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleOpenInSqlEditor(selectedTable.table_name)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white text-sm rounded-lg transition-colors"
                >
                  Open in SQL Editor
                </button>
                <button
                  onClick={() => handleOpenInTableEditor(selectedTable.table_name)}
                  className="px-4 py-2 bg-aurora-600 hover:bg-aurora-700 text-white text-sm rounded-lg transition-colors"
                >
                  Open in Table Editor
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-medium text-slate-300 mb-3">Columns</h3>
              <div className="border border-slate-800 rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-slate-900 border-b border-slate-800">
                    <tr>
                      <th className="px-4 py-2 text-left text-slate-300 font-medium">Name</th>
                      <th className="px-4 py-2 text-left text-slate-300 font-medium">Type</th>
                      <th className="px-4 py-2 text-left text-slate-300 font-medium">Nullable</th>
                      <th className="px-4 py-2 text-left text-slate-300 font-medium">Default</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedTable.columns.map((col) => (
                      <tr key={col.column_name} className="border-b border-slate-800 hover:bg-slate-900/50">
                        <td className="px-4 py-2 text-slate-300 font-mono">{col.column_name}</td>
                        <td className="px-4 py-2 text-slate-400">{col.data_type}</td>
                        <td className="px-4 py-2 text-slate-400">{col.is_nullable === 'YES' ? 'Yes' : 'No'}</td>
                        <td className="px-4 py-2 text-slate-400 font-mono text-xs">
                          {col.column_default || <span className="text-slate-600">NULL</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center h-full text-slate-400">
            Select a table to view details
          </div>
        )}
      </div>
    </div>
  );
};

