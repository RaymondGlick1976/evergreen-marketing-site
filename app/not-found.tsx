export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center gap-4 px-5 text-center">
      <h1 className="text-4xl font-bold">Page not found</h1>
      <p className="text-muted-foreground">That page does not exist.</p>
      <a href="/" className="font-semibold text-primary underline">Back to home</a>
    </main>
  );
}
