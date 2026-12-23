import { createPortal } from "react-dom";
import ExpenseCard from "../components/ExpenseCard";
import DeleteConfirmationModal from "../components/DeleteConfirmationModal";
import { useEffect, useState, useMemo, useRef } from "react";
import { useSelector } from "react-redux";
import useExpense from "../features/expenses/useExpense";
import StatementVerificationModal from "../components/StatementVerificationModal";
import {
    CalendarIcon,
    FileText,
    ChevronDown,
    Plus,
    X,
    Wallet,
    TrendingUp,
    Layers,
    Search,
    Check,
    CreditCard,
    ArrowUpRight,
    ArrowDownRight,
    SlidersHorizontal,
    RotateCcw,
    ArrowUpDown,
    Tag,
    Upload
} from "lucide-react";
import { paymentModes, categories } from "../components/categories";
import useGroup from "../features/group/useGroup";
import { useAuth } from "../features/auth/useAuth";
import {
    MONTHS,
    buildMonthOptions,
    formatSignedINR,
    getMonthLabelFromDate,
    parseDateParts,
    parseMonthFilter,
    sumAmountsINR
} from "../lib/expenseUtils";

const INCOME_CATEGORIES = new Set(["Salary", "Freelance", "Investment", "Refund", "Gift"]);

