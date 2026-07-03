import { useEffect, useMemo, useState } from 'react';
import CategoryCard from './components/CategoryCard';
import CategoryDetails from './components/CategoryDetails';

const STORAGE_KEY = 'mindfulspend-transactions';
const THEME_KEY = 'mindfulspend-theme';
const CURRENCY_KEY = 'mindfulspend-currency';

function seedDemoData() {
  return [
    { id: crypto.randomUUID(), description: 'Lunch with team', amount: 18.4, category: 'Food', date: '2026-06-15' },
    { id: crypto.randomUUID(), description: 'Metro pass', amount: 12, category: 'Transport', date: '2026-06-16' },
    { id: crypto.randomUUID(), description: 'Streaming subscription', amount: 15, category: 'Entertainment', date: '2026-06-18' },
    { id: crypto.randomUUID(), description: 'Groceries', amount: 42.7, category: 'Food', date: '2026-06-20' },
  ];
}

function inferCategory(text) {
  const normalized = text.toLowerCase();
  if (/(coffee|lunch|dinner|restaurant|grocery|snack|food|breakfast)/.test(normalized)) return 'Food';
  if (/(train|uber|taxi|fuel|metro|bus|commute|parking)/.test(normalized)) return 'Transport';
  if (/(rent|electric|internet|phone|utility|bill|subscription)/.test(normalized)) return 'Bills';
  if (/(shop|amazon|clothes|shoes|gift)/.test(normalized)) return 'Shopping';
  if (/(movie|game|concert|ticket|party)/.test(normalized)) return 'Entertainment';
  if (/(doctor|pharmacy|medical|health)/.test(normalized)) return 'Health';
  return 'Other';
}

