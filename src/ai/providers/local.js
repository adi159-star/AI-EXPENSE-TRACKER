export function formatCurrency(value, currency) {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(value);
}

function buildInsight(transactions, currency) {
  if (!transactions.length) {
    return 'Add a few expenses and I can summarize your habits, spot your biggest category, and suggest a smarter budget.';
  }

  const total = transactions.reduce((sum, item) => sum + Number(item.amount), 0);
  const totalsByCategory = transactions.reduce((acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + Number(item.amount);
    return acc;
  }, {});

  const topCategory = Object.entries(totalsByCategory).sort((a, b) => b[1] - a[1])[0];
  const averageSpend = total / transactions.length;

  let advice = `You logged ${transactions.length} expenses for ${formatCurrency(total, currency)} in total. `;
  advice += `Your average expense is ${formatCurrency(averageSpend, currency)}. `;
  if (topCategory) {
    advice += `The largest category is ${topCategory[0]} at ${formatCurrency(topCategory[1], currency)}. `;
  }

  if (total > 180) {
    advice += 'Your spending is trending high, so a weekly cap could help you save more.';
  } else {
    advice += 'You are keeping spending fairly balanced. A small review each week will keep it sustainable.';
  }

  return advice;
}

function answerQuestion(question, transactions, currency) {
  const normalized = question.toLowerCase();
  if (normalized.includes('budget') || normalized.includes('save') || normalized.includes('spend')) {
    return 'A simple budget rule is to cap discretionary spending at 40% of your monthly total. Review your top category first and trim impulse purchases around it.';
  }

  if (normalized.includes('category') || normalized.includes('where') || normalized.includes('largest') || normalized.includes('top')) {
    const totalsByCategory = transactions.reduce((acc, item) => {
      acc[item.category] = (acc[item.category] || 0) + Number(item.amount);
      return acc;
    }, {});
    const entries = Object.entries(totalsByCategory).sort((a, b) => b[1] - a[1]);
    if (!entries.length) return 'No category data yet. Add an expense to get a category breakdown.';
    return `Your biggest spending buckets are ${entries.map(([name, value]) => `${name} (${formatCurrency(value, currency)})`).join(', ')}.`;
  }

  if (normalized.includes('summary') || normalized.includes('overview') || normalized.includes('insight') || normalized.includes('trend') || normalized.includes('review')) {
    return buildInsight(transactions, currency);
  }

  return buildInsight(transactions, currency);
}

export function localAssistantResponse(question, transactions, currency) {
  const normalized = question.trim().toLowerCase();

  if (!normalized) {
    return 'Please ask a question about your spending, budgets, or categories.';
  }

  if (!transactions.length) {
    return 'I can help with budgeting advice and expense summaries once you add your first expenses.';
  }

  if (/(budget|save|saving|spending|money|plan)/.test(normalized)) {
    return answerQuestion(question, transactions, currency);
  }

  if (/(category|where|largest|top|most)/.test(normalized)) {
    return answerQuestion(question, transactions, currency);
  }

  if (/(summary|overview|insight|review|trend)/.test(normalized)) {
    return answerQuestion(question, transactions, currency);
  }

  if (/(food|transport|bills|shopping|entertainment|health)/.test(normalized)) {
    const totalsByCategory = transactions.reduce((acc, item) => {
      acc[item.category] = (acc[item.category] || 0) + Number(item.amount);
      return acc;
    }, {});
    const categories = Object.entries(totalsByCategory)
      .map(([name, value]) => `${name}: ${formatCurrency(value, currency)}`)
      .join(', ');
    return `Here are your current category totals: ${categories}.`;
  }

  return 'I can help with your spending habits, budget guidance, and category breakdowns. Try asking for a summary or your biggest spending category.';
}

export async function generateResponse({ question, history, context }) {
  return localAssistantResponse(question, context.transactions || [], context.currency || 'USD');
}
