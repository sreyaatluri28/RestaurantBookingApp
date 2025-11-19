'use client';

import { useState } from 'react';

export default function ReviewItem({ review }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const comment = review.comment || '';
  const isLongComment = comment.length > 150;
  const displayText = isExpanded ? comment : comment.slice(0, 150);

  return (
    <div className="mb-4 border-bottom pb-3">
      <strong>{review.user?.name || "Guest"}</strong> - {review.rating}{' '}
      {[...Array(5)].map((_, i) => (
        <span key={i}>
          {i < review.rating ? '⭐' : <span className="text-muted">☆</span>}
        </span>
      ))}
      <div className="text-muted small">{new Date(review.created_at).toLocaleDateString()}</div>
      <p className="mt-1">
        {displayText}
        {isLongComment && !isExpanded && '...'}
      </p>
      {isLongComment && (
        <button
          className="btn btn-link p-0 text-decoration-none"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {isExpanded ? 'See less' : 'See more'}
        </button>
      )}
    </div>
  );
} 