function formatCurrency(value, currency) {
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

function localAssistantReply(question, transactions, currency) {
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

export default function App() {
  const today = new Date().toISOString().slice(0, 10);

  const [transactions, setTransactions] = useState(() => {
    if (typeof window === 'undefined') return [];
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
    return seedDemoData();
  });

  const categoryOptions = ['Food', 'Transport', 'Bills', 'Shopping', 'Entertainment', 'Health', 'Other'];
  const categoryDescriptions = {
    Food: 'Meals, coffee, and groceries.',
    Transport: 'Fuel, metro, rides, and parking.',
    Bills: 'Subscriptions and monthly utilities.',
    Shopping: 'Clothes, gadgets, and gifts.',
    Entertainment: 'Movies, events, and subscriptions.',
    Health: 'Doctor visits, pharmacy, and wellness.',
    Other: 'Miscellaneous spending.',
  };

  // Force default theme to light to ensure the app loads in light mode by default.
  // This intentionally ignores any previously saved preference in localStorage.
  const [theme, setTheme] = useState('light');
  const [selectedCurrency, setSelectedCurrency] = useState(() => localStorage.getItem(CURRENCY_KEY) || 'USD');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [activeView, setActiveView] = useState('home');
  const [formData, setFormData] = useState({ description: '', amount: '', category: 'Food', date: today, currency: 'USD' });
  const [assistantInput, setAssistantInput] = useState('');
  const [assistantLoading, setAssistantLoading] = useState(false);
  const [assistantMessages, setAssistantMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hi, I can summarize your spending, find your biggest category, or suggest a simple budget.',
    },
  ]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    document.body.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(CURRENCY_KEY, selectedCurrency);
  }, [selectedCurrency]);

  const stats = useMemo(() => {
    const total = transactions.reduce((sum, item) => sum + Number(item.amount), 0);
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    const monthly = transactions.filter((item) => {
      const date = new Date(item.date);
      return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
    }).reduce((sum, item) => sum + Number(item.amount), 0);

    const totalsByCategory = transactions.reduce((acc, item) => {
      acc[item.category] = (acc[item.category] || 0) + Number(item.amount);
      return acc;
    }, {});

    const topCategory = Object.entries(totalsByCategory).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';

    return { total, monthly, topCategory };
  }, [transactions]);

  const handleSubmit = (event) => {
    event.preventDefault();
    const amount = Number(formData.amount);
    if (!formData.description.trim() || Number.isNaN(amount) || amount <= 0) return;

    const newEntry = {
      id: crypto.randomUUID(),
      description: formData.description.trim(),
      amount,
      category: formData.category,
      date: formData.date,
    };

    setTransactions((prev) => [newEntry, ...prev]);
    setFormData((prev) => ({ ...prev, description: '', amount: '', date: today, category: 'Food' }));
  };

  const openCategoryPage = (category) => {
    setSelectedCategory(category);
    setActiveView('categories');
  };

  const closeCategoryPage = () => {
    setSelectedCategory(null);
  };

  const handleNavClick = (view) => {
    setActiveView(view);
    if (view !== 'categories') {
      setSelectedCategory(null);
    }
  };

  const handleAssistantSubmit = async (event) => {
    event.preventDefault();
    const question = assistantInput.trim();
    if (!question) return;

    const newMessage = { id: crypto.randomUUID(), role: 'user', text: question };
    setAssistantMessages((prev) => [...prev, newMessage]);
    setAssistantInput('');
    setAssistantLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: question,
          messages: assistantMessages.map((message) => ({ role: message.role, content: message.text })),
          transactions,
          currency: selectedCurrency,
        }),
      });

      const data = await response.json();
      const assistantText = data.text || data.error || 'The AI service did not return a response.';
      const provider = data.provider || 'local';

      setAssistantMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: 'assistant', text: `${assistantText} (${provider} mode)` },
      ]);
    } catch (error) {
      setAssistantMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          text: 'Unable to connect to the AI service. Running local fallback instead.',
        },
      ]);
    } finally {
      setAssistantLoading(false);
    }
  };

  const clearAll = () => {
    setTransactions([]);
  };

  return (
    <div className="app-shell">
      <nav className="top-nav">
        <a className="brand" href="#home" onClick={(event) => { event.preventDefault(); handleNavClick('home'); }}>MindfulSpend AI</a>
        <div className="nav-links">
          <a className={activeView === 'home' ? 'active-nav' : ''} href="#home" onClick={(event) => { event.preventDefault(); handleNavClick('home'); }}>Home</a>
          <a className={activeView === 'categories' ? 'active-nav' : ''} href="#categories" onClick={(event) => { event.preventDefault(); handleNavClick('categories'); }}>Categories</a>
          <a className={activeView === 'about' ? 'active-nav' : ''} href="#about" onClick={(event) => { event.preventDefault(); handleNavClick('about'); }}>About</a>
        </div>
        <button className="theme-toggle" type="button" onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}>
          {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
        </button>
      </nav>

      <header id="home" className="hero">
        <div>
          <p className="eyebrow">AI Expense Tracker</p>
          <h1>MindfulSpend AI</h1>
          <p className="hero-copy">Track every expense, understand your habits, and get simple AI-powered suggestions in seconds.</p>
        </div>
        <button className="hero-ai-button" type="button" onClick={() => handleNavClick('ai')}>
          <span className="bot-nav-icon" aria-hidden="true">
            <span className="bot-face">
              <span className="bot-eye left"></span>
              <span className="bot-eye right"></span>
              <span className="bot-smile"></span>
            </span>
          </span>
          <span>
            <strong>Talk to AI</strong>
            <small>Smart insights and instant summaries</small>
          </span>
        </button>
      </header>

      <main className="layout" aria-hidden={activeView !== 'home'} style={{ display: activeView === 'home' ? 'grid' : 'none' }}>
        <section className="panel form-panel">
          <h2>Add a new expense</h2>
          <form onSubmit={handleSubmit}>
            <label>
              Description
              <input value={formData.description} onChange={(event) => setFormData((prev) => ({ ...prev, description: event.target.value }))} placeholder="Lunch with team" required />
            </label>
            <label>
              Amount
              <input value={formData.amount} onChange={(event) => setFormData((prev) => ({ ...prev, amount: event.target.value }))} type="number" step="0.01" min="0" placeholder="0.00" required />
            </label>
            <label>
              Category
              <select value={formData.category} onChange={(event) => setFormData((prev) => ({ ...prev, category: event.target.value }))}>
                <option value="Food">Food</option>
                <option value="Transport">Transport</option>
                <option value="Bills">Bills</option>
                <option value="Shopping">Shopping</option>
                <option value="Entertainment">Entertainment</option>
                <option value="Health">Health</option>
                <option value="Other">Other</option>
              </select>
            </label>
            <label>
              Date
              <input value={formData.date} onChange={(event) => setFormData((prev) => ({ ...prev, date: event.target.value }))} type="date" required />
            </label>
            <div className="form-row">
              <label>
                Currency
                <select value={selectedCurrency} onChange={(event) => setSelectedCurrency(event.target.value)}>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="JPY">JPY (¥)</option>
                  <option value="INR">INR (₹)</option>
                </select>
              </label>
              <button type="submit">Save expense</button>
            </div>
          </form>
        </section>

        <section id="all" className="panel overview-panel">
          <div className="stats-grid">
            <article className="stat-card">
              <span>Total spent</span>
              <strong>{formatCurrency(stats.total, selectedCurrency)}</strong>
            </article>
            <article className="stat-card">
              <span>This month</span>
              <strong>{formatCurrency(stats.monthly, selectedCurrency)}</strong>
            </article>
            <article className="stat-card">
              <span>Top category</span>
              <strong>{stats.topCategory}</strong>
            </article>
          </div>

          <div className="transaction-section">
            <div className="section-title-row">
              <h2>Recent expenses</h2>
              <button className="ghost-btn" type="button" onClick={clearAll}>Clear all</button>
            </div>
            <ul className="transaction-list">
              {transactions.length ? (
                transactions.slice().sort((a, b) => new Date(b.date) - new Date(a.date)).map((item) => (
                  <li className="transaction-item" key={item.id}>
                    <div className="transaction-meta">
                      <strong>{item.description}</strong>
                      <small>{item.category} • {item.date}</small>
                    </div>
                    <strong>{formatCurrency(item.amount, selectedCurrency)}</strong>
                  </li>
                ))
              ) : (
                <li className="transaction-item">No expenses yet. Add your first one to start tracking.</li>
              )}
            </ul>
          </div>
        </section>
      </main>

      {activeView === 'categories' && (
        <section id="categories" className="panel categories-page">
          <div className="section-title-row">
            <h2>Categories</h2>
            <span className="pill">Smart grouping</span>
          </div>
          <div className="category-grid">
            {categoryOptions.map((category) => (
              <CategoryCard
                key={category}
                category={category}
                description={categoryDescriptions[category]}
                onSelect={openCategoryPage}
              />
            ))}
          </div>

          {selectedCategory && (
            <div className="category-overlay">
              <CategoryDetails
                category={selectedCategory}
                transactions={transactions}
                currency={selectedCurrency}
                onBack={closeCategoryPage}
                formatCurrency={formatCurrency}
              />
            </div>
          )}
        </section>
      )}

      <section id="talk-to-ai" className="panel talk-ai-page" style={{ display: activeView === 'ai' ? 'block' : 'none' }}>
        <div className="talk-ai-heading">
          <div className="talk-ai-title">
            <span className="talk-ai-icon" aria-hidden="true">
              <span className="bot-face">
                <span className="bot-eye left"></span>
                <span className="bot-eye right"></span>
                <span className="bot-smile"></span>
              </span>
            </span>
            <div>
              <h2>Talk to AI</h2>
              <p>Ask for a spending summary, category breakdown, or simple budget advice.</p>
            </div>
          </div>
          <span className="pill">Smart spending chat</span>
        </div>

        <div className="chatbot-messages">
          {assistantMessages.map((message) => (
            <div className={`chat-message ${message.role}`} key={message.id}>
              {message.text}
            </div>
          ))}
        </div>

        <form className="chatbot-form" onSubmit={handleAssistantSubmit}>
          <input value={assistantInput} onChange={(event) => setAssistantInput(event.target.value)} placeholder="Ask about your spending" required disabled={assistantLoading} />
          <button type="submit" disabled={assistantLoading}>
            {assistantLoading ? 'Thinking...' : 'Send'}
          </button>
        </form>
      </section>

      <section id="about" className="panel about-panel" style={{ display: activeView === 'about' ? 'block' : 'none' }}>
        <h2>About MindfulSpend AI</h2>
        <p>This dashboard helps you understand your spending patterns at a glance. Add expenses, review your habits, and use the built-in insights to make smarter financial decisions.</p>
      </section>

    </div>
  );
}
