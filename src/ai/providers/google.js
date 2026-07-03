function buildTransactionSummary(transactions, currency) {
  if (!transactions.length) {
    return 'No transactions yet.';
  }

  return transactions
    .map((transaction) => {
      const amount = new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(transaction.amount);
      return `- ${transaction.description} (${transaction.category}, ${transaction.date}): ${amount}`;
    })
    .join('\n');
}

function buildConversationHistory(history) {
  if (!history?.length) return '';
  return history
    .map((message) => `${message.role === 'assistant' ? 'Assistant' : 'User'}: ${message.text}`)
    .join('\n');
}

function buildPrompt(question, history, transactions, currency) {
  const transactionSummary = buildTransactionSummary(transactions, currency);
  const conversationHistory = buildConversationHistory(history);

  return `You are a friendly student expense assistant. Use the transaction history and conversation to answer the user's question clearly and concisely. Do not invent facts.

Transactions:
${transactionSummary}

Conversation:
${conversationHistory}

Question:
${question}

Answer:`;
}

export async function generateResponse({ question, history, context }) {
  const apiKey = process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    throw new Error('Missing GOOGLE_API_KEY environment variable.');
  }

  const model = process.env.GOOGLE_MODEL || 'text-bison-001';
  const apiUrl = process.env.GOOGLE_API_URL || `https://generativelanguage.googleapis.com/v1beta2/models/${model}:generateText`;

  const prompt = buildPrompt(question, history, context.transactions || [], context.currency || 'USD');
  const response = await fetch(`${apiUrl}?key=${apiKey}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      prompt: { text: prompt },
      temperature: 0.6,
      maxOutputTokens: 256,
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error?.message || 'Google AI request failed.');
  }

  return data?.candidates?.[0]?.output?.trim() || 'Google AI did not return a response.';
}