function Home() {
    const { groups } = useSelector((state) => state.group);
    const { expenses, loading, monthlySummary, summaryLoading } = useSelector((state) => state.expense);
    const { firstName, lastName } = useSelector((state) => state.auth);

    const defaultMonth = `${MONTHS[new Date().getMonth()]} ${new Date().getFullYear()}`;

    const [filteredExpenses, setFilteredExpenses] = useState([]);
    const [selectedCategories, setSelectedCategories] = useState([]); // Multiple category selection array
    const [paymentType, setPaymentType] = useState("all");
    const [transactionTypeFilter, setTransactionTypeFilter] = useState("all"); // "all", "DEBIT", "CREDIT"
    const [searchQuery, setSearchQuery] = useState("");
    const [monthFilter, setMonthFilter] = useState(defaultMonth);
    const [sortBy, setSortBy] = useState("newest"); // "newest", "oldest", "amount-high", "amount-low"

    // Statement upload modal state
    const [isStatementModalOpen, setIsStatementModalOpen] = useState(false);

    // Delete confirmation modal state
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [expenseToDelete, setExpenseToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const { fetchUser } = useAuth();
    const { fetchGroups } = useGroup();
    const { getExpenses, getMonthlySummary, deleteExpense, postExpense } = useExpense();

    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
    const [formErrors, setFormErrors] = useState({});
    const amountInputRef = useRef(null);
    const closeDrawerRef = useRef(null);

    // Ordered month options including empty months so carry-forward balances can be inspected
    const expensesMonths = useMemo(() => buildMonthOptions(expenses), [expenses]);

    const [newExpense, setNewExpense] = useState({
        amount: "",
        category: "",
        description: "",
        date: new Date().toISOString().slice(0, 10),
        paymentType: "",
        transaction_type: "DEBIT"
    });

    const orderedCategories = useMemo(() => {
        const isCredit = newExpense.transaction_type === "CREDIT";
        return [...categories].sort((a, b) => {
            const aIsIncome = INCOME_CATEGORIES.has(a.label);
            const bIsIncome = INCOME_CATEGORIES.has(b.label);
            if (aIsIncome === bIsIncome) return 0;
            return isCredit ? (aIsIncome ? -1 : 1) : (aIsIncome ? 1 : -1);
        });
    }, [newExpense.transaction_type]);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setNewExpense((prev) => ({
            ...prev,
            [name]: value
        }));
        if (formErrors[name]) {
            setFormErrors((prev) => ({ ...prev, [name]: undefined }));
        }
    };

    // Fetch expenses and groups when component mounts
    useEffect(() => {
        if (firstName === "" || lastName === "") {
            fetchUser();
        }
        if (expenses.length <= 0) {
            getExpenses();
        }
        if (groups.length < 1) fetchGroups();
    }, []);

    // Listen for custom event from BottomNavBar
    useEffect(() => {
        const handleOpenAddExpense = () => {
            setIsDrawerOpen(true);
            window.dispatchEvent(new CustomEvent("modal-state-change", { detail: { isOpen: true } }));
        };
        window.addEventListener("open-add-expense", handleOpenAddExpense);
        return () => {
            window.removeEventListener("open-add-expense", handleOpenAddExpense);
        };
    }, []);

    // Lock body scroll while Add Expense modal is open and restore cleanly on close/unmount
    useEffect(() => {
        if (!isDrawerOpen) {
            document.body.style.overflow = "unset";
            return;
        }
        document.body.style.overflow = "hidden";
        const focusTimer = setTimeout(() => amountInputRef.current?.focus(), 60);
        const handleKeyDown = (e) => {
            if (e.key === "Escape") {
                closeDrawerRef.current?.();
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => {
            clearTimeout(focusTimer);
            window.removeEventListener("keydown", handleKeyDown);
            document.body.style.overflow = "unset";
        };
    }, [isDrawerOpen]);

    // Fetch monthly carry-forward summary whenever monthFilter changes
    const parsedMonth = useMemo(() => parseMonthFilter(monthFilter), [monthFilter]);

    useEffect(() => {
        if (parsedMonth) {
            getMonthlySummary(parsedMonth);
        }
    }, [parsedMonth]);

    // Filter logic supporting multiple selected categories, paymentType, transactionTypeFilter, monthFilter and search query
    useEffect(() => {
        setFilteredExpenses(
            expenses.filter((expense) => {
                const matchesCategory =
                    selectedCategories.length === 0 || selectedCategories.includes(expense.category);
                const matchesPaymentType = paymentType === "all" || expense.paymentType === paymentType;
                const matchesTxType =
                    transactionTypeFilter === "all" ||
                    (expense.transaction_type || "DEBIT") === transactionTypeFilter;
                const matchesMonth =
                    monthFilter === "all" || monthFilter === getMonthLabelFromDate(expense.date);

                const matchesSearch =
                    !searchQuery.trim() ||
                    expense.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    expense.category?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    expense.paymentType?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    String(expense.amount).includes(searchQuery);

                return matchesCategory && matchesPaymentType && matchesTxType && matchesMonth && matchesSearch;
            })
        );
    }, [selectedCategories, paymentType, transactionTypeFilter, expenses, monthFilter, searchQuery]);

    // Active filter counter & reset helper
    const activeFilterCount = useMemo(() => {
        let count = 0;
        if (selectedCategories.length > 0) count += selectedCategories.length;
        if (paymentType !== "all") count++;
        if (transactionTypeFilter !== "all") count++;
        if (monthFilter !== "all") count++;
        if (searchQuery.trim() !== "") count++;
        return count;
    }, [selectedCategories, paymentType, transactionTypeFilter, monthFilter, searchQuery]);

    const resetAllFilters = () => {
        setSelectedCategories([]);
        setPaymentType("all");
        setTransactionTypeFilter("all");
        setMonthFilter("all");
        setSearchQuery("");
    };

    // Sort expenses (using calendar date parts to avoid UTC midnight drift)
    const sortedExpenses = useMemo(() => {
        const toDateRank = (d) => {
            const parts = parseDateParts(d);
            if (!parts) return 0;
            return parts.year * 10000 + parts.month * 100 + parts.day;
        };

        const result = [...filteredExpenses];
        if (sortBy === "newest") {
            result.sort((a, b) => toDateRank(b.date) - toDateRank(a.date));
        } else if (sortBy === "oldest") {
            result.sort((a, b) => toDateRank(a.date) - toDateRank(b.date));
        } else if (sortBy === "amount-high") {
            result.sort((a, b) => Number(b.amount) - Number(a.amount));
        } else if (sortBy === "amount-low") {
            result.sort((a, b) => Number(a.amount) - Number(b.amount));
        }
        return result;
    }, [filteredExpenses, sortBy]);

    // Toggle multiple category selections
    const handleCategoryToggle = (label) => {
        if (label === "all") {
            setSelectedCategories([]);
        } else {
            setSelectedCategories((prev) => {
                if (prev.includes(label)) {
                    return prev.filter((c) => c !== label);
                } else {
                    return [...prev, label];
                }
            });
        }
    };

    const handlePaymentTypeChange = (e) => setPaymentType(e.target.value);
    const handleMonthFilterChange = (e) => setMonthFilter(e.target.value);

    const openDrawer = () => {
        setIsDrawerOpen(true);
        window.dispatchEvent(new CustomEvent("modal-state-change", { detail: { isOpen: true } }));
    };

    const closeDrawer = () => {
        setIsDrawerOpen(false);
        resetForm();
        window.dispatchEvent(new CustomEvent("modal-state-change", { detail: { isOpen: false } }));
    };
    closeDrawerRef.current = closeDrawer;

    const resetForm = () => {
        setNewExpense({
            amount: "",
            category: "",
            description: "",
            date: new Date().toISOString().slice(0, 10),
            paymentType: "",
            transaction_type: "DEBIT"
        });
        setFormErrors({});
    };

    const handleAddExpense = async () => {
        if (validateForm()) {
            const success = await postExpense(newExpense);
            if (success) {
                closeDrawer();
            }
        }
    };

    const handleAddMoreExpense = async () => {
        if (validateForm()) {
            const success = await postExpense(newExpense);
            if (success) {
                setNewExpense((prev) => ({
                    ...prev,
                    amount: "",
                    category: "",
                    description: ""
                }));
                setFormErrors({});
                amountInputRef.current?.focus();
            }
        }
    };

    const handleDeleteClick = (expense) => {
        setExpenseToDelete(expense);
        setShowDeleteModal(true);
        window.dispatchEvent(new CustomEvent("modal-state-change", { detail: { isOpen: true } }));
    };

    const handleDeleteConfirm = async () => {
        if (!expenseToDelete) return;
        setIsDeleting(true);
        try {
            await deleteExpense(expenseToDelete.id);
            setShowDeleteModal(false);
            setExpenseToDelete(null);
            window.dispatchEvent(new CustomEvent("modal-state-change", { detail: { isOpen: false } }));
        } catch (error) {
            console.error("Failed to delete expense:", error);
        } finally {
            setIsDeleting(false);
        }
    };

    const handleDeleteCancel = () => {
        setShowDeleteModal(false);
        setExpenseToDelete(null);
        setIsDeleting(false);
        window.dispatchEvent(new CustomEvent("modal-state-change", { detail: { isOpen: false } }));
    };

    const validateForm = () => {
        const errors = {};
        if (!newExpense.amount || parseFloat(newExpense.amount) <= 0) {
            errors.amount = "Please enter a valid amount";
        }
        if (!newExpense.category) {
            errors.category = "Please select a category";
        }
        if (!newExpense.description.trim()) {
            errors.description = "Please enter a description";
        }
        if (!newExpense.paymentType) {
            errors.paymentType = "Please select a payment method";
        }
        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const hasSubFilters =
        selectedCategories.length > 0 ||
        paymentType !== "all" ||
        transactionTypeFilter !== "all" ||
        searchQuery.trim() !== "";

    const isMonthlyCarryForwardMode = monthFilter !== "all" && !hasSubFilters;
    const hasMatchingSummary = Boolean(
        parsedMonth &&
            monthlySummary &&
            monthlySummary.year === parsedMonth.year &&
            monthlySummary.month === parsedMonth.month
    );

    const filteredDebits = useMemo(
        () => sumAmountsINR(filteredExpenses, (e) => (e.transaction_type || "DEBIT") === "DEBIT"),
        [filteredExpenses]
    );
    const filteredCredits = useMemo(
        () => sumAmountsINR(filteredExpenses, (e) => e.transaction_type === "CREDIT"),
        [filteredExpenses]
    );
    const filteredNet = useMemo(
        () => (Math.round(filteredCredits * 100) - Math.round(filteredDebits * 100)) / 100,
        [filteredCredits, filteredDebits]
    );

    const openingBalance = hasMatchingSummary ? Number(monthlySummary.opening_balance ?? 0) : 0;
    const monthlyCredits = hasMatchingSummary ? Number(monthlySummary.monthly_credit ?? 0) : filteredCredits;
    const monthlyDebits = hasMatchingSummary ? Number(monthlySummary.monthly_debit ?? 0) : filteredDebits;
    const monthlyNet = hasMatchingSummary ? Number(monthlySummary.monthly_net ?? 0) : filteredNet;
    const closingBalance = hasMatchingSummary ? Number(monthlySummary.closing_balance ?? 0) : filteredNet;

    // Time-based greeting helper
    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return "Good Morning";
        if (hour < 18) return "Good Afternoon";
        return "Good Evening";
    };

    // Form Quick Amount Preset Handler
    const handleQuickAmount = (preset) => {
        setNewExpense((prev) => ({
            ...prev,
            amount: prev.amount ? String(Number(prev.amount) + preset) : String(preset)
        }));
        if (formErrors.amount) {
            setFormErrors((prev) => ({ ...prev, amount: undefined }));
        }
    };

    const extraFilterCount =
        selectedCategories.length +
        (paymentType !== "all" ? 1 : 0) +
        (transactionTypeFilter !== "all" ? 1 : 0);

    return (
        <main className="mx-auto max-w-7xl px-3.5 sm:px-6 py-4 sm:py-6 pb-28 animate-fadeIn">
            {/* Mobile-first vertical stack (Overview -> Compact Filter Bar -> Transactions) & Desktop 2-col layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">

                {/* 1. OVERVIEW & KPI SUMMARY (Top on mobile, Top-Right on desktop) */}
                <div className="lg:col-start-5 lg:col-span-8 lg:row-start-1 space-y-4 sm:space-y-6">
                    {/* Greeting Overview Section */}
                    <section aria-label="Overview" className="rounded-2xl sm:rounded-3xl border border-slate-200 bg-white p-4 sm:p-7 shadow-xs sm:shadow-sm">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 sm:gap-6">
                            <div className="space-y-1">
                                <div className="inline-flex items-center space-x-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 sm:px-3 sm:py-1 text-[11px] sm:text-xs font-semibold border border-emerald-200 text-emerald-700">
                                    <CalendarIcon className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                                    <span>
                                        {new Date().toLocaleDateString("en-US", {
                                            weekday: "short",
                                            day: "numeric",
                                            month: "short"
                                        })}
                                    </span>
                                </div>
                                <h1 className="text-xl sm:text-3xl font-black tracking-tight text-slate-900">
                                    {getGreeting()},{" "}
                                    <span className="text-emerald-600">
                                        {firstName} {lastName || "User"}
                                    </span>
                                </h1>
                                <p className="hidden sm:block text-sm font-medium text-slate-500 max-w-md">
                                    Track, filter, and verify your debits, credits, and bank statements.
                                </p>
                            </div>

                            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setIsStatementModalOpen(true)}
                                    className="inline-flex items-center justify-center space-x-1.5 sm:space-x-2 rounded-xl sm:rounded-2xl bg-slate-100 hover:bg-slate-200 border border-slate-200 px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm font-bold text-slate-800 transition-all cursor-pointer">
                                    <Upload className="h-4 w-4 text-emerald-600 shrink-0" />
                                    <span className="truncate">Import File</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={openDrawer}
                                    className="inline-flex items-center justify-center space-x-1.5 sm:space-x-2 rounded-xl sm:rounded-2xl bg-emerald-600 hover:bg-emerald-700 px-3 py-2.5 sm:px-5 sm:py-3 text-xs sm:text-sm font-bold text-white shadow-sm transition-all active:scale-98 cursor-pointer">
                                    <Plus className="h-4 w-4 stroke-[3] shrink-0" />
                                    <span className="truncate">Add Expense</span>
                                </button>
                            </div>
                        </div>
                    </section>

                    {/* KPI Stat Cards Grid */}
                    <section aria-label="Summary metrics" className="space-y-2.5 sm:space-y-4">
                        {isMonthlyCarryForwardMode ? (
                            <>
                                {/* Carry-Forward Balance Cards (Opening & Closing) */}
                                <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
                                    <div className="rounded-2xl sm:rounded-3xl border border-slate-200 bg-white p-3.5 sm:p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-slate-300">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <div className="flex items-center space-x-1.5">
                                                    <span className="h-2 w-2 rounded-full bg-slate-500 shrink-0" />
                                                    <p className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-slate-600 truncate">
                                                        Opening
                                                    </p>
                                                </div>
                                                <h3
                                                    className={`mt-1 sm:mt-1.5 text-base sm:text-2xl font-black tracking-tight truncate ${
                                                        openingBalance < 0 ? "text-rose-600" : "text-slate-900"
                                                    }`}
                                                >
                                                    {summaryLoading && !hasMatchingSummary
                                                        ? "..."
                                                        : formatSignedINR(openingBalance)}
                                                </h3>
                                                <p className="text-[10px] sm:text-[11px] font-semibold text-slate-500 mt-0.5 sm:mt-1.5 truncate">
                                                    Before {monthFilter}
                                                </p>
                                            </div>
                                            <div className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-800 text-white shadow-sm">
                                                <Wallet className="h-5 w-5" />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="rounded-2xl sm:rounded-3xl border border-blue-200 bg-white p-3.5 sm:p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-blue-300">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <div className="flex items-center space-x-1.5">
                                                    <span className="h-2 w-2 rounded-full bg-blue-500 shrink-0" />
                                                    <p className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-blue-800 truncate">
                                                        Closing
                                                    </p>
                                                </div>
                                                <h3
                                                    className={`mt-1 sm:mt-1.5 text-base sm:text-2xl font-black tracking-tight truncate ${
                                                        closingBalance < 0 ? "text-rose-600" : "text-slate-900"
                                                    }`}
                                                >
                                                    {summaryLoading && !hasMatchingSummary
                                                        ? "..."
                                                        : formatSignedINR(closingBalance)}
                                                </h3>
                                                <p className="text-[10px] sm:text-[11px] font-semibold text-slate-500 mt-0.5 sm:mt-1.5 truncate">
                                                    Opening + Net
                                                </p>
                                            </div>
                                            <div className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
                                                <Layers className="h-5 w-5" />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Monthly Flow Cards (Debits, Credits, Monthly Net) */}
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4">
                                    <div className="rounded-2xl sm:rounded-3xl border border-rose-200 bg-white p-3.5 sm:p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-rose-300">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <div className="flex items-center space-x-1.5">
                                                    <span className="h-2 w-2 rounded-full bg-rose-500 shrink-0" />
                                                    <p className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-rose-800 truncate">
                                                        Debits
                                                    </p>
                                                </div>
                                                <h3 className="mt-1 sm:mt-1.5 text-base sm:text-2xl font-black text-slate-900 tracking-tight truncate">
                                                    {summaryLoading && !hasMatchingSummary
                                                        ? "..."
                                                        : formatSignedINR(monthlyDebits)}
                                                </h3>
                                                <p className="text-[10px] sm:text-[11px] font-bold text-slate-500 mt-0.5 sm:mt-1.5 flex items-center gap-1 truncate">
                                                    <ArrowDownRight className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-rose-600 shrink-0" />
                                                    <span className="truncate">{monthFilter}</span>
                                                </p>
                                            </div>
                                            <div className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-600 text-white shadow-sm">
                                                <Wallet className="h-5 w-5" />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="rounded-2xl sm:rounded-3xl border border-emerald-200 bg-white p-3.5 sm:p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-emerald-300">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <div className="flex items-center space-x-1.5">
                                                    <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                                                    <p className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-emerald-800 truncate">
                                                        Credits
                                                    </p>
                                                </div>
                                                <h3 className="mt-1 sm:mt-1.5 text-base sm:text-2xl font-black text-emerald-700 tracking-tight truncate">
                                                    {summaryLoading && !hasMatchingSummary
                                                        ? "..."
                                                        : formatSignedINR(monthlyCredits)}
                                                </h3>
                                                <p className="text-[10px] sm:text-[11px] font-bold text-slate-500 mt-0.5 sm:mt-1.5 flex items-center gap-1 truncate">
                                                    <ArrowUpRight className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-emerald-600 shrink-0" />
                                                    <span className="truncate">{monthFilter}</span>
                                                </p>
                                            </div>
                                            <div className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
                                                <TrendingUp className="h-5 w-5" />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="col-span-2 sm:col-span-1 rounded-2xl sm:rounded-3xl border border-slate-200 bg-white p-3.5 sm:p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-slate-300">
                                        <div className="flex items-center sm:items-start justify-between gap-2">
                                            <div className="flex w-full sm:block items-center justify-between gap-2 min-w-0">
                                                <div>
                                                    <div className="flex items-center space-x-1.5">
                                                        <span className="h-2 w-2 rounded-full bg-blue-500 shrink-0" />
                                                        <p className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-slate-700">
                                                            Monthly Net
                                                        </p>
                                                    </div>
                                                    <p className="hidden sm:block text-[11px] font-semibold text-slate-500 mt-1">
                                                        Credits minus Debits
                                                    </p>
                                                </div>
                                                <h3
                                                    className={`sm:mt-1.5 text-base sm:text-2xl font-black tracking-tight ${
                                                        monthlyNet >= 0 ? "text-emerald-700" : "text-rose-600"
                                                    }`}
                                                >
                                                    {summaryLoading && !hasMatchingSummary
                                                        ? "..."
                                                        : formatSignedINR(monthlyNet)}
                                                </h3>
                                            </div>
                                            <div className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-700 text-white shadow-sm">
                                                <Layers className="h-5 w-5" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4">
                                {/* Card 1: Total Spent (Debits) */}
                                <div className="group rounded-2xl sm:rounded-3xl border border-rose-200 bg-white p-3.5 sm:p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-rose-300">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <div className="flex items-center space-x-1.5">
                                                <span className="h-2 w-2 rounded-full bg-rose-500 shrink-0" />
                                                <p className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-rose-800 truncate">
                                                    Debits
                                                </p>
                                            </div>
                                            <h3 className="mt-1 sm:mt-1.5 text-base sm:text-2xl font-black text-slate-900 tracking-tight truncate">
                                                {formatSignedINR(filteredDebits)}
                                            </h3>
                                            <p className="text-[10px] sm:text-[11px] font-bold text-slate-500 mt-0.5 sm:mt-1.5 flex items-center gap-1">
                                                <ArrowDownRight className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-rose-600 shrink-0" />
                                                <span>Expenses Out</span>
                                            </p>
                                        </div>
                                        <div className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-600 text-white shadow-sm">
                                            <Wallet className="h-5 w-5" />
                                        </div>
                                    </div>
                                </div>

                                {/* Card 2: Total Income (Credits) */}
                                <div className="group rounded-2xl sm:rounded-3xl border border-emerald-200 bg-white p-3.5 sm:p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-emerald-300">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <div className="flex items-center space-x-1.5">
                                                <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                                                <p className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-emerald-800 truncate">
                                                    Credits
                                                </p>
                                            </div>
                                            <h3 className="mt-1 sm:mt-1.5 text-base sm:text-2xl font-black text-emerald-700 tracking-tight truncate">
                                                {formatSignedINR(filteredCredits)}
                                            </h3>
                                            <p className="text-[10px] sm:text-[11px] font-bold text-slate-500 mt-0.5 sm:mt-1.5 flex items-center gap-1">
                                                <ArrowUpRight className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-emerald-600 shrink-0" />
                                                <span>Income In</span>
                                            </p>
                                        </div>
                                        <div className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
                                            <TrendingUp className="h-5 w-5" />
                                        </div>
                                    </div>
                                </div>

                                {/* Card 3: Filtered Net / Net Cash Balance */}
                                <div className="col-span-2 sm:col-span-1 group rounded-2xl sm:rounded-3xl border border-blue-200 bg-white p-3.5 sm:p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-blue-300">
                                    <div className="flex items-center sm:items-start justify-between gap-2">
                                        <div className="flex w-full sm:block items-center justify-between gap-2 min-w-0">
                                            <div>
                                                <div className="flex items-center space-x-1.5">
                                                    <span className="h-2 w-2 rounded-full bg-blue-500 shrink-0" />
                                                    <p className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-blue-800">
                                                        {hasSubFilters ? "Filtered Net" : "Net Cash Balance"}
                                                    </p>
                                                </div>
                                                <p className="hidden sm:block text-[11px] font-semibold text-slate-500 mt-1">
                                                    Credits minus Debits
                                                </p>
                                            </div>
                                            <h3
                                                className={`sm:mt-1.5 text-base sm:text-2xl font-black tracking-tight ${
                                                    filteredNet >= 0 ? "text-slate-900" : "text-rose-600"
                                                }`}
                                            >
                                                {formatSignedINR(filteredNet)}
                                            </h3>
                                        </div>
                                        <div className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
                                            <Layers className="h-5 w-5" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </section>
                </div>

                {/* 2. FILTER & SEARCH CONTROL CENTER (Compact bar on mobile, Sticky Left Sidebar on desktop) */}
                <aside
                    aria-label="Transaction filters"
                    className="lg:col-start-1 lg:col-span-4 lg:row-start-1 lg:row-span-2 lg:sticky lg:top-20"
                >
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-200 bg-white p-3.5 sm:p-5 lg:p-6 shadow-xs lg:shadow-sm space-y-3 lg:space-y-5 transition-all">
                        {/* Desktop Title & Filter Counter Header */}
                        <div className="hidden lg:flex items-center justify-between border-b border-slate-100 pb-4">
                            <div className="flex items-center space-x-2.5">
                                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/60 shadow-xs">
                                    <SlidersHorizontal className="h-4 w-4" />
                                </div>
                                <div>
                                    <div className="flex items-center space-x-2">
                                        <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
                                            Filter Center
                                        </h2>
                                        {activeFilterCount > 0 && (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800 animate-fadeIn">
                                                {activeFilterCount} Active
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-[11px] font-medium text-slate-500">
                                        Refine transactions by search or filter
                                    </p>
                                </div>
                            </div>

                            {activeFilterCount > 0 && (
                                <button
                                    type="button"
                                    onClick={resetAllFilters}
                                    className="inline-flex items-center space-x-1 text-xs font-bold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-2.5 py-1.5 rounded-xl border border-rose-200/60 transition-all cursor-pointer">
                                    <RotateCcw className="h-3 w-3" />
                                    <span>Reset</span>
                                </button>
                            )}
                        </div>

                        {/* Search Bar + Mobile Filters Toggle Row */}
                        <div className="space-y-1.5">
                            <label htmlFor="home-search-input" className="hidden lg:block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                                Quick Search
                            </label>
                            <div className="flex items-center gap-2">
                                <div className="relative flex-1">
                                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                                        <Search className="h-4 w-4 text-emerald-600" />
                                    </div>
                                    <input
                                        id="home-search-input"
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="Search description, category..."
                                        className="block w-full rounded-xl lg:rounded-2xl border border-slate-200 bg-slate-50 py-2 lg:py-2.5 pl-9 pr-8 text-xs font-semibold text-slate-900 placeholder-slate-400 transition-all focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/15"
                                    />
                                    {searchQuery && (
                                        <button
                                            type="button"
                                            aria-label="Clear search"
                                            onClick={() => setSearchQuery("")}
                                            className="absolute inset-y-0 right-2.5 flex items-center text-slate-400 hover:text-slate-600">
                                            <X className="h-3.5 w-3.5" />
                                        </button>
                                    )}
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setIsMobileFiltersOpen((prev) => !prev)}
                                    aria-expanded={isMobileFiltersOpen}
                                    className={`lg:hidden inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-all shrink-0 cursor-pointer ${
                                        isMobileFiltersOpen || extraFilterCount > 0
                                            ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                                            : "border-slate-200 bg-slate-50 text-slate-700"
                                    }`}
                                >
                                    <SlidersHorizontal className="h-3.5 w-3.5" />
                                    <span>Filters</span>
                                    {extraFilterCount > 0 && (
                                        <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-emerald-600 px-1 text-[10px] font-black text-white">
                                            {extraFilterCount}
                                        </span>
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* Month Period & Sort Order (Side-by-side compact row on mobile, stacked on desktop) */}
                        <div className="grid grid-cols-2 lg:grid-cols-1 gap-2 lg:gap-3">
                            {/* Filter Month */}
                            <div className="space-y-1">
                                <label htmlFor="home-month-filter" className="hidden lg:block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                                    Month Period
                                </label>
                                <div className="relative">
                                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2.5 lg:pl-3 text-emerald-600">
                                        <CalendarIcon className="h-3.5 w-3.5" />
                                    </div>
                                    <select
                                        id="home-month-filter"
                                        aria-label="Filter by month period"
                                        value={monthFilter}
                                        onChange={handleMonthFilterChange}
                                        className="block w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2 lg:py-2.5 pl-8 lg:pl-9 pr-7 lg:pr-8 text-xs font-bold text-slate-800 transition-all hover:bg-white focus:border-emerald-500 focus:bg-white focus:outline-none">
                                        <option value="all">All Time</option>
                                        {expensesMonths.map((m) => (
                                            <option key={m} value={m}>
                                                {m}
                                            </option>
                                        ))}
                                    </select>
                                    <ChevronDown className="pointer-events-none absolute right-2 lg:right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                                </div>
                            </div>

                            {/* Sort Order */}
                            <div className="space-y-1">
                                <label htmlFor="home-sort-order" className="hidden lg:block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                                    Sort Order
                                </label>
                                <div className="relative">
                                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2.5 lg:pl-3 text-blue-600">
                                        <ArrowUpDown className="h-3.5 w-3.5" />
                                    </div>
                                    <select
                                        id="home-sort-order"
                                        aria-label="Sort transactions"
                                        value={sortBy}
                                        onChange={(e) => setSortBy(e.target.value)}
                                        className="block w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2 lg:py-2.5 pl-8 lg:pl-9 pr-7 lg:pr-8 text-xs font-bold text-slate-800 transition-all hover:bg-white focus:border-emerald-500 focus:bg-white focus:outline-none">
                                        <option value="newest">Newest First</option>
                                        <option value="oldest">Oldest First</option>
                                        <option value="amount-high">Amount: High-Low</option>
                                        <option value="amount-low">Amount: Low-High</option>
                                    </select>
                                    <ChevronDown className="pointer-events-none absolute right-2 lg:right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                                </div>
                            </div>
                        </div>

                        {/* Collapsible Extra Filters on Mobile, Always Visible on Desktop */}
                        <div className={`${isMobileFiltersOpen ? "block pt-2 border-t border-slate-100" : "hidden"} lg:block lg:pt-0 lg:border-t-0 space-y-4`}>
                            {/* Multi-Category Selection */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                                    <div className="flex items-center space-x-1.5">
                                        <Tag className="h-3.5 w-3.5 text-emerald-600" />
                                        <span>Category Filter</span>
                                    </div>
                                    <span className="text-[10px] font-medium text-slate-400 capitalize">
                                        {selectedCategories.length === 0 ? "All" : `${selectedCategories.length} active`}
                                    </span>
                                </div>

                                <div className="flex flex-wrap gap-1.5 pt-1">
                                    <button
                                        type="button"
                                        onClick={() => handleCategoryToggle("all")}
                                        className={`inline-flex items-center space-x-1.5 rounded-xl px-2.5 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                                            selectedCategories.length === 0
                                                ? "bg-slate-900 text-white shadow-xs"
                                                : "bg-slate-100 text-slate-700 hover:bg-slate-200/80"
                                        }`}>
                                        <Layers className="h-3.5 w-3.5" />
                                        <span>All</span>
                                    </button>

                                    {categories.map((cat) => {
                                        const isSelected = selectedCategories.includes(cat.label);
                                        const CatIcon = cat.icon;
                                        return (
                                            <button
                                                type="button"
                                                key={cat.label}
                                                onClick={() => handleCategoryToggle(cat.label)}
                                                className={`inline-flex items-center space-x-1.5 rounded-xl px-2.5 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                                                    isSelected
                                                        ? `bg-gradient-to-r ${cat.gradient} text-white shadow-xs`
                                                        : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
                                                }`}>
                                                <CatIcon className="h-3.5 w-3.5" />
                                                <span>{cat.label}</span>
                                                {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Payment Mode & Transaction Type */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5 lg:gap-3">
                                {/* Payment Mode */}
                                <div className="space-y-1">
                                    <label htmlFor="home-payment-filter" className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                                        Payment Mode
                                    </label>
                                    <div className="relative">
                                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-purple-600">
                                            <CreditCard className="h-3.5 w-3.5" />
                                        </div>
                                        <select
                                            id="home-payment-filter"
                                            value={paymentType}
                                            onChange={handlePaymentTypeChange}
                                            className="block w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-8 text-xs font-bold text-slate-800 transition-all hover:bg-white focus:border-emerald-500 focus:bg-white focus:outline-none">
                                            <option value="all">Mode: All Modes</option>
                                            {paymentModes.map((mode) => (
                                                <option key={mode.value} value={mode.value}>
                                                    {mode.label}
                                                </option>
                                            ))}
                                        </select>
                                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                                    </div>
                                </div>

                                {/* Transaction Type (Credit / Debit Filter) */}
                                <div className="space-y-1">
                                    <label htmlFor="home-txtype-filter" className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                                        Transaction Type
                                    </label>
                                    <div className="relative">
                                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-emerald-600">
                                            <ArrowUpDown className="h-3.5 w-3.5" />
                                        </div>
                                        <select
                                            id="home-txtype-filter"
                                            value={transactionTypeFilter}
                                            onChange={(e) => setTransactionTypeFilter(e.target.value)}
                                            className="block w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-8 text-xs font-bold text-slate-800 transition-all hover:bg-white focus:border-emerald-500 focus:bg-white focus:outline-none">
                                            <option value="all">Type: All Types</option>
                                            <option value="DEBIT">Expenses (Debit Only)</option>
                                            <option value="CREDIT">Income (Credit Only)</option>
                                        </select>
                                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                                    </div>
                                </div>
                            </div>

                            {activeFilterCount > 0 && (
                                <button
                                    type="button"
                                    onClick={resetAllFilters}
                                    className="lg:hidden w-full inline-flex items-center justify-center space-x-1.5 text-xs font-bold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-3 py-2 rounded-xl border border-rose-200/60 transition-all cursor-pointer">
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    <span>Reset All Filters</span>
                                </button>
                            )}
                        </div>

                        {/* Active Filters Badges */}
                        {activeFilterCount > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 animate-fadeIn">
                                {searchQuery && (
                                    <span className="inline-flex items-center space-x-1 rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                                        <Search className="h-3 w-3" />
                                        <span>&quot;{searchQuery}&quot;</span>
                                        <button type="button" aria-label="Remove search filter" onClick={() => setSearchQuery("")} className="text-emerald-600 hover:text-emerald-900 cursor-pointer">
                                            <X className="h-3 w-3" />
                                        </button>
                                    </span>
                                )}

                                {selectedCategories.map((cat) => (
                                    <span key={cat} className="inline-flex items-center space-x-1 rounded-lg bg-purple-50 border border-purple-200 px-2 py-0.5 text-[11px] font-bold text-purple-800">
                                        <Tag className="h-3 w-3" />
                                        <span>{cat}</span>
                                        <button type="button" aria-label={`Remove ${cat} filter`} onClick={() => handleCategoryToggle(cat)} className="text-purple-600 hover:text-purple-900 cursor-pointer">
                                            <X className="h-3 w-3" />
                                        </button>
                                    </span>
                                ))}

                                {transactionTypeFilter !== "all" && (
                                    <span className="inline-flex items-center space-x-1 rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                                        <ArrowUpDown className="h-3 w-3" />
                                        <span>{transactionTypeFilter}</span>
                                        <button type="button" aria-label="Remove transaction type filter" onClick={() => setTransactionTypeFilter("all")} className="text-emerald-600 hover:text-emerald-900 cursor-pointer">
                                            <X className="h-3 w-3" />
                                        </button>
                                    </span>
                                )}

                                {monthFilter !== "all" && (
                                    <span className="inline-flex items-center space-x-1 rounded-lg bg-blue-50 border border-blue-200 px-2 py-0.5 text-[11px] font-bold text-blue-800">
                                        <CalendarIcon className="h-3 w-3" />
                                        <span>{monthFilter}</span>
                                        <button type="button" aria-label="Remove month filter" onClick={() => setMonthFilter("all")} className="text-blue-600 hover:text-blue-900 cursor-pointer">
                                            <X className="h-3 w-3" />
                                        </button>
                                    </span>
                                )}

                                {paymentType !== "all" && (
                                    <span className="inline-flex items-center space-x-1 rounded-lg bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                                        <CreditCard className="h-3 w-3" />
                                        <span>{paymentModes.find((m) => m.value === paymentType)?.label || paymentType}</span>
                                        <button type="button" aria-label="Remove payment mode filter" onClick={() => setPaymentType("all")} className="text-amber-600 hover:text-amber-900 cursor-pointer">
                                            <X className="h-3 w-3" />
                                        </button>
                                    </span>
                                )}
                            </div>
                        )}
                    </div>
                </aside>

                {/* 3. EXPENSES LIST SECTION (Third on mobile, Bottom-Right on desktop) */}
                <section aria-label="Transaction history" className="lg:col-start-5 lg:col-span-8 lg:row-start-2 space-y-3">
                        <div className="flex items-center justify-between px-1">
                            <div className="flex items-center space-x-2">
                                <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-800">
                                    Transactions History
                                </h2>
                                <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600 border border-slate-200/60">
                                    {sortedExpenses.length} {sortedExpenses.length === 1 ? "record" : "records"}
                                </span>
                            </div>

                            {sortedExpenses.length > 0 && (
                                <span className="text-xs font-semibold text-slate-400 hidden sm:block">
                                    Showing sorted results
                                </span>
                            )}
                        </div>

                        {loading === "get" ? (
                            <div className="space-y-3">
                                {Array.from({ length: 4 }).map((_, index) => (
                                    <div
                                        key={index}
                                        className="flex animate-pulse items-center justify-between rounded-2xl bg-white p-4 border border-slate-200/60 shadow-xs">
                                        <div className="flex items-center space-x-3 w-1/2">
                                            <div className="h-12 w-12 rounded-2xl bg-slate-200"></div>
                                            <div className="space-y-2 flex-1">
                                                <div className="h-4 w-1/2 rounded bg-slate-200"></div>
                                                <div className="h-3 w-3/4 rounded bg-slate-200"></div>
                                            </div>
                                        </div>
                                        <div className="h-6 w-20 rounded bg-slate-200"></div>
                                    </div>
                                ))}
                            </div>
                        ) : sortedExpenses.length > 0 ? (
                            <div className="space-y-3">
                                {sortedExpenses.map((expense, index) => (
                                    <ExpenseCard
                                        key={expense.id || index}
                                        expense={expense}
                                        onDelete={handleDeleteClick}
                                    />
                                ))}
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-xs">
                                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 mb-3 border border-emerald-100">
                                    <Wallet className="h-8 w-8" />
                                </div>
                                <h3 className="text-lg font-extrabold text-slate-900">No matching expenses</h3>
                                <p className="mt-1 text-xs text-slate-500 max-w-sm font-medium">
                                    {activeFilterCount > 0
                                        ? "No transactions found matching your current filter criteria."
                                        : "No transaction records available yet."}
                                </p>

                                {activeFilterCount > 0 ? (
                                    <button
                                        type="button"
                                        onClick={resetAllFilters}
                                        className="mt-4 inline-flex items-center space-x-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-slate-800 transition-all cursor-pointer">
                                        <RotateCcw className="h-3.5 w-3.5" />
                                        <span>Reset Active Filters</span>
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={openDrawer}
                                        className="mt-4 flex items-center space-x-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 transition-all cursor-pointer">
                                        <Plus className="h-4 w-4" />
                                        <span>Add New Expense</span>
                                    </button>
                                )}
                            </div>
                        )}
                </section>

            </div>

            {/* Floating Action Button (portaled to body so it stays fixed to the viewport) */}
            {!isDrawerOpen &&
                !showDeleteModal &&
                !isStatementModalOpen &&
                createPortal(
                    <button
                        type="button"
                        onClick={openDrawer}
                        className="fixed right-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] sm:right-6 sm:bottom-24 z-30 flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg transition-transform duration-200 hover:scale-105 hover:bg-emerald-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-500/30 active:scale-95 cursor-pointer"
                        aria-label="Add new expense">
                        <Plus className="h-6 w-6 sm:h-7 sm:w-7" />
                    </button>,
                    document.body
                )}

            {loading === "delete" && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50">
                    <div className="rounded-2xl bg-white px-6 py-4 shadow-2xl flex items-center space-x-3 border border-slate-100">
                        <div className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
                        <p className="text-sm font-bold text-slate-800">Deleting transaction...</p>
                    </div>
                </div>
            )}

            {/* Interactive Add Expense Sheet Modal */}
            {isDrawerOpen &&
                createPortal(
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="add-transaction-title"
                        className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center overflow-hidden p-0 sm:p-4 animate-backdropFade">
                        {/* Backdrop Overlay */}
                        <div
                            className="absolute inset-0 bg-slate-900/60 transition-opacity"
                            onClick={closeDrawer}
                        />

                        {/* Sheet / Dialog Container */}
                        <div 
                            className="relative z-[10000] flex flex-col w-full max-w-lg md:max-w-3xl lg:max-w-4xl max-h-[92vh] sm:max-h-[90vh] md:max-h-[95vh] rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden animate-modalPop"
                            onClick={(e) => e.stopPropagation()}>
                            
                            {/* Drag handle for mobile */}
                            <div className="pt-3 pb-1 flex justify-center sm:hidden bg-slate-50 border-b border-slate-100 shrink-0">
                                <div className="h-1.5 w-12 rounded-full bg-slate-300" />
                            </div>

                            {/* Modal Header */}
                            <div className="flex items-center justify-between px-5 py-3.5 sm:px-6 sm:py-4 border-b border-slate-100 bg-white shrink-0">
                                <div>
                                    <h2 id="add-transaction-title" className="text-xl font-extrabold text-slate-900">Add New Transaction</h2>
                                    <p className="text-xs font-medium text-slate-500">Record a new expense or income entry</p>
                                </div>
                                <button
                                    type="button"
                                    aria-label="Close modal"
                                    onClick={closeDrawer}
                                    className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer active:scale-95">
                                    <X className="h-5 w-5" />
                                </button>
                            </div>

                            {/* Form Body (scrolls on small viewports, fits without scroll on PC & big screens) */}
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    handleAddExpense();
                                }}
                                noValidate
                                className="flex flex-col flex-1 min-h-0">
                                <div className="p-5 sm:p-6 md:py-5 overflow-y-auto flex-1 min-h-0">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-x-6 md:gap-y-4">
                                        {/* Transaction Type Selection */}
                                        <div>
                                            <span className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                                Transaction Type *
                                            </span>
                                            <div className="grid grid-cols-2 gap-3">
                                                <button
                                                    type="button"
                                                    onClick={() => setNewExpense((prev) => ({ ...prev, transaction_type: "DEBIT" }))}
                                                    className={`flex items-center justify-center space-x-2 rounded-2xl border border-transparent py-2.5 px-3 text-xs font-extrabold transition-all cursor-pointer ${
                                                        newExpense.transaction_type === "DEBIT"
                                                            ? "bg-rose-500 text-white shadow-sm"
                                                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                                    }`}>
                                                    <ArrowDownRight className="h-4 w-4 stroke-[3] shrink-0" />
                                                    <span>Debit (Expense)</span>
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => setNewExpense((prev) => ({ ...prev, transaction_type: "CREDIT" }))}
                                                    className={`flex items-center justify-center space-x-2 rounded-2xl border border-transparent py-2.5 px-3 text-xs font-extrabold transition-all cursor-pointer ${
                                                        newExpense.transaction_type === "CREDIT"
                                                            ? "bg-emerald-500 text-white shadow-sm"
                                                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                                    }`}>
                                                    <ArrowUpRight className="h-4 w-4 stroke-[3] shrink-0" />
                                                    <span>Credit (Income)</span>
                                                </button>
                                            </div>
                                        </div>

                                        {/* Date Selector */}
                                        <div>
                                            <label htmlFor="add-expense-date" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                                Date
                                            </label>
                                            <div className="relative">
                                                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
                                                    <CalendarIcon className="h-4 w-4 text-slate-400" />
                                                </div>
                                                <input
                                                    id="add-expense-date"
                                                    type="date"
                                                    name="date"
                                                    value={newExpense.date}
                                                    onChange={handleInputChange}
                                                    className="block w-full rounded-2xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm font-medium text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                                                />
                                            </div>
                                        </div>

                                        {/* Amount Input with Quick Presets */}
                                        <div>
                                            <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1.5">
                                                <label htmlFor="add-expense-amount" className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                                                    Amount (₹) *
                                                </label>
                                                <div className="flex items-center gap-1 flex-wrap">
                                                    {[100, 500, 1000, 2000].map((preset) => (
                                                        <button
                                                            key={preset}
                                                            type="button"
                                                            onClick={() => handleQuickAmount(preset)}
                                                            className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 transition-all active:scale-95 cursor-pointer">
                                                            +₹{preset}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                            <div className="relative">
                                                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
                                                    <span className="text-lg font-black text-emerald-600">₹</span>
                                                </div>
                                                <input
                                                    ref={amountInputRef}
                                                    id="add-expense-amount"
                                                    type="number"
                                                    inputMode="decimal"
                                                    min="0"
                                                    step="0.01"
                                                    name="amount"
                                                    value={newExpense.amount}
                                                    onChange={handleInputChange}
                                                    placeholder="0.00"
                                                    className={`block w-full rounded-2xl border py-2.5 pl-9 pr-4 text-lg font-extrabold transition-all focus:outline-none ${
                                                        formErrors.amount
                                                            ? "border-rose-300 bg-rose-50 text-rose-900 focus:ring-2 focus:ring-rose-500/20"
                                                            : "border-slate-200 bg-slate-50 text-slate-900 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
                                                    }`}
                                                />
                                            </div>
                                            {formErrors.amount && <p className="mt-1 text-xs font-semibold text-rose-600">{formErrors.amount}</p>}
                                        </div>

                                        {/* Description Input */}
                                        <div>
                                            <div className="flex items-center mb-1.5 md:min-h-[22px]">
                                                <label htmlFor="add-expense-description" className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                                                    Description *
                                                </label>
                                            </div>
                                            <div className="relative">
                                                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
                                                    <FileText className="h-4 w-4 text-slate-400" />
                                                </div>
                                                <input
                                                    id="add-expense-description"
                                                    type="text"
                                                    name="description"
                                                    value={newExpense.description}
                                                    onChange={handleInputChange}
                                                    placeholder="What is this transaction for?"
                                                    className={`block w-full rounded-2xl border py-2.5 md:min-h-[50px] pl-10 pr-4 text-sm font-medium transition-all focus:outline-none ${
                                                        formErrors.description
                                                            ? "border-rose-300 bg-rose-50 text-rose-900 focus:ring-2 focus:ring-rose-500/20"
                                                            : "border-slate-200 bg-slate-50 text-slate-800 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
                                                    }`}
                                                />
                                            </div>
                                            {formErrors.description && <p className="mt-1 text-xs font-semibold text-rose-600">{formErrors.description}</p>}
                                        </div>

                                        {/* Category Visual Grid Selector */}
                                        <div className="md:col-span-2">
                                            <span className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                                Category *
                                            </span>
                                            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-7 gap-2">
                                                {orderedCategories.map((cat) => {
                                                    const CatIcon = cat.icon;
                                                    return (
                                                        <button
                                                            key={cat.label}
                                                            type="button"
                                                            onClick={() => {
                                                                setNewExpense((prev) => ({ ...prev, category: cat.label }));
                                                                if (formErrors.category) {
                                                                    setFormErrors((prev) => ({ ...prev, category: undefined }));
                                                                }
                                                            }}
                                                            className={`flex flex-col items-center justify-center p-2 md:py-2 md:px-1.5 rounded-2xl border transition-all active:scale-95 cursor-pointer ${
                                                                newExpense.category === cat.label
                                                                    ? "border-emerald-500 bg-emerald-50 text-emerald-800 font-bold shadow-sm"
                                                                    : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                                                            }`}>
                                                            <CatIcon className="h-4 w-4 shrink-0" />
                                                            <span className="text-[11px] font-semibold mt-1 truncate max-w-full">{cat.label}</span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                            {formErrors.category && <p className="mt-1 text-xs font-semibold text-rose-600">{formErrors.category}</p>}
                                        </div>

                                        {/* Payment Method Selector */}
                                        <div className="md:col-span-2">
                                            <span id="payment-method-label" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                                Payment Method *
                                            </span>
                                            <div role="radiogroup" aria-labelledby="payment-method-label" className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                                                {paymentModes.map(({ value, label, icon: Icon }) => {
                                                    const isSelected = newExpense.paymentType === value;
                                                    return (
                                                        <button
                                                            key={value}
                                                            type="button"
                                                            role="radio"
                                                            aria-checked={isSelected}
                                                            onClick={() => {
                                                                setNewExpense((prev) => ({ ...prev, paymentType: value }));
                                                                if (formErrors.paymentType) {
                                                                    setFormErrors((prev) => ({ ...prev, paymentType: undefined }));
                                                                }
                                                            }}
                                                            className={`flex w-full cursor-pointer items-center justify-start rounded-2xl border-2 px-3.5 py-2.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/30 ${
                                                                isSelected
                                                                    ? "border-emerald-500 bg-emerald-50 text-emerald-800 shadow-sm"
                                                                    : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                                                            }`}>
                                                            <Icon className={`mr-2 h-4 w-4 shrink-0 ${isSelected ? "text-emerald-600" : "text-slate-400"}`} />
                                                            <span className="text-xs font-semibold truncate">{label}</span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                            {formErrors.paymentType && <p className="mt-1 text-xs font-semibold text-rose-600">{formErrors.paymentType}</p>}
                                        </div>
                                    </div>
                                </div>

                                {/* Action Buttons */}
                                <div className="p-4 sm:px-6 border-t border-slate-100 bg-slate-50 flex gap-3 shrink-0">
                                    <button
                                        type="submit"
                                        disabled={loading === "add"}
                                        className="flex-1 rounded-2xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 active:scale-[0.99] transition-all disabled:opacity-50 cursor-pointer">
                                        {loading === "add" ? "Adding..." : "Add Transaction"}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={handleAddMoreExpense}
                                        disabled={loading === "add"}
                                        className="rounded-2xl border border-emerald-600 px-4 py-3 text-sm font-bold text-emerald-600 hover:bg-emerald-50 transition-all active:scale-[0.99] disabled:opacity-50 cursor-pointer">
                                        {loading === "add" ? "Saving..." : "Save & Add More"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>,
                    document.body
                )}

            {/* Delete Confirmation Modal */}
            <DeleteConfirmationModal
                isOpen={showDeleteModal}
                onClose={handleDeleteCancel}
                onConfirm={handleDeleteConfirm}
                expenseData={expenseToDelete}
                isLoading={isDeleting}
            />

            {/* Statement Verification Modal */}
            <StatementVerificationModal
                isOpen={isStatementModalOpen}
                onClose={() => setIsStatementModalOpen(false)}
            />
        </main>
    );
}

export default Home;
