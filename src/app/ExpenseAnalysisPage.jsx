import { Pie, Bar, Line } from "react-chartjs-2";
import {
    Chart as ChartJS,
    ArcElement,
    BarElement,
    LineElement,
    CategoryScale,
    LinearScale,
    PointElement,
    Tooltip,
    Legend,
    Filler
} from "chart.js";
import { useEffect, useMemo, useState } from "react";
import useExpense from "../features/expenses/useExpense";
import { useSelector } from "react-redux";
import { paymentModes, categories } from "../components/categories";
import { PieChart, BarChart2, TrendingUp, Wallet, Layers, ChevronDown } from "lucide-react";
import {
    MONTHS,
    buildMonthOptions,
    formatSignedINR,
    getMonthLabelFromDate,
    parseDateParts,
    parseMonthFilter,
    sumAmountsINR,
    toPaise
} from "../lib/expenseUtils";

ChartJS.register(
    ArcElement,
    BarElement,
    LineElement,
    CategoryScale,
    LinearScale,
    PointElement,
    Tooltip,
    Legend,
    Filler
);

export default function ExpenseAnalysisPage() {
    const { expenses, loading, monthlySummary, summaryLoading } = useSelector((state) => state.expense);

    const [paymentType, setPaymentType] = useState("all");
    const [category, setCategory] = useState("all");
    const [transactionType, setTransactionType] = useState("all"); // "all", "DEBIT", "CREDIT"

    const expensesMonths = useMemo(() => buildMonthOptions(expenses), [expenses]);
    const defaultMonth = `${MONTHS[new Date().getMonth()]} ${new Date().getFullYear()}`;
    const hasCurrentMonthExpenses = expenses.some(
        (expense) => getMonthLabelFromDate(expense.date) === defaultMonth
    );
    const [monthFilter, setMonthFilter] = useState(
        hasCurrentMonthExpenses ? defaultMonth : "all"
    );

    const handlePaymentTypeChange = (e) => setPaymentType(e.target.value);
    const handleCategoryChange = (e) => setCategory(e.target.value);
    const handleMonthFilterChange = (e) => setMonthFilter(e.target.value);

    const filteredExpenses = expenses.filter((expense) => {
        const matchesCategory = category === "all" || expense.category === category;
        const matchesPaymentType = paymentType === "all" || expense.paymentType === paymentType;
        const matchesTxType = transactionType === "all" || (expense.transaction_type || "DEBIT") === transactionType;
        const matchesMonth =
            monthFilter === "all" || monthFilter === getMonthLabelFromDate(expense.date);
        return matchesCategory && matchesPaymentType && matchesTxType && matchesMonth;
    });

    const { getExpenses, getMonthlySummary } = useExpense();
    const [viewMode, setViewMode] = useState("monthly");

    useEffect(() => {
        if (!expenses || expenses.length === 0) {
            getExpenses();
        }
    }, []);

    const parsedMonth = useMemo(() => parseMonthFilter(monthFilter), [monthFilter]);

    useEffect(() => {
        if (parsedMonth) {
            getMonthlySummary(parsedMonth);
        }
    }, [parsedMonth]);

    const groupByCategory = () => {
        const catMapPaise = {};
        filteredExpenses.forEach(({ category: cat, amount }) => {
            catMapPaise[cat] = (catMapPaise[cat] || 0) + toPaise(amount);
        });
        const result = {};
        Object.entries(catMapPaise).forEach(([cat, paise]) => {
            result[cat] = paise / 100;
        });
        return result;
    };

    const groupByTime = () => {
        const timeMap = new Map();
        filteredExpenses.forEach(({ date, amount }) => {
            const parts = parseDateParts(date);
            if (!parts) return;

            const monthStr = String(parts.month).padStart(2, "0");
            const dayStr = String(parts.day).padStart(2, "0");
            const monthName = MONTHS[parts.month - 1];

            let key;
            let sortKey;
            if (viewMode === "monthly") {
                sortKey = `${parts.year}-${monthStr}`;
                key = `${monthName} ${parts.year}`;
            } else {
                sortKey = `${parts.year}-${monthStr}-${dayStr}`;
                key = `${monthName} ${parts.day}`;
            }
            if (!timeMap.has(sortKey)) {
                timeMap.set(sortKey, { displayKey: key, amountPaise: 0 });
            }
            timeMap.get(sortKey).amountPaise += toPaise(amount);
        });
        const sortedEntries = Array.from(timeMap.entries()).sort((a, b) => a[0].localeCompare(b[0]));
        const result = {};
        sortedEntries.forEach(([, { displayKey, amountPaise }]) => {
            result[displayKey] = amountPaise / 100;
        });
        return result;
    };

    if (loading === "get") {
        return (
            <main className="flex min-h-screen items-center justify-center p-4">
                <div className="space-y-3 text-center">
                    <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-emerald-600 border-t-transparent"></div>
                    <p className="text-sm font-semibold text-slate-600">Analyzing your expenses...</p>
                </div>
            </main>
        );
    }

    if (expenses.length === 0) {
        return (
            <main className="flex min-h-screen items-center justify-center p-4">
                <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                        <PieChart className="h-8 w-8" />
                    </div>
                    <h1 className="mb-2 text-xl font-bold text-slate-900">No expenses to analyze</h1>
                    <p className="text-sm text-slate-500">
                        Add your first expense to see category breakdowns and spending trends.
                    </p>
                </div>
            </main>
        );
    }

    const categoryData = groupByCategory();
    const timeData = groupByTime();
    const hasSubFilters =
        category !== "all" || paymentType !== "all" || transactionType !== "all";
    const hasMatchingSummary = Boolean(
        parsedMonth &&
            monthlySummary &&
            monthlySummary.year === parsedMonth.year &&
            monthlySummary.month === parsedMonth.month
    );

    const filteredDebits = sumAmountsINR(
        filteredExpenses,
        (e) => (e.transaction_type || "DEBIT") === "DEBIT"
    );
    const filteredCredits = sumAmountsINR(
        filteredExpenses,
        (e) => e.transaction_type === "CREDIT"
    );
    const filteredNet =
        (Math.round(filteredCredits * 100) - Math.round(filteredDebits * 100)) / 100;

    const useBackendMonthlyTotals = monthFilter !== "all" && !hasSubFilters && hasMatchingSummary;
    const totalExpenses = useBackendMonthlyTotals
        ? Number(monthlySummary.monthly_debit ?? 0)
        : filteredDebits;
    const totalIncome = useBackendMonthlyTotals
        ? Number(monthlySummary.monthly_credit ?? 0)
        : filteredCredits;
    const netSavings = useBackendMonthlyTotals
        ? Number(monthlySummary.monthly_net ?? 0)
        : filteredNet;
    const openingBalance = hasMatchingSummary ? Number(monthlySummary.opening_balance ?? 0) : 0;
    const closingBalance = hasMatchingSummary ? Number(monthlySummary.closing_balance ?? 0) : 0;

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: "bottom",
                labels: {
                    padding: 16,
                    usePointStyle: true,
                    font: {
                        size: 11,
                        family: "'Plus Jakarta Sans', sans-serif",
                        weight: "600"
                    }
                }
            },
            tooltip: {
                backgroundColor: "rgba(15, 23, 42, 0.9)",
                titleColor: "#f8fafc",
                bodyColor: "#f8fafc",
                borderColor: "rgba(255, 255, 255, 0.1)",
                borderWidth: 1,
                cornerRadius: 12,
                padding: 12,
                bodyFont: {
                    size: 13,
                    family: "'Plus Jakarta Sans', sans-serif"
                },
                titleFont: {
                    size: 13,
                    weight: "bold",
                    family: "'Plus Jakarta Sans', sans-serif"
                },
                callbacks: {
                    label: function (context) {
                        return ` ${context.label}: ₹${Number(context.parsed || context.raw).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;
                    }
                }
            }
        }
    };

    const pieChartData = {
        labels: Object.keys(categoryData),
        datasets: [
            {
                data: Object.values(categoryData),
                backgroundColor: [
                    "#10B981",
                    "#06B6D4",
                    "#6366F1",
                    "#8B5CF6",
                    "#EC4899",
                    "#F59E0B",
                    "#EF4444",
                    "#84CC16",
                    "#F97316"
                ],
                borderWidth: 2,
                borderColor: "#ffffff",
                hoverOffset: 6
            }
        ]
    };

    const barChartData = {
        labels: Object.keys(timeData),
        datasets: [
            {
                label: `${viewMode === "daily" ? "Daily" : "Monthly"} Volume`,
                data: Object.values(timeData),
                backgroundColor: "rgba(16, 185, 129, 0.85)",
                borderColor: "#10B981",
                borderWidth: 1,
                borderRadius: 8,
                borderSkipped: false
            }
        ]
    };

    const lineChartData = {
        labels: Object.keys(timeData),
        datasets: [
            {
                label: "Cashflow Trajectory",
                data: Object.values(timeData),
                borderColor: "#059669",
                backgroundColor: "rgba(16, 185, 129, 0.12)",
                fill: true,
                tension: 0.35,
                pointRadius: 4,
                pointHoverRadius: 7,
                pointBackgroundColor: "#059669",
                pointBorderColor: "#ffffff",
                pointBorderWidth: 2
            }
        ]
    };

    return (
        <main className="mx-auto max-w-6xl space-y-4 sm:space-y-6 px-3.5 py-4 pb-28 sm:px-6 sm:py-6">
            {/* Header & View Mode Switcher */}
            <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                        <span>Expense &amp; Cashflow Analytics</span>
                    </h1>
                    <p className="mt-0.5 text-xs sm:text-sm font-medium text-slate-500">
                        Breakdown of debits, credits, category distribution, and spending over time
                    </p>
                </div>

                <div className="grid grid-cols-2 sm:inline-flex items-center rounded-xl border border-slate-300/60 bg-slate-200/80 p-1 sm:self-auto">
                    <button
                        type="button"
                        onClick={() => setViewMode("monthly")}
                        className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                            viewMode === "monthly"
                                ? "bg-white text-slate-900 shadow-xs"
                                : "text-slate-600 hover:text-slate-900"
                        }`}
                    >
                        Monthly View
                    </button>
                    <button
                        type="button"
                        onClick={() => setViewMode("daily")}
                        className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                            viewMode === "daily"
                                ? "bg-white text-slate-900 shadow-xs"
                                : "text-slate-600 hover:text-slate-900"
                        }`}
                    >
                        Daily View
                    </button>
                </div>
            </header>

            {/* Filter Bar */}
            <section aria-label="Analytics filters" className="rounded-2xl border border-slate-200 bg-white p-2.5 sm:p-3 shadow-xs">
                <div className="grid grid-cols-2 gap-2 sm:gap-2.5 lg:grid-cols-4">
                    <div className="relative">
                        <select
                            aria-label="Filter by month"
                            value={monthFilter}
                            onChange={handleMonthFilterChange}
                            className="block w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2 sm:py-2.5 pl-3 pr-8 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                        >
                            <option value="all">All Months</option>
                            {expensesMonths.map((m) => (
                                <option key={m} value={m}>
                                    {m}
                                </option>
                            ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    </div>

                    <div className="relative">
                        <select
                            aria-label="Filter by category"
                            value={category}
                            onChange={handleCategoryChange}
                            className="block w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2 sm:py-2.5 pl-3 pr-8 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                        >
                            <option value="all">All Categories</option>
                            {categories.map((cat) => (
                                <option key={cat.label} value={cat.label}>
                                    {cat.label}
                                </option>
                            ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    </div>

                    <div className="relative">
                        <select
                            aria-label="Filter by transaction type"
                            value={transactionType}
                            onChange={(e) => setTransactionType(e.target.value)}
                            className="block w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2 sm:py-2.5 pl-3 pr-8 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                        >
                            <option value="all">All Types</option>
                            <option value="DEBIT">Expenses (Debit)</option>
                            <option value="CREDIT">Income (Credit)</option>
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    </div>

                    <div className="relative">
                        <select
                            aria-label="Filter by payment method"
                            value={paymentType}
                            onChange={handlePaymentTypeChange}
                            className="block w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2 sm:py-2.5 pl-3 pr-8 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                        >
                            <option value="all">All Methods</option>
                            {paymentModes.map((mode) => (
                                <option key={mode.value} value={mode.value}>
                                    {mode.label}
                                </option>
                            ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    </div>
                </div>
            </section>

            {/* KPI Cards */}
            <section aria-label="Summary metrics" className="space-y-2.5 sm:space-y-4">
                {monthFilter !== "all" && (
                    <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
                        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-5 shadow-xs">
                            <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                    <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-600 truncate">
                                        Opening Balance
                                    </p>
                                    <h2
                                        className={`mt-1 text-base sm:text-2xl font-extrabold truncate ${
                                            openingBalance < 0 ? "text-rose-600" : "text-slate-900"
                                        }`}
                                    >
                                        {summaryLoading && !hasMatchingSummary
                                            ? "..."
                                            : formatSignedINR(openingBalance)}
                                    </h2>
                                    <p className="mt-0.5 text-[10px] sm:text-xs text-slate-500 truncate">
                                        Before {monthFilter}
                                    </p>
                                </div>
                                <div className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-800 text-white shadow-sm">
                                    <Wallet className="h-5 w-5" />
                                </div>
                            </div>
                        </div>

                        <div className="rounded-2xl border border-blue-200 bg-white p-3.5 sm:p-5 shadow-xs">
                            <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                    <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-blue-700 truncate">
                                        Closing Balance
                                    </p>
                                    <h2
                                        className={`mt-1 text-base sm:text-2xl font-extrabold truncate ${
                                            closingBalance < 0 ? "text-rose-600" : "text-slate-900"
                                        }`}
                                    >
                                        {summaryLoading && !hasMatchingSummary
                                            ? "..."
                                            : formatSignedINR(closingBalance)}
                                    </h2>
                                    <p className="mt-0.5 text-[10px] sm:text-xs text-slate-500 truncate">
                                        Opening + Net
                                    </p>
                                </div>
                                <div className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
                                    <Layers className="h-5 w-5" />
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-2 gap-2.5 sm:gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-rose-200 bg-white p-3.5 sm:p-5 shadow-xs">
                        <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                                <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-rose-700 truncate">
                                    Debits
                                </p>
                                <h2 className="mt-1 text-base sm:text-2xl font-extrabold text-slate-900 truncate">
                                    {formatSignedINR(totalExpenses)}
                                </h2>
                            </div>
                            <div className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-600 text-white shadow-sm">
                                <Wallet className="h-5 w-5" />
                            </div>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-emerald-200 bg-white p-3.5 sm:p-5 shadow-xs">
                        <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                                <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-emerald-700 truncate">
                                    Credits
                                </p>
                                <h2 className="mt-1 text-base sm:text-2xl font-extrabold text-emerald-700 truncate">
                                    {formatSignedINR(totalIncome)}
                                </h2>
                            </div>
                            <div className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
                                <TrendingUp className="h-5 w-5" />
                            </div>
                        </div>
                    </div>

                    <div className="col-span-2 sm:col-span-1 rounded-2xl border border-blue-200 bg-white p-3.5 sm:p-5 shadow-xs">
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex w-full sm:block items-center justify-between gap-2 min-w-0">
                                <div>
                                    <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-blue-700">
                                        {monthFilter !== "all" && !hasSubFilters
                                            ? "Monthly Net"
                                            : hasSubFilters
                                              ? "Filtered Net"
                                              : "Net Cash Savings"}
                                    </p>
                                    <p className="hidden sm:block mt-0.5 text-xs text-slate-500">Credits minus Debits</p>
                                </div>
                                <h2
                                    className={`sm:mt-1 text-base sm:text-2xl font-extrabold ${
                                        netSavings >= 0 ? "text-slate-900" : "text-rose-600"
                                    }`}
                                >
                                    {formatSignedINR(netSavings)}
                                </h2>
                            </div>
                            <div className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
                                <Layers className="h-5 w-5" />
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Charts Grid */}
            <section aria-label="Charts" className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
                    <h2 className="mb-3 sm:mb-4 flex items-center gap-2 text-sm sm:text-base font-bold text-slate-900">
                        <PieChart className="h-4 w-4 text-emerald-600" />
                        <span>Category Breakdown</span>
                    </h2>
                    <div className="h-64 sm:h-72">
                        <Pie data={pieChartData} options={chartOptions} />
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
                    <h2 className="mb-3 sm:mb-4 flex items-center gap-2 text-sm sm:text-base font-bold text-slate-900">
                        <BarChart2 className="h-4 w-4 text-emerald-600" />
                        <span>{viewMode === "daily" ? "Daily" : "Monthly"} Expenditure</span>
                    </h2>
                    <div className="h-64 sm:h-72">
                        <Bar data={barChartData} options={chartOptions} />
                    </div>
                </div>
            </section>

            {/* Full Width Line Chart */}
            <section aria-label="Spending trajectory chart" className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
                <h2 className="mb-3 sm:mb-4 flex items-center gap-2 text-sm sm:text-base font-bold text-slate-900">
                    <TrendingUp className="h-4 w-4 text-emerald-600" />
                    <span>Spending Trajectory</span>
                </h2>
                <div className="h-64 sm:h-72">
                    <Line data={lineChartData} options={chartOptions} />
                </div>
            </section>
        </main>
    );
}