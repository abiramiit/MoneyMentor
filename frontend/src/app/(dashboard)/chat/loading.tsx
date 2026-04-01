export default function Loading() {
  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] animate-pulse">
      <div className="h-8 w-48 rounded-xl bg-accent mb-4" />
      <div className="flex-1 rounded-2xl bg-card border border-border" />
    </div>
  );
}
