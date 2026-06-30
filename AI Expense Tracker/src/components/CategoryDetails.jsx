import React from 'react';

export default function CategoryDetails({ category, transactions, currency, onBack, formatCurrency }) {
  const categoryTransactions = transactions.filter((item) => item.category === category);

  return (
    <section className="panel category-detail-panel">
      <div className="section-title-row">
        <div>
          <h2>{category} Transactions</h2>
          <p className="category-detail-subtitle">All entries in the {category} category.</p>
        </div>
        <button className="ghost-btn" type="button" onClick={onBack}>Back</button>
      </div>

      {categoryTransactions.length ? (
        <div className="category-detail-list">
          <table>
            <thead>
              <tr>
                <th>Description</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Category</th>
              </tr>
            </thead>
            <tbody>
              {categoryTransactions
                .slice()
                .sort((a, b) => new Date(b.date) - new Date(a.date))
                .map((item) => (
                  <tr key={item.id}>
                    <td>{item.description}</td>
                    <td>{item.date}</td>
                    <td>{formatCurrency(item.amount, currency)}</td>
                    <td>{item.category}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty-state">No transactions found for this category yet.</p>
      )}
    </section>
  );
}
