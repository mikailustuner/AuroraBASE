import { SqlEditor } from '../components/SqlEditor';

export const SqlEditorPage = () => {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.35em] text-white/40">Database</p>
        <h1 className="font-display text-3xl text-white">SQL Lab</h1>
        <p className="text-sm text-white/60">Run diagnostics with live telemetry.</p>
      </div>
      <div className="glass-panel h-[calc(100vh-16rem)] overflow-hidden">
        <SqlEditor />
      </div>
    </div>
  );
};

