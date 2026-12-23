import { Doughnut, Bar, Line } from "react-chartjs-2";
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
import { createPortal } from "react-dom";
import useExpense from "../features/expenses/useExpense";
import { useSelector } from "react-redux";
import { paymentModes, categories } from "../components/categories";
import {
    PieChart,
    BarChart2,
    TrendingUp,
    Wallet,
    Layers,
    ChevronDown,
    ChevronRight,
    ArrowDownRight,
    ArrowUpRight,
    RotateCcw,
    CreditCard,
    X,
    Package,
    Filter
} from "lucide-react";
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

const CATEGORY_COLORS = {
    Food: "#10B981",
    Transport: "#0EA5E9",
    Entertainment: "#8B5CF6",
    Utilities: "#F59E0B",
    Shopping: "#F43F5E",
    Health: "#EC4899",
    Rent: "#6366F1",
    Salary: "#059669",
    Freelance: "#14B8A6",
    Investment: "#2563EB",
    Refund: "#22C55E",
    Gift: "#A855F7",
    Other: "#64748B"
};

const FALLBACK_COLORS = [
    "#10B981",
    "#06B6D4",
    "#6366F1",
    "#8B5CF6",
    "#EC4899",
    "#F59E0B",
    "#EF4444",
    "#84CC16",
    "#F97316"
];

const formatCompactINR = (value) => {
    const num = Number(value || 0);
    const abs = Math.abs(num);
    const sign = num < 0 ? "-" : "";
    if (abs >= 10000000) return `${sign}₹${(abs / 10000000).toFixed(1)}Cr`;
    if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(1)}L`;
    if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(abs >= 10000 ? 0 : 1)}k`;
    return `${sign}₹${abs.toFixed(0)}`;
};

const formatTooltipAmount = (value) =>
    formatSignedINR(Number.isFinite(Number(value)) ? Number(value) : 0);

const getTxType = (expense) => expense?.transaction_type || "DEBIT";

const formatShortDate = (dateValue) => {
    const parts = parseDateParts(dateValue);
    if (!parts) return "";
    return `${String(parts.day).padStart(2, "0")} ${MONTHS[parts.month - 1]} '${String(parts.year).slice(-2)}`;
};

