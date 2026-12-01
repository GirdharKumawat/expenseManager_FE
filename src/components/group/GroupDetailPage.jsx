import { useState } from "react";
import { ArrowLeft, Plus, TrendingDown, TrendingUp, Calculator, Trash2, Users, Receipt, History } from "lucide-react";
import AddExpenseModal from "./AddExpenseModal";
import AddMember from "./AddMemberModal";
import SettleUpModal from "./SettleUpModal";
import DeleteGroupModal from "./DeleteGroupModal";
import { useSelector } from "react-redux";
import useGroup from "../../features/group/useGroup";
import Loader from "../ui/Loader";

const GroupDetailPage = ({ currGroup, onBack }) => {
    const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);
    const [showAddMemberModal, setShowAddMemberModal] = useState(false);
    const [showSettleUpModal, setShowSettleUpModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [activeTab, setActiveTab] = useState("payments");

    const { loading, groups } = useSelector((state) => state.group);
    const group = groups.find((g) => g.id === currGroup.id) || currGroup;

    const [expenseData, setExpenseData] = useState({
        group: group.id,
        title: "",
        amount: "",
        paidBy: "",
        note: "",
        shares: []
    });

    const { postGroupExpense, deleteGroup } = useGroup();

    const calculateMemberPayments = () => {
        return group.membersList.map((member) => {
            const memberName = member.name || member;
            return {
                id: member.id || memberName,
                name: memberName,
                paid: member.totalPaid || 0,
                share: member.totalShare || 0,
                balance: member.balance || 0
            };
        });
    };

    const generateSettleUpTransactions = () => {
        return group.settlements || [];
    };

    const handlePostexpense = () => {
        setShowAddExpenseModal(false);
        postGroupExpense(expenseData);
    };

    const handleDeleteGroup = () => {
        setShowDeleteModal(true);
    };

    const confirmDeleteGroup = () => {
        deleteGroup(group.id);
        setShowDeleteModal(false);
        onBack();
    };

    return (
        <main className="mx-auto max-w-6xl px-3.5 sm:px-6 py-4 sm:py-6 pb-28 space-y-4 sm:space-y-6 min-h-screen">
            {/* Top Navigation & Action Header */}
            <header className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3 min-w-0">
                        <button
                            type="button"
                            onClick={onBack}
                            className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-emerald-600 hover:text-white transition-colors"
                            aria-label="Go back to groups"
                            title="Go back to groups">
                            <ArrowLeft className="h-5 w-5" />
                        </button>
                        <div className="min-w-0">
                            <h1 className="truncate text-lg sm:text-2xl font-extrabold text-slate-900">{group.name}</h1>
                            <p className="text-xs font-semibold text-slate-500">
                                Total Expense: ₹{(group.totalExpense || 0).toLocaleString()}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Quick Action Buttons */}
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 pt-2 border-t border-slate-100">
                    <button
                        type="button"
                        onClick={() => setShowAddMemberModal(true)}
                        className="inline-flex items-center justify-center space-x-1.5 rounded-xl bg-slate-900 px-3 py-2.5 sm:px-3.5 sm:py-2 text-xs font-bold text-white shadow-xs hover:bg-slate-800 transition-all">
                        <Plus className="h-4 w-4 shrink-0" />
                        <span>Add Member</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowAddExpenseModal(true)}
                        className="inline-flex items-center justify-center space-x-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 sm:px-3.5 sm:py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 transition-all">
                        <Plus className="h-4 w-4 shrink-0" />
                        <span>Add Expense</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowSettleUpModal(true)}
                        className="inline-flex items-center justify-center space-x-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2.5 sm:px-3.5 sm:py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition-all">
                        <Calculator className="h-4 w-4 shrink-0" />
                        <span>Settle Up</span>
                    </button>
                    <button
                        type="button"
                        onClick={handleDeleteGroup}
                        className="inline-flex items-center justify-center space-x-1.5 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2.5 sm:px-3.5 sm:py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 transition-all sm:ml-auto">
                        <Trash2 className="h-4 w-4 shrink-0" />
                        <span>Delete</span>
                    </button>
                </div>
            </header>

            {loading === "postMember" && <Loader />}

            {/* Balance Overview Card */}
            <section
                aria-label="Your group balance"
                className={`rounded-2xl p-4 sm:p-5 shadow-xs transition-all ${
                    group.userBalance >= 0
                        ? "border border-emerald-200 bg-emerald-50/60 text-emerald-900"
                        : "border border-rose-200 bg-rose-50/60 text-rose-900"
                }`}>
                <div className="flex items-center justify-between">
                    <div>
                        <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-500">Your Group Balance</span>
                        <div className="flex items-center space-x-2 mt-1">
                            {group.userBalance >= 0 ? (
                                <TrendingUp className="h-5 w-5 text-emerald-600" />
                            ) : (
                                <TrendingDown className="h-5 w-5 text-rose-600" />
                            )}
                            <span className="text-lg sm:text-2xl font-extrabold tracking-tight">
                                {group.userBalance >= 0 ? "You are owed ₹" : "You owe ₹"}
                                {Math.abs(group.userBalance || 0).toLocaleString()}
                            </span>
                        </div>
                    </div>
                </div>
            </section>

            {/* Navigation Tabs */}
            <nav
                aria-label="Group sections"
                className="rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs grid grid-cols-3 gap-1">
                <button
                    type="button"
                    onClick={() => setActiveTab("payments")}
                    className={`flex items-center justify-center space-x-1.5 py-2.5 px-2 sm:px-3 rounded-xl text-[11px] sm:text-xs font-bold transition-all ${
                        activeTab === "payments"
                            ? "bg-slate-900 text-white shadow-xs"
                            : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                    }`}>
                    <Receipt className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                    <span className="sm:hidden">Summary</span>
                    <span className="hidden sm:inline">Total Paid &amp; Summary</span>
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab("members")}
                    className={`flex items-center justify-center space-x-1.5 py-2.5 px-2 sm:px-3 rounded-xl text-[11px] sm:text-xs font-bold transition-all ${
                        activeTab === "members"
                            ? "bg-slate-900 text-white shadow-xs"
                            : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                    }`}>
                    <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                    <span>Members</span>
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab("history")}
                    className={`flex items-center justify-center space-x-1.5 py-2.5 px-2 sm:px-3 rounded-xl text-[11px] sm:text-xs font-bold transition-all ${
                        activeTab === "history"
                            ? "bg-slate-900 text-white shadow-xs"
                            : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                    }`}>
                    <History className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                    <span className="sm:hidden">History</span>
                    <span className="hidden sm:inline">Expense History</span>
                </button>
            </nav>

            {/* Tab Contents */}
            <section className="space-y-4">
                {activeTab === "payments" && (
                    <div className="space-y-4">
                        <div className="space-y-2.5">
                            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider px-1">Total Paid Per Member</h2>
                            {calculateMemberPayments().map((member) => (
                                <div
                                    key={member.name}
                                    className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                                    <div className="flex items-center space-x-3">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 font-bold text-emerald-700">
                                            {member.name.charAt(0)}
                                        </div>
                                        <span className="font-bold text-slate-800">{member.name}</span>
                                    </div>
                                    <span className="font-extrabold text-slate-900">
                                        ₹{(member.paid || 0).toLocaleString()}
                                    </span>
                                </div>
                            ))}
                        </div>

                        {/* Personal Spending Summary */}
                        {group.membersSpending && group.membersSpending.length > 0 && (
                            <div className="space-y-2.5 pt-2">
                                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-800 uppercase tracking-wider px-1">
                                    <Receipt className="h-4 w-4 text-emerald-600" />
                                    <span>Personal Spending Share</span>
                                </h2>
                                {group.membersSpending.map((member) => (
                                    <div
                                        key={member.name}
                                        className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                                        <div className="flex items-center space-x-3">
                                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 font-bold text-purple-700">
                                                {member.name.charAt(0)}
                                            </div>
                                            <div>
                                                <span className="font-bold text-slate-800">{member.name}</span>
                                                <p className="text-[11px] text-slate-400">Share of total group spend</p>
                                            </div>
                                        </div>
                                        <span className="font-extrabold text-slate-900">
                                            ₹{(member.total_spending || 0).toLocaleString()}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {activeTab === "members" && (
                    <div className="space-y-2.5">
                        <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider px-1">Group Members</h2>
                        {group.membersList.map((member, index) => (
                            <div
                                key={member.id || index}
                                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                                <div className="flex items-center space-x-3">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-100 font-bold text-teal-700">
                                        {member.name.charAt(0)}
                                    </div>
                                    <span className="font-bold text-slate-800">{member.name}</span>
                                </div>
                                <div>
                                    {member.balance === 0 ? (
                                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                                            Settled
                                        </span>
                                    ) : member.balance > 0 ? (
                                        <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                                            +₹{member.balance}
                                        </span>
                                    ) : (
                                        <span className="inline-flex rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                                            ₹{member.balance}
                                        </span>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {activeTab === "history" && (
                    <div className="space-y-3">
                        <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider px-1">Group Transactions</h2>
                        {group.expenses && group.expenses.length > 0 ? (
                            group.expenses.map((expense) => (
                                <article
                                    key={expense.id}
                                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-2">
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <h3 className="font-bold text-slate-900">{expense.title}</h3>
                                            <p className="text-xs font-medium text-slate-500">Paid by {expense.paidBy} on {expense.date}</p>
                                        </div>
                                        <span className="text-base font-extrabold text-slate-900">
                                            ₹{(expense.amount || 0).toLocaleString()}
                                        </span>
                                    </div>
                                    {expense.splitBetween && (
                                        <div className="text-xs text-slate-500 pt-1 border-t border-slate-100">
                                            <span className="font-semibold text-slate-700">Split between:</span> {expense.splitBetween.join(", ")}
                                        </div>
                                    )}
                                </article>
                            ))
                        ) : (
                            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
                                No group expenses added yet.
                            </div>
                        )}
                    </div>
                )}
            </section>

            {/* Modals */}
            {showAddExpenseModal && (
                <AddExpenseModal
                    expenseData={expenseData}
                    setExpenseData={setExpenseData}
                    onSubmit={handlePostexpense}
                    onClose={() => setShowAddExpenseModal(false)}
                    group={group}
                />
            )}
            {showAddMemberModal && (
                <AddMember onClose={() => setShowAddMemberModal(false)} group={group} />
            )}
            {showSettleUpModal && (
                <SettleUpModal
                    group={group}
                    onClose={() => setShowSettleUpModal(false)}
                    generateSettleUpTransactions={generateSettleUpTransactions}
                />
            )}
            {showDeleteModal && (
                <DeleteGroupModal
                    group={group}
                    onConfirm={confirmDeleteGroup}
                    onClose={() => setShowDeleteModal(false)}
                    isLoading={loading === "deleteGroup"}
                />
            )}
        </main>
    );
};

export default GroupDetailPage;
