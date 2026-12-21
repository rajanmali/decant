// Placeholders shaped like what is loading, so the real content lands in the same space.
// One "Loading" is announced for the whole group, never one per row.

// A bar vertically centred in a box as tall as the line of text it stands for.
function Line({ height, bar, width }: { height: string; bar: string; width: string }) {
  return (
    <div className={`flex items-center ${height}`} aria-hidden="true">
      <div className={`skeleton rounded-md ${bar} ${width}`} />
    </div>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">{label}…</span>
      {children}
    </div>
  );
}

// Search results: a name, a line of detail and the family swatch, like `Results`.
export function ResultsSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <Group label="Searching">
      <div aria-hidden="true" className="mb-5 flex h-5 items-center">
        <div className="skeleton h-3.5 w-24 rounded-md" />
      </div>
      <ul>
        {Array.from({ length: rows }, (_, index) => (
          <li key={index} className="border-line flex justify-between gap-3 border-b py-3">
            <div className="min-w-0 flex-1">
              <Line height="h-7" bar="h-5" width={index % 3 === 0 ? "w-3/5" : "w-4/5"} />
              <Line height="h-5" bar="h-3.5" width="w-2/5" />
            </div>
            <div aria-hidden="true" className="skeleton h-6 w-16 shrink-0 rounded-full" />
          </li>
        ))}
      </ul>
    </Group>
  );
}

// Your collection and your wear log: tabs or none, then rows with a name and a line of detail.
export function ListSkeleton({ rows = 5, tabs = false }: { rows?: number; tabs?: boolean }) {
  return (
    <Group label="Loading">
      {tabs && (
        <div
          aria-hidden="true"
          className="border-line flex h-10 items-center justify-between border-b"
        >
          {[0, 1, 2, 3].map((tab) => (
            <div key={tab} className="skeleton h-4 w-16 rounded-md" />
          ))}
        </div>
      )}
      <ul>
        {Array.from({ length: rows }, (_, index) => (
          <li key={index} className="border-line border-b py-3">
            <Line height="h-7" bar="h-5" width={index % 2 === 0 ? "w-2/5" : "w-3/5"} />
            <Line height="h-5" bar="h-3.5" width="w-1/3" />
          </li>
        ))}
      </ul>
    </Group>
  );
}

// A perfume page: the name, the house, a block for your controls and the notes vial.
export function PerfumeSkeleton() {
  return (
    <Group label="Loading this perfume">
      <div aria-hidden="true" className="flex flex-col gap-6">
        <div>
          <div className="skeleton h-10 w-4/5 rounded-md" />
          <div className="skeleton mt-3 h-5 w-1/2 rounded-md" />
        </div>
        <div className="skeleton h-28 w-full rounded-2xl" />
        <div className="skeleton h-5 w-full rounded-md" />
        <div className="skeleton mx-auto h-64 w-full max-w-sm rounded-t-2xl rounded-b-[2.5rem]" />
      </div>
    </Group>
  );
}
