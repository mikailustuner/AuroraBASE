import { TableEditor } from '../components/TableEditor';

export const TableEditorPage = () => {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.35em] text-white/40">Database</p>
        <h1 className="font-display text-3xl text-white">Table Editor</h1>
        <p className="text-sm text-white/60">Inline editing with guardrails & history.</p>
      </div>
      <div className="glass-panel overflow-hidden">
        <TableEditor />
      </div>
    </div>
  );
};

