import { CreditCard, Trash2, Package, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { categories, paymentModes } from "../components/categories";
import { MONTHS, parseDateParts } from "../lib/expenseUtils";

const formatDate = (dateString) => {
    const parts = parseDateParts(dateString);
    if (!parts) return "";
    const day = String(parts.day).padStart(2, "0");
    const month = MONTHS[parts.month - 1];
    const year = String(parts.year).slice(-2);
    return `${day} ${month} '${year}`;
};

const getCategoryMeta = (categoryName) => {
    const category = categories.find((c) => c.label === categoryName);
    if (!category) {
        return {
            icon: Package,
            gradient: "from-slate-500 to-slate-700",
            badgeBg: "bg-slate-100 text-slate-700 border-slate-200",
            glow: "shadow-slate-500/20"
        };
    }
    return category;
};

const ExpenseCard = ({ expense, onDelete }) => {
    const { amount, category, description, date, paymentType, transaction_type = "DEBIT" } = expense;
    const meta = getCategoryMeta(category);
    const IconComponent = meta.icon;
    const modeObj = paymentModes.find((m) => m.value === paymentType);
    const ModeIconComponent = modeObj?.icon || CreditCard;
    const isCredit = transaction_type === "CREDIT";

    return (
        <article className="group relative transition-all duration-300">
            <div
                className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 shadow-xs transition-all sm:items-center sm:p-4 ${
                    isCredit
                        ? "border-emerald-200 bg-emerald-50/40 hover:border-emerald-500/50 hover:shadow-card-hover"
                        : "border-slate-200 bg-white hover:border-emerald-500/40 hover:shadow-card-hover"
                }`}
            >
                {/* Category Icon */}
                <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr ${meta.gradient} text-white shadow-sm sm:h-12 sm:w-12 sm:rounded-2xl`}
                >
                    <IconComponent className="h-5 w-5 stroke-[2]" />
                </div>

                {/* Main Content */}
                <div className="min-w-0 flex-1 space-y-1.5">
                    {/* Top Row: Amount + Date + Delete */}
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                    className={`text-base font-black tracking-tight sm:text-lg ${
                                        isCredit ? "text-emerald-700" : "text-slate-900"
                                    }`}
                                >
                                    {isCredit ? "+" : "-"}₹
                                    {Number(amount).toLocaleString("en-IN", {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2
                                    })}
                                </span>
                                <span
                                    className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider ${
                                        isCredit
                                            ? "border border-emerald-300 bg-emerald-100 text-emerald-800"
                                            : "border border-slate-200 bg-slate-100 text-slate-600"
                                    }`}
                                >
                                    {isCredit ? (
                                        <ArrowUpRight className="h-3 w-3 stroke-[3]" />
                                    ) : (
                                        <ArrowDownRight className="h-3 w-3 stroke-[3]" />
                                    )}
                                    <span>{isCredit ? "Credit" : "Debit"}</span>
                                </span>
                            </div>

                            <p className="mt-0.5 line-clamp-2 text-xs font-semibold text-slate-600 sm:truncate">
                                {description || "No description provided"}
                            </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                            <span className="text-[11px] font-bold text-slate-400">
                                {formatDate(date)}
                            </span>
                            <button
                                type="button"
                                onClick={() => onDelete(expense)}
                                className="cursor-pointer rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-400 transition-all hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 active:scale-95"
                                title="Delete transaction"
                                aria-label="Delete expense"
                            >
                                <Trash2 className="h-4 w-4" />
                            </button>
                        </div>
                    </div>

                    {/* Bottom Metadata Row: Category + Payment Mode */}
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${meta.badgeBg}`}
                        >
                            <IconComponent className="h-3 w-3" />
                            <span>{category}</span>
                        </span>
                        <div className="inline-flex items-center space-x-1 rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                            <ModeIconComponent
                                className={`h-3 w-3 ${
                                    modeObj?.color ? modeObj.color.split(" ")[0] : "text-emerald-600"
                                }`}
                            />
                            <span>{modeObj?.label || paymentType}</span>
                        </div>
                    </div>
                </div>
            </div>
        </article>
    );
};

export default ExpenseCard;