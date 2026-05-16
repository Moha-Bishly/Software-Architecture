export function SkeletonCard() {
  return (
    <div className="card space-y-3">
      <div className="flex items-start justify-between">
        <div className="space-y-2 flex-1">
          <div className="skeleton h-3 w-20 rounded" />
          <div className="skeleton h-8 w-24 rounded" />
        </div>
        <div className="skeleton h-10 w-10 rounded-xl" />
      </div>
    </div>
  );
}

export function SkeletonRow() {
  return (
    <tr>
      <td className="py-3 px-4"><div className="skeleton h-4 w-32 rounded" /></td>
      <td className="py-3 px-4"><div className="skeleton h-4 w-40 rounded" /></td>
      <td className="py-3 px-4"><div className="skeleton h-5 w-16 rounded-full" /></td>
      <td className="py-3 px-4 text-right"><div className="skeleton h-4 w-20 rounded ml-auto" /></td>
    </tr>
  );
}

export function SkeletonProjectCard() {
  return (
    <div className="card space-y-3">
      <div className="skeleton h-5 w-40 rounded" />
      <div className="skeleton h-3 w-full rounded" />
      <div className="skeleton h-3 w-2/3 rounded" />
      <div className="flex justify-between items-center pt-1">
        <div className="skeleton h-5 w-16 rounded-full" />
        <div className="skeleton h-1.5 w-24 rounded-full" />
      </div>
    </div>
  );
}
