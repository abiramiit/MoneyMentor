export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 w-48 rounded-xl bg-accent" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[...Array(3)].map((_, i) => <div key={i} className="h-24 rounded-2xl bg-card border border-border" />)}
      </div>
      <div className="h-64 rounded-2xl bg-card border border-border" />
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => <div key={i} className="h-16 rounded-xl bg-card border border-border" />)}
      </div>
    </div>
  );
}