export default function ExpenseAnalysisPage() {
    const { expenses, loading, monthlySummary, summaryLoading } = useSelector((state) => state.expense);

    const [paymentType, setPaymentType] = useState("all");
    const [category, setCategory] = useState("all");
    const [transactionType, setTransactionType] = useState("all"); // "all", "DEBIT", "CREDIT"
    const [categoryTypeTab, setCategoryTypeTab] = useState("DEBIT"); // keeps Debit & Credit separated in the doughnut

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

    const activeCategoryType = transactionType === "all" ? categoryTypeTab : transactionType;

    const resetFilters = () => {
        setCategory("all");
        setPaymentType("all");
        setTransactionType("all");
        setMonthFilter("all");
    };

    const filteredExpenses = useMemo(
        () =>
            expenses.filter((expense) => {
                const matchesCategory = category === "all" || expense.category === category;
                const matchesPaymentType = paymentType === "all" || expense.paymentType === paymentType;
                const matchesTxType =
                    transactionType === "all" || getTxType(expense) === transactionType;
                const matchesMonth =
                    monthFilter === "all" || monthFilter === getMonthLabelFromDate(expense.date);
                return matchesCategory && matchesPaymentType && matchesTxType && matchesMonth;
            }),
        [expenses, category, paymentType, transactionType, monthFilter]
    );

    const { getExpenses, getMonthlySummary } = useExpense();
    const [viewMode, setViewMode] = useState("daily");
    const [selectedCategoryDetail, setSelectedCategoryDetail] = useState(null);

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

    const categoryBreakdown = useMemo(() => {
        const items = filteredExpenses.filter((e) => getTxType(e) === activeCategoryType);
        const catMapPaise = {};
        let totalPaise = 0;

        items.forEach(({ category: cat, amount }) => {
            const label = cat || "Other";
            const paise = toPaise(amount);
            catMapPaise[label] = (catMapPaise[label] || 0) + paise;
            totalPaise += paise;
        });

        const entries = Object.entries(catMapPaise)
            .sort((a, b) => b[1] - a[1])
            .map(([label, paise], idx) => ({
                label,
                amount: paise / 100,
                percent: totalPaise > 0 ? (paise / totalPaise) * 100 : 0,
                color: CATEGORY_COLORS[label] || FALLBACK_COLORS[idx % FALLBACK_COLORS.length]
            }));

        return { entries, total: totalPaise / 100, count: items.length };
    }, [filteredExpenses, activeCategoryType]);

    const timeSeries = useMemo(() => {
        const timeMap = new Map();
        filteredExpenses.forEach((expense) => {
            const parts = parseDateParts(expense.date);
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
                timeMap.set(sortKey, { displayKey: key, debitPaise: 0, creditPaise: 0 });
            }

            const entry = timeMap.get(sortKey);
            const paise = toPaise(expense.amount);
            if (getTxType(expense) === "CREDIT") {
                entry.creditPaise += paise;
            } else {
                entry.debitPaise += paise;
            }
        });

        const sortedEntries = Array.from(timeMap.entries()).sort((a, b) => a[0].localeCompare(b[0]));
        return {
            labels: sortedEntries.map(([, e]) => e.displayKey),
            debits: sortedEntries.map(([, e]) => e.debitPaise / 100),
            credits: sortedEntries.map(([, e]) => e.creditPaise / 100),
            nets: sortedEntries.map(([, e]) => (e.creditPaise - e.debitPaise) / 100)
        };
    }, [filteredExpenses, viewMode]);

    const paymentBreakdown = useMemo(() => {
        const modeMap = new Map();
        paymentModes.forEach((mode) => {
            modeMap.set(mode.value, {
                value: mode.value,
                label: mode.label,
                debitPaise: 0,
                creditPaise: 0,
                count: 0
            });
        });

        filteredExpenses.forEach((expense) => {
            const rawKey = expense.paymentType || "Other";
            if (!modeMap.has(rawKey)) {
                modeMap.set(rawKey, {
                    value: rawKey,
                    label: rawKey,
                    debitPaise: 0,
                    creditPaise: 0,
                    count: 0
                });
            }
            const entry = modeMap.get(rawKey);
            const paise = toPaise(expense.amount);
            if (getTxType(expense) === "CREDIT") {
                entry.creditPaise += paise;
            } else {
                entry.debitPaise += paise;
            }
            entry.count += 1;
        });

        return Array.from(modeMap.values())
            .filter((entry) => entry.count > 0)
            .map((entry) => ({
                ...entry,
                debit: entry.debitPaise / 100,
                credit: entry.creditPaise / 100,
                total: (entry.debitPaise + entry.creditPaise) / 100
            }))
            .sort((a, b) => b.total - a.total);
    }, [filteredExpenses]);

    const insights = useMemo(() => {
        let largestDebit = null;
        let largestCredit = null;
        let debitPaise = 0;
        let creditPaise = 0;
        let debitCountLocal = 0;
        let creditCountLocal = 0;

        filteredExpenses.forEach((expense) => {
            const paise = toPaise(expense.amount);
            if (getTxType(expense) === "CREDIT") {
                creditPaise += paise;
                creditCountLocal += 1;
                if (!largestCredit || paise > toPaise(largestCredit.amount)) {
                    largestCredit = expense;
                }
            } else {
                debitPaise += paise;
                debitCountLocal += 1;
                if (!largestDebit || paise > toPaise(largestDebit.amount)) {
                    largestDebit = expense;
                }
            }
        });

        return {
            largestDebit,
            largestCredit,
            avgDebit: debitCountLocal > 0 ? debitPaise / 100 / debitCountLocal : 0,
            avgCredit: creditCountLocal > 0 ? creditPaise / 100 / creditCountLocal : 0,
            debitCount: debitCountLocal,
            creditCount: creditCountLocal
        };
    }, [filteredExpenses]);

    // Lock body scroll and support Escape key when category transactions modal is open
    useEffect(() => {
        if (!selectedCategoryDetail) {
            document.body.style.overflow = "unset";
            return;
        }
        document.body.style.overflow = "hidden";
        const handleKeyDown = (e) => {
            if (e.key === "Escape") setSelectedCategoryDetail(null);
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            document.body.style.overflow = "unset";
        };
    }, [selectedCategoryDetail]);

    const selectedCategoryTransactions = useMemo(() => {
        if (!selectedCategoryDetail) return [];
        const toDateRank = (d) => {
            const parts = parseDateParts(d);
            if (!parts) return 0;
            return parts.year * 10000 + parts.month * 100 + parts.day;
        };
        return filteredExpenses
            .filter(
                (e) =>
                    (e.category || "Other") === selectedCategoryDetail &&
                    getTxType(e) === activeCategoryType
            )
            .sort((a, b) => toDateRank(b.date) - toDateRank(a.date));
    }, [selectedCategoryDetail, filteredExpenses, activeCategoryType]);

    const selectedCategoryTotal = useMemo(
        () => sumAmountsINR(selectedCategoryTransactions),
        [selectedCategoryTransactions]
    );

    const selectedCategoryMeta = useMemo(() => {
        if (!selectedCategoryDetail) return null;
        return (
            categories.find((c) => c.label === selectedCategoryDetail) || {
                label: selectedCategoryDetail,
                icon: Package,
                gradient: "from-slate-500 to-slate-700",
                badgeBg: "bg-slate-100 text-slate-700 border-slate-200"
            }
        );
    }, [selectedCategoryDetail]);

    if (loading === "get") {
        return (
            <main className="flex min-h-[calc(100vh-4.5rem)] items-center justify-center p-4">
                <div className="space-y-3 text-center">
                    <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-emerald-600 border-t-transparent"></div>
                    <p className="text-sm font-semibold text-slate-600">Analyzing your expenses...</p>
                </div>
            </main>
        );
    }

    if (expenses.length === 0) {
        return (
            <main className="flex min-h-[calc(100vh-4.5rem)] items-center justify-center p-4">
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

    const hasSubFilters =
        category !== "all" || paymentType !== "all" || transactionType !== "all";
    const hasAnyFilter = hasSubFilters || monthFilter !== "all";
    const hasMatchingSummary = Boolean(
        parsedMonth &&
            monthlySummary &&
            monthlySummary.year === parsedMonth.year &&
            monthlySummary.month === parsedMonth.month
    );

    const debitItems = filteredExpenses.filter((e) => getTxType(e) === "DEBIT");
    const creditItems = filteredExpenses.filter((e) => getTxType(e) === "CREDIT");
    const debitCount = debitItems.length;
    const creditCount = creditItems.length;

    const filteredDebits = sumAmountsINR(debitItems);
    const filteredCredits = sumAmountsINR(creditItems);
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

    const hasBothFlowTotals = totalIncome > 0;
    const savingsRate = hasBothFlowTotals ? (netSavings / totalIncome) * 100 : null;
    const spendRatio = hasBothFlowTotals ? (totalExpenses / totalIncome) * 100 : null;

    const baseTooltip = {
        backgroundColor: "rgba(15, 23, 42, 0.92)",
        titleColor: "#f8fafc",
        bodyColor: "#f8fafc",
        borderColor: "rgba(255, 255, 255, 0.1)",
        borderWidth: 1,
        cornerRadius: 12,
        padding: 12,
        bodyFont: {
            size: 12,
            family: "'Plus Jakarta Sans', sans-serif"
        },
        titleFont: {
            size: 12,
            weight: "bold",
            family: "'Plus Jakarta Sans', sans-serif"
        }
    };

    const doughnutOptions = {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "62%",
        onClick: (_event, elements) => {
            if (!elements || elements.length === 0) return;
            const index = elements[0].index;
            const clicked = categoryBreakdown.entries[index];
            if (clicked) setSelectedCategoryDetail(clicked.label);
        },
        onHover: (event, elements) => {
            if (event?.native?.target) {
                event.native.target.style.cursor = elements.length > 0 ? "pointer" : "default";
            }
        },
        plugins: {
            legend: { display: false },
            tooltip: {
                ...baseTooltip,
                callbacks: {
                    label: (context) => {
                        const value = Number(context.parsed ?? context.raw ?? 0);
                        const pct =
                            categoryBreakdown.total > 0
                                ? ((value / categoryBreakdown.total) * 100).toFixed(1)
                                : "0.0";
                        return ` ${context.label}: ${formatTooltipAmount(value)} (${pct}%)`;
                    }
                }
            }
        }
    };

    const cartesianOptions = {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
            mode: "index",
            intersect: false
        },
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
                ...baseTooltip,
                callbacks: {
                    label: (context) => {
                        const value = context.parsed?.y ?? context.raw ?? 0;
                        return ` ${context.dataset.label}: ${formatTooltipAmount(value)}`;
                    }
                }
            }
        },
        scales: {
            x: {
                grid: { display: false },
                ticks: {
                    font: { size: 11, family: "'Plus Jakarta Sans', sans-serif", weight: "600" },
                    color: "#64748b"
                }
            },
            y: {
                beginAtZero: true,
                grid: { color: "rgba(148, 163, 184, 0.16)" },
                ticks: {
                    font: { size: 11, family: "'Plus Jakarta Sans', sans-serif", weight: "600" },
                    color: "#64748b",
                    callback: (value) => formatCompactINR(value)
                }
            }
        }
    };

    const lineChartOptions = {
        ...cartesianOptions,
        scales: {
            ...cartesianOptions.scales,
            y: {
                ...cartesianOptions.scales.y,
                beginAtZero: transactionType !== "all"
            }
        }
    };

    const doughnutChartData = {
        labels: categoryBreakdown.entries.map((e) => e.label),
        datasets: [
            {
                data: categoryBreakdown.entries.map((e) => e.amount),
                backgroundColor: categoryBreakdown.entries.map((e) => e.color),
                borderWidth: 2,
                borderColor: "#ffffff",
                hoverOffset: 6
            }
        ]
    };

    const barDatasets = [];
    if (transactionType !== "CREDIT") {
        barDatasets.push({
            label: "Debits (Expenses)",
            data: timeSeries.debits,
            backgroundColor: "rgba(244, 63, 94, 0.85)",
            borderColor: "#E11D48",
            borderWidth: 1,
            borderRadius: 6,
            borderSkipped: false
        });
    }
    if (transactionType !== "DEBIT") {
        barDatasets.push({
            label: "Credits (Income)",
            data: timeSeries.credits,
            backgroundColor: "rgba(16, 185, 129, 0.85)",
            borderColor: "#059669",
            borderWidth: 1,
            borderRadius: 6,
            borderSkipped: false
        });
    }

    const barChartData = {
        labels: timeSeries.labels,
        datasets: barDatasets
    };

    const lineDatasets = [];
    if (transactionType !== "CREDIT") {
        lineDatasets.push({
            label: "Debits (Expenses)",
            data: timeSeries.debits,
            borderColor: "#E11D48",
            backgroundColor: "rgba(244, 63, 94, 0.08)",
            fill: transactionType === "DEBIT",
            tension: 0.35,
            pointRadius: 3.5,
            pointHoverRadius: 6,
            pointBackgroundColor: "#E11D48",
            pointBorderColor: "#ffffff",
            pointBorderWidth: 2
        });
    }
    if (transactionType !== "DEBIT") {
        lineDatasets.push({
            label: "Credits (Income)",
            data: timeSeries.credits,
            borderColor: "#059669",
            backgroundColor: "rgba(16, 185, 129, 0.1)",
            fill: transactionType === "CREDIT",
            tension: 0.35,
            pointRadius: 3.5,
            pointHoverRadius: 6,
            pointBackgroundColor: "#059669",
            pointBorderColor: "#ffffff",
            pointBorderWidth: 2
        });
    }
    if (transactionType === "all") {
        lineDatasets.push({
            label: "Net Cashflow",
            data: timeSeries.nets,
            borderColor: "#2563EB",
            backgroundColor: "transparent",
            borderDash: [5, 5],
            fill: false,
            tension: 0.35,
            pointRadius: 3,
            pointHoverRadius: 6,
            pointBackgroundColor: "#2563EB",
            pointBorderColor: "#ffffff",
            pointBorderWidth: 2
        });
    }

    const lineChartData = {
        labels: timeSeries.labels,
        datasets: lineDatasets
    };

    const barChartTitle =
        transactionType === "DEBIT"
            ? `${viewMode === "daily" ? "Daily" : "Monthly"} Debits`
            : transactionType === "CREDIT"
              ? `${viewMode === "daily" ? "Daily" : "Monthly"} Credits`
              : `${viewMode === "daily" ? "Daily" : "Monthly"} Debits vs Credits`;

    const paymentDatasets = [];
    if (transactionType !== "CREDIT") {
        paymentDatasets.push({
            label: "Debits",
            data: paymentBreakdown.map((p) => p.debit),
            backgroundColor: "rgba(244, 63, 94, 0.85)",
            borderColor: "#E11D48",
            borderWidth: 1,
            borderRadius: 6,
            borderSkipped: false
        });
    }
    if (transactionType !== "DEBIT") {
        paymentDatasets.push({
            label: "Credits",
            data: paymentBreakdown.map((p) => p.credit),
            backgroundColor: "rgba(16, 185, 129, 0.85)",
            borderColor: "#059669",
            borderWidth: 1,
            borderRadius: 6,
            borderSkipped: false
        });
    }

    const paymentChartData = {
        labels: paymentBreakdown.map((p) => p.label),
        datasets: paymentDatasets
    };

    const paymentChartOptions = {
        ...cartesianOptions,
        indexAxis: "y",
        scales: {
            x: {
                beginAtZero: true,
                grid: { color: "rgba(148, 163, 184, 0.16)" },
                ticks: {
                    font: { size: 11, family: "'Plus Jakarta Sans', sans-serif", weight: "600" },
                    color: "#64748b",
                    callback: (value) => formatCompactINR(value)
                }
            },
            y: {
                grid: { display: false },
                ticks: {
                    font: { size: 11, family: "'Plus Jakarta Sans', sans-serif", weight: "600" },
                    color: "#334155"
                }
            }
        },
        plugins: {
            ...cartesianOptions.plugins,
            tooltip: {
                ...baseTooltip,
                callbacks: {
                    label: (context) => {
                        const value = context.parsed?.x ?? context.raw ?? 0;
                        return ` ${context.dataset.label}: ${formatTooltipAmount(value)}`;
                    }
                }
            }
        }
    };

    const lineChartTitle =
        transactionType === "DEBIT"
            ? "Debit Trend"
            : transactionType === "CREDIT"
              ? "Credit Trend"
              : "Debit, Credit & Net Cashflow Trend";

    return (
        <main className="mx-auto max-w-6xl space-y-4 sm:space-y-6 px-3.5 py-4 pb-28 sm:px-6 sm:py-6">
            {/* Header & View Mode Switcher */}
            <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                        <span>Expense &amp; Cashflow Analytics</span>
                    </h1>
                    <p className="mt-0.5 text-xs sm:text-sm font-medium text-slate-500">
                        Separate tracking for debits, credits, net cashflow, and category distribution
                    </p>
                </div>

                <div className="grid grid-cols-2 sm:inline-flex items-center rounded-xl border border-slate-300/60 bg-slate-200/80 p-1 sm:self-auto">
                    <button
                        type="button"
                        onClick={() => setViewMode("daily")}
                        className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                            viewMode === "daily"
                                ? "bg-white text-slate-900 shadow-xs"
                                : "text-slate-600 hover:text-slate-900"
                        }`}
                    >
                        Daily View
                    </button>
                    <button
                        type="button"
                        onClick={() => setViewMode("monthly")}
                        className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                            viewMode === "monthly"
                                ? "bg-white text-slate-900 shadow-xs"
                                : "text-slate-600 hover:text-slate-900"
                        }`}
                    >
                        Monthly View
                    </button>
                </div>
            </header>

            {/* Filter Bar */}
            <section aria-label="Analytics filters" className="rounded-2xl border border-slate-200 bg-white p-2.5 sm:p-3 shadow-xs space-y-2.5">
                <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
                    {/* Quick Transaction Type Segmented Switcher */}
                    <div
                        role="group"
                        aria-label="Transaction type filter"
                        className="grid grid-cols-3 sm:inline-flex items-center rounded-xl border border-slate-200 bg-slate-100 p-1 shrink-0"
                    >
                        <button
                            type="button"
                            onClick={() => setTransactionType("all")}
                            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                                transactionType === "all"
                                    ? "bg-white text-slate-900 shadow-xs"
                                    : "text-slate-600 hover:text-slate-900"
                            }`}
                        >
                            All
                        </button>
                        <button
                            type="button"
                            onClick={() => setTransactionType("DEBIT")}
                            className={`inline-flex items-center justify-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                                transactionType === "DEBIT"
                                    ? "bg-rose-600 text-white shadow-xs"
                                    : "text-slate-600 hover:text-rose-700"
                            }`}
                        >
                            <ArrowDownRight className="h-3.5 w-3.5 shrink-0" />
                            <span>Debits</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setTransactionType("CREDIT")}
                            className={`inline-flex items-center justify-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                                transactionType === "CREDIT"
                                    ? "bg-emerald-600 text-white shadow-xs"
                                    : "text-slate-600 hover:text-emerald-700"
                            }`}
                        >
                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                            <span>Credits</span>
                        </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center lg:flex-1 lg:justify-end">
                        <div className="relative sm:min-w-[140px]">
                            <select
                                aria-label="Filter by month"
                                value={monthFilter}
                                onChange={handleMonthFilterChange}
                                className="block w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2 pl-3 pr-8 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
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

                        <div className="relative sm:min-w-[150px]">
                            <select
                                aria-label="Filter by category"
                                value={category}
                                onChange={handleCategoryChange}
                                className="block w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2 pl-3 pr-8 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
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

                        <div className="relative col-span-2 sm:col-span-1 sm:min-w-[150px]">
                            <select
                                aria-label="Filter by payment method"
                                value={paymentType}
                                onChange={handlePaymentTypeChange}
                                className="block w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2 pl-3 pr-8 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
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

                        {hasAnyFilter && (
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer"
                            >
                                <RotateCcw className="h-3.5 w-3.5" />
                                <span>Reset</span>
                            </button>
                        )}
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
                                    Debits (Out)
                                </p>
                                <h2 className="mt-1 text-base sm:text-2xl font-extrabold text-slate-900 truncate">
                                    {formatSignedINR(totalExpenses)}
                                </h2>
                                <p className="mt-0.5 text-[10px] sm:text-xs text-slate-500 truncate">
                                    {debitCount} {debitCount === 1 ? "debit" : "debits"}
                                    {spendRatio !== null ? ` · ${spendRatio.toFixed(0)}% of credits` : ""}
                                </p>
                            </div>
                            <div className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-600 text-white shadow-sm">
                                <ArrowDownRight className="h-5 w-5" />
                            </div>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-emerald-200 bg-white p-3.5 sm:p-5 shadow-xs">
                        <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                                <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-emerald-700 truncate">
                                    Credits (In)
                                </p>
                                <h2 className="mt-1 text-base sm:text-2xl font-extrabold text-emerald-700 truncate">
                                    {formatSignedINR(totalIncome)}
                                </h2>
                                <p className="mt-0.5 text-[10px] sm:text-xs text-slate-500 truncate">
                                    {creditCount} {creditCount === 1 ? "credit" : "credits"}
                                </p>
                            </div>
                            <div className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
                                <ArrowUpRight className="h-5 w-5" />
                            </div>
                        </div>
                    </div>

                    <div className="col-span-2 sm:col-span-1 rounded-2xl border border-blue-200 bg-white p-3.5 sm:p-5 shadow-xs">
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex w-full sm:block items-center justify-between gap-2 min-w-0">
                                <div className="min-w-0">
                                    <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-blue-700">
                                        {monthFilter !== "all" && !hasSubFilters
                                            ? "Monthly Net"
                                            : hasSubFilters
                                              ? "Filtered Net"
                                              : "Net Cash Savings"}
                                    </p>
                                    <p className="mt-0.5 text-[10px] sm:text-xs text-slate-500 truncate">
                                        {savingsRate !== null
                                            ? savingsRate >= 0
                                                ? `${savingsRate.toFixed(1)}% savings rate`
                                                : `Overspent by ${Math.abs(savingsRate).toFixed(1)}%`
                                            : "Credits minus Debits"}
                                    </p>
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

            {filteredExpenses.length === 0 ? (
                <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 sm:p-12 text-center shadow-xs">
                    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                        <PieChart className="h-6 w-6" />
                    </div>
                    <h2 className="text-base sm:text-lg font-bold text-slate-900">
                        No transactions match these filters
                    </h2>
                    <p className="mt-1 text-xs sm:text-sm text-slate-500">
                        Try switching between Debits and Credits, picking another month, or resetting filters.
                    </p>
                    <button
                        type="button"
                        onClick={resetFilters}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Reset Filters</span>
                    </button>
                </section>
            ) : (
                <>
                    {/* Charts Grid */}
                    <section aria-label="Charts" className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
                        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs flex flex-col">
                            <div className="mb-3 sm:mb-4 flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <h2 className="flex items-center gap-2 text-sm sm:text-base font-bold text-slate-900">
                                        <PieChart
                                            className={`h-4 w-4 ${
                                                activeCategoryType === "CREDIT"
                                                    ? "text-emerald-600"
                                                    : "text-rose-600"
                                            }`}
                                        />
                                        <span>
                                            {activeCategoryType === "CREDIT"
                                                ? "Credit Categories"
                                                : "Debit Categories"}
                                        </span>
                                    </h2>
                                    {categoryBreakdown.count > 0 && (
                                        <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                                            {formatSignedINR(categoryBreakdown.total)} across {categoryBreakdown.count}{" "}
                                            {categoryBreakdown.count === 1 ? "entry" : "entries"}
                                        </p>
                                    )}
                                </div>

                                {transactionType === "all" && (
                                    <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                                        <button
                                            type="button"
                                            onClick={() => setCategoryTypeTab("DEBIT")}
                                            className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                                                categoryTypeTab === "DEBIT"
                                                    ? "bg-white text-rose-700 shadow-xs"
                                                    : "text-slate-600 hover:text-slate-900"
                                            }`}
                                        >
                                            Debits
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setCategoryTypeTab("CREDIT")}
                                            className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                                                categoryTypeTab === "CREDIT"
                                                    ? "bg-white text-emerald-700 shadow-xs"
                                                    : "text-slate-600 hover:text-slate-900"
                                            }`}
                                        >
                                            Credits
                                        </button>
                                    </div>
                                )}
                            </div>

                            {categoryBreakdown.entries.length === 0 ? (
                                <div className="flex h-64 sm:h-72 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 text-center">
                                    <p className="text-xs sm:text-sm font-medium text-slate-500">
                                        No {activeCategoryType === "CREDIT" ? "credit" : "debit"} transactions in this period.
                                    </p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center flex-1">
                                    <div className="h-52 sm:h-60 sm:col-span-6">
                                        <Doughnut data={doughnutChartData} options={doughnutOptions} />
                                    </div>
                                    <ul className="sm:col-span-6 space-y-1 max-h-60 overflow-y-auto pr-1">
                                        {categoryBreakdown.entries.map((item) => (
                                            <li key={item.label}>
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedCategoryDetail(item.label)}
                                                    className="group flex w-full items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-xs transition-colors hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/30 cursor-pointer"
                                                    title={`View ${item.label} transactions`}
                                                >
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <span
                                                            className="h-2.5 w-2.5 rounded-full shrink-0"
                                                            style={{ backgroundColor: item.color }}
                                                        />
                                                        <span className="font-semibold text-slate-700 group-hover:text-slate-900 truncate">
                                                            {item.label}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-1.5 shrink-0">
                                                        <span className="text-[11px] font-medium text-slate-400">
                                                            {item.percent.toFixed(0)}%
                                                        </span>
                                                        <span className="font-bold text-slate-900 tabular-nums">
                                                            {formatSignedINR(item.amount)}
                                                        </span>
                                                        <ChevronRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-slate-600 transition-colors" />
                                                    </div>
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
                            <h2 className="mb-3 sm:mb-4 flex items-center gap-2 text-sm sm:text-base font-bold text-slate-900">
                                <BarChart2 className="h-4 w-4 text-emerald-600" />
                                <span>{barChartTitle}</span>
                            </h2>
                            <div className="h-64 sm:h-72">
                                <Bar data={barChartData} options={cartesianOptions} />
                            </div>
                        </div>
                    </section>

                    {/* Full Width Line Chart */}
                    <section aria-label="Cashflow trajectory chart" className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
                        <h2 className="mb-3 sm:mb-4 flex items-center gap-2 text-sm sm:text-base font-bold text-slate-900">
                            <TrendingUp className="h-4 w-4 text-blue-600" />
                            <span>{lineChartTitle}</span>
                        </h2>
                        <div className="h-64 sm:h-72">
                            <Line data={lineChartData} options={lineChartOptions} />
                        </div>
                    </section>

                    {/* Debit & Credit Insights + Payment Method Breakdown */}
                    <section aria-label="Insights and payment methods" className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
                        {/* Payment Method Breakdown Chart */}
                        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
                            <div className="mb-3 sm:mb-4 flex items-center justify-between gap-2">
                                <h2 className="flex items-center gap-2 text-sm sm:text-base font-bold text-slate-900">
                                    <CreditCard className="h-4 w-4 text-purple-600" />
                                    <span>Payment Method Breakdown</span>
                                </h2>
                                <span className="text-[11px] font-semibold text-slate-500">
                                    {paymentBreakdown.length} {paymentBreakdown.length === 1 ? "method" : "methods"}
                                </span>
                            </div>
                            <div className="h-56 sm:h-64">
                                <Bar data={paymentChartData} options={paymentChartOptions} />
                            </div>
                        </div>

                        {/* Key Highlights */}
                        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3">
                            <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                    Average per Entry
                                </p>
                                <div className="mt-2 grid grid-cols-2 gap-3">
                                    <div>
                                        <p className="text-[11px] font-semibold text-rose-600">Debit Avg</p>
                                        <p className="text-base font-extrabold text-slate-900 tabular-nums truncate">
                                            {insights.debitCount > 0 ? formatSignedINR(insights.avgDebit) : "₹0.00"}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-semibold text-emerald-600">Credit Avg</p>
                                        <p className="text-base font-extrabold text-slate-900 tabular-nums truncate">
                                            {insights.creditCount > 0 ? formatSignedINR(insights.avgCredit) : "₹0.00"}
                                        </p>
                                    </div>
                                </div>
                            </article>

                            <article className="rounded-2xl border border-rose-200 bg-white p-4 shadow-xs">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700">
                                    Largest Debit
                                </p>
                                {insights.largestDebit ? (
                                    <div className="mt-1.5">
                                        <p className="text-lg font-extrabold text-slate-900 tabular-nums">
                                            {formatSignedINR(insights.largestDebit.amount)}
                                        </p>
                                        <p className="mt-0.5 text-xs font-medium text-slate-500 truncate">
                                            {insights.largestDebit.description || insights.largestDebit.category}
                                            {insights.largestDebit.date ? ` · ${formatShortDate(insights.largestDebit.date)}` : ""}
                                        </p>
                                    </div>
                                ) : (
                                    <p className="mt-1.5 text-xs font-medium text-slate-400">
                                        No debit entries in this range
                                    </p>
                                )}
                            </article>

                            <article className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                                    Largest Credit
                                </p>
                                {insights.largestCredit ? (
                                    <div className="mt-1.5">
                                        <p className="text-lg font-extrabold text-emerald-700 tabular-nums">
                                            {formatSignedINR(insights.largestCredit.amount)}
                                        </p>
                                        <p className="mt-0.5 text-xs font-medium text-slate-500 truncate">
                                            {insights.largestCredit.description || insights.largestCredit.category}
                                            {insights.largestCredit.date ? ` · ${formatShortDate(insights.largestCredit.date)}` : ""}
                                        </p>
                                    </div>
                                ) : (
                                    <p className="mt-1.5 text-xs font-medium text-slate-400">
                                        No credit entries in this range
                                    </p>
                                )}
                            </article>
                        </div>
                    </section>
                </>
            )}

            {/* Category Transactions Modal */}
            {selectedCategoryDetail &&
                selectedCategoryMeta &&
                createPortal(
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="category-detail-title"
                        onClick={() => setSelectedCategoryDetail(null)}
                        className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-slate-900/60 p-0 sm:p-4 animate-backdropFade"
                    >
                        <div
                            onClick={(e) => e.stopPropagation()}
                            className="relative z-[10000] flex w-full max-w-xl max-h-[88vh] sm:max-h-[82vh] flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl border border-slate-100 bg-white shadow-2xl animate-modalPop"
                        >
                            {/* Mobile Handle */}
                            <div className="flex justify-center border-b border-slate-100 bg-slate-50 pt-3 pb-1 sm:hidden shrink-0">
                                <div className="h-1.5 w-12 rounded-full bg-slate-300" />
                            </div>

                            {/* Header */}
                            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 shrink-0">
                                <div className="flex items-center gap-3 min-w-0">
                                    <div
                                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr ${selectedCategoryMeta.gradient} text-white shadow-sm`}
                                    >
                                        <selectedCategoryMeta.icon className="h-5 w-5" />
                                    </div>
                                    <div className="min-w-0">
                                        <h2
                                            id="category-detail-title"
                                            className="truncate text-lg font-extrabold text-slate-900"
                                        >
                                            {selectedCategoryDetail}
                                        </h2>
                                        <p className="text-xs font-medium text-slate-500">
                                            {activeCategoryType === "CREDIT" ? "Credit" : "Debit"} transactions
                                            {monthFilter !== "all" ? ` · ${monthFilter}` : " · All Months"}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    aria-label="Close modal"
                                    onClick={() => setSelectedCategoryDetail(null)}
                                    className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>

                            {/* Summary Strip */}
                            <div className="grid grid-cols-3 gap-2 border-b border-slate-100 bg-slate-50 px-5 py-3 shrink-0">
                                <div>
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                        Total
                                    </p>
                                    <p
                                        className={`text-sm sm:text-base font-extrabold tabular-nums truncate ${
                                            activeCategoryType === "CREDIT" ? "text-emerald-700" : "text-slate-900"
                                        }`}
                                    >
                                        {formatSignedINR(selectedCategoryTotal)}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                        Entries
                                    </p>
                                    <p className="text-sm sm:text-base font-extrabold text-slate-900 tabular-nums">
                                        {selectedCategoryTransactions.length}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                        Average
                                    </p>
                                    <p className="text-sm sm:text-base font-extrabold text-slate-900 tabular-nums truncate">
                                        {selectedCategoryTransactions.length > 0
                                            ? formatSignedINR(selectedCategoryTotal / selectedCategoryTransactions.length)
                                            : "₹0.00"}
                                    </p>
                                </div>
                            </div>

                            {/* Transactions List */}
                            <div className="flex-1 overflow-y-auto min-h-0 p-4 sm:p-5 space-y-2.5">
                                {selectedCategoryTransactions.length > 0 ? (
                                    selectedCategoryTransactions.map((tx, idx) => {
                                        const isCredit = getTxType(tx) === "CREDIT";
                                        const modeObj = paymentModes.find((m) => m.value === tx.paymentType);
                                        const ModeIcon = modeObj?.icon || CreditCard;
                                        return (
                                            <article
                                                key={tx.id || idx}
                                                className={`flex items-start justify-between gap-3 rounded-2xl border p-3.5 ${
                                                    isCredit
                                                        ? "border-emerald-200 bg-emerald-50/40"
                                                        : "border-slate-200 bg-white"
                                                }`}
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-sm font-bold text-slate-900 truncate">
                                                        {tx.description || "No description provided"}
                                                    </p>
                                                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                                                        <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-slate-700">
                                                            <ModeIcon className="h-3 w-3 shrink-0" />
                                                            <span>{modeObj?.label || tx.paymentType || "Other"}</span>
                                                        </span>
                                                        {tx.date && <span>{formatShortDate(tx.date)}</span>}
                                                    </div>
                                                </div>
                                                <span
                                                    className={`shrink-0 text-sm sm:text-base font-extrabold tabular-nums ${
                                                        isCredit ? "text-emerald-700" : "text-slate-900"
                                                    }`}
                                                >
                                                    {isCredit ? "+" : "-"}
                                                    {formatSignedINR(tx.amount)}
                                                </span>
                                            </article>
                                        );
                                    })
                                ) : (
                                    <p className="py-8 text-center text-sm font-medium text-slate-500">
                                        No matching transactions found.
                                    </p>
                                )}
                            </div>

                            {/* Footer */}
                            <div className="flex gap-2.5 border-t border-slate-100 bg-slate-50 px-5 py-3.5 shrink-0">
                                {category !== selectedCategoryDetail && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setCategory(selectedCategoryDetail);
                                            setTransactionType(activeCategoryType);
                                            setSelectedCategoryDetail(null);
                                        }}
                                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-emerald-700 transition-colors cursor-pointer"
                                    >
                                        <Filter className="h-4 w-4" />
                                        <span>Filter Analytics to {selectedCategoryDetail}</span>
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setSelectedCategoryDetail(null)}
                                    className={`rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer ${
                                        category === selectedCategoryDetail ? "w-full" : ""
                                    }`}
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
        </main>
    );
}