import { useState, useRef } from 'react';
import Editor from '@monaco-editor/react';
import { api } from '../api/client';
import toast from 'react-hot-toast';

interface QueryResult {
  columns: string[];
  rows: any[];
  rowCount: number;
  executionTime: number;
}

interface QueryHistoryItem {
  id: string;
  query: string;
  timestamp: Date;
  success: boolean;
}

export const SqlEditor = () => {
  const [query, setQuery] = useState('SELECT * FROM "Project" LIMIT 10;');
  const [result, setResult] = useState<QueryResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [history, setHistory] = useState<QueryHistoryItem[]>([]);
  const editorRef = useRef<any>(null);

  const handleEditorDidMount = (editor: any, monaco: any) => {
    editorRef.current = editor;
    // Add keyboard shortcut: Ctrl+Enter to execute
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      executeQuery();
    });
  };

  const executeQuery = async () => {
    if (!query.trim()) {
      toast.error('Please enter a query');
      return;
    }

    setIsExecuting(true);
    setError(null);
    setResult(null);

    try {
      const startTime = Date.now();
      // Get first project for now - in future, allow project selection
      const projectsResponse = await api.get('/projects');
      const projects = projectsResponse.data;
      if (!projects || projects.length === 0) {
        throw new Error('No projects found. Please create a project first.');
      }
      const projectId = projects[0].id;
      
      const response = await api.post<QueryResult>('/database/query', { 
        projectId,
        query,
      });
      const executionTime = Date.now() - startTime;

      setResult({
        ...response.data,
        executionTime,
      });

      // Add to history
      setHistory((prev) => [
        {
          id: Date.now().toString(),
          query,
          timestamp: new Date(),
          success: true,
        },
        ...prev.slice(0, 49), // Keep last 50
      ]);

      toast.success(`Query executed successfully (${executionTime}ms)`);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Query execution failed';
      setError(errorMessage);
      
      // Add to history
      setHistory((prev) => [
        {
          id: Date.now().toString(),
          query,
          timestamp: new Date(),
          success: false,
        },
        ...prev.slice(0, 49),
      ]);

      toast.error(errorMessage);
    } finally {
      setIsExecuting(false);
    }
  };

  const exportToCSV = () => {
    if (!result) return;

    const headers = result.columns.join(',');
    const rows = result.rows.map((row) =>
      result.columns.map((col) => {
        const value = row[col];
        if (value === null || value === undefined) return '';
        if (typeof value === 'string' && value.includes(',')) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value;
      }).join(','),
    );

    const csv = [headers, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `query-result-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportToJSON = () => {
    if (!result) return;

    const json = JSON.stringify(result.rows, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `query-result-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const loadHistoryQuery = (historyItem: QueryHistoryItem) => {
    setQuery(historyItem.query);
    editorRef.current?.setValue(historyItem.query);
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 flex gap-4 min-h-0">
        {/* Editor Section */}
        <div className="flex-1 flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-slate-300">SQL Query</h3>
            <div className="flex items-center space-x-2">
              <button
                onClick={executeQuery}
                disabled={isExecuting}
                className="px-4 py-2 bg-aurora-600 hover:bg-aurora-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm rounded-lg transition-colors"
              >
                {isExecuting ? 'Executing...' : 'Execute (Ctrl+Enter)'}
              </button>
            </div>
          </div>
          <div className="flex-1 border border-slate-800 rounded-lg overflow-hidden">
            <Editor
              height="100%"
              defaultLanguage="sql"
              value={query}
              onChange={(value) => setQuery(value || '')}
              onMount={handleEditorDidMount}
              loading={<div className="text-slate-400">Loading editor...</div>}
              theme="vs-dark"
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                wordWrap: 'on',
                automaticLayout: true,
                scrollBeyondLastLine: false,
              }}
            />
          </div>
        </div>

        {/* History Sidebar */}
        <div className="w-64 border-l border-slate-800 p-4 overflow-y-auto">
          <h3 className="text-sm font-medium text-slate-300 mb-3">Query History</h3>
          <div className="space-y-2">
            {history.length === 0 ? (
              <div className="text-sm text-slate-500">No queries yet</div>
            ) : (
              history.map((item) => (
                <button
                  key={item.id}
                  onClick={() => loadHistoryQuery(item)}
                  className={`w-full text-left p-2 rounded text-xs border transition-colors ${
                    item.success
                      ? 'border-slate-700 hover:border-slate-600 bg-slate-800/50'
                      : 'border-red-800 hover:border-red-700 bg-red-900/20'
                  }`}
                >
                  <div className="truncate mb-1 text-slate-300">{item.query}</div>
                  <div className="text-slate-500">
                    {item.timestamp.toLocaleTimeString()} {item.success ? '✓' : '✗'}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Results Section */}
      {(result || error) && (
        <div className="mt-4 border-t border-slate-800 pt-4">
          {error ? (
            <div className="bg-red-900/20 border border-red-800 rounded-lg p-4">
              <div className="text-red-400 font-medium mb-1">Error</div>
              <div className="text-red-300 text-sm">{error}</div>
            </div>
          ) : result ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="text-sm text-slate-400">
                  {result.rowCount} row{result.rowCount !== 1 ? 's' : ''} • {result.executionTime}ms
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={exportToCSV}
                    className="px-3 py-1 text-sm bg-slate-800 hover:bg-slate-700 rounded text-slate-300 transition-colors"
                  >
                    Export CSV
                  </button>
                  <button
                    onClick={exportToJSON}
                    className="px-3 py-1 text-sm bg-slate-800 hover:bg-slate-700 rounded text-slate-300 transition-colors"
                  >
                    Export JSON
                  </button>
                </div>
              </div>
              <div className="border border-slate-800 rounded-lg overflow-auto max-h-96">
                <table className="w-full text-sm">
                  <thead className="bg-slate-900 border-b border-slate-800">
                    <tr>
                      {result.columns.map((col) => (
                        <th key={col} className="px-4 py-2 text-left text-slate-300 font-medium">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.rows.map((row, idx) => (
                      <tr key={idx} className="border-b border-slate-800 hover:bg-slate-900/50">
                        {result.columns.map((col) => (
                          <td key={col} className="px-4 py-2 text-slate-400">
                            {row[col] === null || row[col] === undefined ? (
                              <span className="text-slate-600">NULL</span>
                            ) : typeof row[col] === 'object' ? (
                              JSON.stringify(row[col])
                            ) : (
                              String(row[col])
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};

