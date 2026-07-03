const STORAGE_KEY = "mindfulspend-transactions";
const THEME_KEY = "mindfulspend-theme";
const CURRENCY_KEY = "mindfulspend-currency";
const form = document.getElementById("expense-form");
const assistantForm = document.getElementById("assistant-form");
const list = document.getElementById("transaction-list");
const totalSpentEl = document.getElementById("total-spent");
const monthlySpentEl = document.getElementById("monthly-spent");
const topCategoryEl = document.getElementById("top-category");
const assistantOutput = document.getElementById("assistant-output");
const clearAllButton = document.getElementById("clear-all");
const themeToggle = document.getElementById("theme-toggle");
const currencySelect = document.getElementById("currency-select");

let transactions = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
let selectedCurrency = localStorage.getItem(CURRENCY_KEY) || "USD";

function applyTheme(theme) {
  document.body.dataset.theme = theme;
  localStorage.setItem(THEME_KEY, theme);
  themeToggle.textContent = theme === "dark" ? "☀️ Light" : "🌙 Dark";
}

function seedDemoData() {
  if (transactions.length > 0) return;

  transactions = [
    { id: crypto.randomUUID(), description: "Lunch with team", amount: 18.4, category: "Food", date: "2026-06-15" },
    { id: crypto.randomUUID(), description: "Metro pass", amount: 12, category: "Transport", date: "2026-06-16" },
    { id: crypto.randomUUID(), description: "Streaming subscription", amount: 15, category: "Entertainment", date: "2026-06-18" },
    { id: crypto.randomUUID(), description: "Groceries", amount: 42.7, category: "Food", date: "2026-06-20" }
  ];

  saveTransactions();
}

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function currency(value) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: selectedCurrency }).format(value);
}

function inferCategory(text) {
  const normalized = text.toLowerCase();
  if (/(coffee|lunch|dinner|restaurant|grocery|snack|food|breakfast)/.test(normalized)) return "Food";
  if (/(train|uber|taxi|fuel|metro|bus|commute|parking)/.test(normalized)) return "Transport";
  if (/(rent|electric|internet|phone|utility|bill|subscription)/.test(normalized)) return "Bills";
  if (/(shop|amazon|clothes|shoes|gift)/.test(normalized)) return "Shopping";
  if (/(movie|game|concert|ticket|party)/.test(normalized)) return "Entertainment";
  if (/(doctor|pharmacy|medical|health)/.test(normalized)) return "Health";
  return "Other";
}

function updateCurrencySelection() {
  currencySelect.value = selectedCurrency;
}

function updateStats() {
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

  const topCategory = Object.entries(totalsByCategory).sort((a, b) => b[1] - a[1])[0]?.[0] || "—";

  totalSpentEl.textContent = currency(total);
  monthlySpentEl.textContent = currency(monthly);
  topCategoryEl.textContent = topCategory;
}

function renderTransactions() {
  if (!transactions.length) {
    list.innerHTML = '<li class="transaction-item">No expenses yet. Add your first one to start tracking.</li>';
    return;
  }

  list.innerHTML = transactions
    .slice()
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .map((item) => `
      <li class="transaction-item">
        <div class="transaction-meta">
          <strong>${item.description}</strong>
          <small>${item.category} • ${item.date}</small>
        </div>
        <strong>${currency(item.amount)}</strong>
      </li>
    `)
    .join("");
}

function buildInsight() {
  if (!transactions.length) {
    return "Add a few expenses and I can summarize your habits, spot your biggest category, and suggest a smarter budget.";
  }

  const total = transactions.reduce((sum, item) => sum + Number(item.amount), 0);
  const totalsByCategory = transactions.reduce((acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + Number(item.amount);
    return acc;
  }, {});

  const topCategory = Object.entries(totalsByCategory).sort((a, b) => b[1] - a[1])[0];
  const averageSpend = total / transactions.length;

  let advice = `You logged ${transactions.length} expenses for ${currency(total)} in total. `;
  advice += `Your average expense is ${currency(averageSpend)}. `;
  if (topCategory) {
    advice += `The largest category is ${topCategory[0]} at ${currency(topCategory[1])}. `;
  }

  if (total > 180) {
    advice += "Your spending is trending high, so a weekly cap could help you save more.";
  } else {
    advice += "You are keeping spending fairly balanced. A small review each week will keep it sustainable.";
  }

  return advice;
}

function answerQuestion(question) {
  const normalized = question.toLowerCase();
  if (normalized.includes("budget") || normalized.includes("save")) {
    return "A simple budget rule is to cap discretionary spending at 40% of your monthly total. Review your top category first and trim the next few impulse purchases.";
  }

  if (normalized.includes("category") || normalized.includes("where")) {
    const totalsByCategory = transactions.reduce((acc, item) => {
      acc[item.category] = (acc[item.category] || 0) + Number(item.amount);
      return acc;
    }, {});
    const entries = Object.entries(totalsByCategory).sort((a, b) => b[1] - a[1]);
    if (!entries.length) return "No category data yet.";
    return `Your biggest spending buckets are ${entries.map(([name, value]) => `${name} (${currency(value)})`).join(", ")}.`;
  }

  if (normalized.includes("summary") || normalized.includes("insight") || normalized.includes("trend")) {
    return buildInsight();
  }

  return buildInsight();
}

function render() {
  updateStats();
  renderTransactions();
  assistantOutput.textContent = buildInsight();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(form);
  const description = String(formData.get("description") || "").trim();
  const amount = Number(formData.get("amount") || 0);
  const category = String(formData.get("category") || inferCategory(description));
  const date = String(formData.get("date") || new Date().toISOString().slice(0, 10));
  const currency = String(formData.get("currency-select") || selectedCurrency);

  if (!description || amount <= 0) return;

  transactions.unshift({
    id: crypto.randomUUID(),
    description,
    amount,
    category,
    date,
    currency
  });

  saveTransactions();
  form.reset();
  document.getElementById("date").value = new Date().toISOString().slice(0, 10);
  selectedCurrency = localStorage.getItem(CURRENCY_KEY) || "USD";
  updateCurrencySelection();
  render();
});

assistantForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const input = document.getElementById("assistant-input");
  assistantOutput.textContent = answerQuestion(input.value);
  input.value = "";
});

clearAllButton.addEventListener("click", () => {
  transactions = [];
  saveTransactions();
  render();
});

const savedTheme = localStorage.getItem(THEME_KEY) || "dark";
applyTheme(savedTheme);

themeToggle.addEventListener("click", () => {
  const nextTheme = document.body.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(nextTheme);
});

currencySelect.addEventListener("change", (event) => {
  selectedCurrency = event.target.value;
  localStorage.setItem(CURRENCY_KEY, selectedCurrency);
  render();
});

seedDemoData();
updateCurrencySelection();
render();
