export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-outline-variant bg-surface mt-auto">
      <div className="max-w-3xl mx-auto px-gutter-md md:px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
        <span className="font-label text-label-md text-on-surface-variant">
          Design by Pham Vu - 24522040
        </span>
        <span className="font-mono text-mono-md text-outline tabular-nums">
          &copy; {year} Nocturne. All rights reserved.
        </span>
      </div>
    </footer>
  );
}
