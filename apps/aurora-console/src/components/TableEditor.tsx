import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { useProjects } from '../api/projects';
import toast from 'react-hot-toast';

interface TableData {
  columns: string[];
  rows: any[];
  total: number;
  limit: number;
  offset: number;
}

export const TableEditor = () => {
  const [selectedTable, setSelectedTable] = useState<string>('');
  const [limit, setLimit] = useState(100);
  const [offset, setOffset] = useState(0);
  const [editingCell, setEditingCell] = useState<{ row: number; col: string } | null>(null);
  const [editValue, setEditValue] = useState<any>('');
  const queryClient = useQueryClient();

  const { data: projects } = useProjects();
  const projectId = projects?.[0]?.id || '';

  // Fetch tables list
  const { data: tables } = useQuery({
    queryKey: ['database-tables', projectId],
    queryFn: async () => {
      const response = await api.get<string[]>('/database/tables', {
        params: { projectId },
      });
      return response.data;
    },
    enabled: !!projectId,
  });

  // Fetch table data
  const { data: tableData, isLoading } = useQuery<TableData>({
    queryKey: ['table-data', projectId, selectedTable, limit, offset],
    queryFn: async () => {
      const response = await api.get(`/database/tables/${selectedTable}`, {
        params: { projectId, limit, offset },
      });
      return response.data;
    },
    enabled: !!selectedTable && !!projectId,
  });

  // Update row mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Record<string, any> }) => {
      const response = await api.post(`/database/tables/${selectedTable}/rows/${id}`, data, {
        params: { projectId },
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['table-data', selectedTable] });
      toast.success('Row updated successfully');
      setEditingCell(null);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Update failed');
    },
  });

  // Delete row mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.post(`/database/tables/${selectedTable}/rows/${id}/delete`, {}, {
        params: { projectId },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['table-data', selectedTable] });
      toast.success('Row deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Delete failed');
    },
  });

  // Insert row mutation
  const insertMutation = useMutation({
    mutationFn: async (data: Record<string, any>) => {
      const response = await api.post(`/database/tables/${selectedTable}/rows`, data, {
        params: { projectId },
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['table-data', selectedTable] });
      toast.success('Row inserted successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Insert failed');
    },
  });

  const handleCellClick = (rowIndex: number, column: string, value: any) => {
    setEditingCell({ row: rowIndex, col: column });
    setEditValue(value);
  };

  const handleCellSave = (row: any) => {
    if (!row.id) {
      toast.error('Row must have an id field');
      return;
    }

    const updates: Record<string, any> = {};
    updates[editingCell!.col] = editValue;
    updateMutation.mutate({ id: row.id, data: updates });
  };

  const handleCellCancel = () => {
    setEditingCell(null);
    setEditValue('');
  };

  const handleDelete = (row: any) => {
    if (!row.id) {
      toast.error('Row must have an id field');
      return;
    }

    if (confirm('Are you sure you want to delete this row?')) {
      deleteMutation.mutate(row.id);
    }
  };

  const handleAddRow = () => {
    if (!tableData) return;
    
    const newRow: Record<string, any> = {};
    tableData.columns.forEach((col) => {
      newRow[col] = null;
    });
    
    insertMutation.mutate(newRow);
  };

  useEffect(() => {
    if (tables && tables.length > 0 && !selectedTable) {
      setSelectedTable(tables[0]);
    }
  }, [tables, selectedTable]);

  return (
    <div className="space-y-4">
      {/* Table Selector */}
      <div className="flex items-center space-x-4">
        <label className="text-sm font-medium text-slate-300">Table:</label>
        <select
          value={selectedTable}
          onChange={(e) => {
            setSelectedTable(e.target.value);
            setOffset(0);
          }}
          className="bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white"
        >
          <option value="">Select a table</option>
          {tables?.map((table) => (
            <option key={table} value={table}>
              {table}
            </option>
          ))}
        </select>
        <button
          onClick={handleAddRow}
          className="px-4 py-2 bg-aurora-600 hover:bg-aurora-700 text-white text-sm rounded-lg transition-colors"
        >
          Add Row
        </button>
      </div>

      {isLoading ? (
        <div className="text-slate-400">Loading...</div>
      ) : tableData ? (
        <>
          {/* Pagination */}
          <div className="flex items-center justify-between">
            <div className="text-sm text-slate-400">
              Showing {offset + 1} to {Math.min(offset + limit, tableData.total)} of {tableData.total} rows
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setOffset(Math.max(0, offset - limit))}
                disabled={offset === 0}
                className="px-3 py-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm rounded transition-colors"
              >
                Previous
              </button>
              <button
                onClick={() => setOffset(offset + limit)}
                disabled={offset + limit >= tableData.total}
                className="px-3 py-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm rounded transition-colors"
              >
                Next
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="border border-slate-800 rounded-lg overflow-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-900 border-b border-slate-800 sticky top-0">
                <tr>
                  <th className="px-4 py-2 text-left text-slate-300 font-medium">Actions</th>
                  {tableData.columns.map((col) => (
                    <th key={col} className="px-4 py-2 text-left text-slate-300 font-medium">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tableData.rows.map((row, rowIndex) => (
                  <tr key={rowIndex} className="border-b border-slate-800 hover:bg-slate-900/50">
                    <td className="px-4 py-2">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleDelete(row)}
                          className="text-red-400 hover:text-red-300 text-xs"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                    {tableData.columns.map((col) => {
                      const isEditing = editingCell?.row === rowIndex && editingCell?.col === col;
                      return (
                        <td
                          key={col}
                          className="px-4 py-2 text-slate-400 cursor-pointer"
                          onClick={() => handleCellClick(rowIndex, col, row[col])}
                        >
                          {isEditing ? (
                            <div className="flex items-center space-x-2">
                              <input
                                type="text"
                                value={editValue ?? ''}
                                onChange={(e) => setEditValue(e.target.value)}
                                onBlur={() => handleCellSave(row)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    handleCellSave(row);
                                  } else if (e.key === 'Escape') {
                                    handleCellCancel();
                                  }
                                }}
                                className="bg-slate-800 border border-aurora-500 rounded px-2 py-1 text-white text-sm w-full"
                                autoFocus
                              />
                            </div>
                          ) : (
                            <div className="truncate max-w-xs">
                              {row[col] === null || row[col] === undefined ? (
                                <span className="text-slate-600">NULL</span>
                              ) : typeof row[col] === 'object' ? (
                                JSON.stringify(row[col])
                              ) : (
                                String(row[col])
                              )}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="text-slate-400">Select a table to view data</div>
      )}
    </div>
  );
};

