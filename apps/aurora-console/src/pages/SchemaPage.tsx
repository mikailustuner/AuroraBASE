import { SchemaBrowser } from '../components/SchemaBrowser';

export const SchemaPage = () => {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.35em] text-white/40">Schema</p>
        <h1 className="font-display text-3xl text-white">Explorer</h1>
        <p className="text-sm text-white/60">Inspect tables, relationships, and indexes.</p>
      </div>
      <div className="glass-panel h-[calc(100vh-16rem)] overflow-hidden">
        <SchemaBrowser />
      </div>
    </div>
  );
};

