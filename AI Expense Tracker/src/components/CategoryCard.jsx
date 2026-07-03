import React from 'react';

export default function CategoryCard({ category, description, onSelect }) {
  return (
    <article
      className="category-card"
      onClick={() => onSelect(category)}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect(category);
        }
      }}
    >
      <h3>{category}</h3>
      <p>{description}</p>
    </article>
  );
}
