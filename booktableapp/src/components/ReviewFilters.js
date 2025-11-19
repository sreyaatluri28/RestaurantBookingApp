'use client';

import { useRouter, useSearchParams } from 'next/navigation';

export default function ReviewFilters({ sort, rating }) {
  const router = useRouter();
  const params = useSearchParams();

  const updateSort = (newSort) => {
    const query = new URLSearchParams(params.toString());
    query.set('sort', newSort);
    if (rating) query.set('rating', rating);
    router.push(`?${query.toString()}`);
  };

  return (
    <form className="d-flex justify-content-end mb-3">
      <select
        name="sort"
        className="form-select w-auto"
        onChange={(e) => updateSort(e.target.value)}
        defaultValue={sort}
      >
        <option value="newest">Newest</option>
        <option value="highest">Highest rating</option>
        <option value="lowest">Lowest rating</option>
      </select>
    </form>
  );
}
