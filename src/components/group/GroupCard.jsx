import { Users, ChevronRight, UserCheck } from "lucide-react";

const GroupCard = ({ group, onClick }) => (
    <article className="group relative">
        <button
            type="button"
            onClick={() => onClick(group)}
            className="w-full text-left cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-5 shadow-xs transition-all duration-300 hover:border-emerald-500/40 hover:shadow-md"
        >
            <div className="flex items-center justify-between gap-3 sm:gap-4">
                <div className="flex items-center space-x-3 sm:space-x-3.5 min-w-0 flex-1">
                    <div className="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-emerald-600 text-white shadow-sm">
                        <Users className="h-5 w-5 sm:h-6 sm:w-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                        <h2 className="truncate text-sm sm:text-lg font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                            {group.name}
                        </h2>
                        <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] sm:text-xs font-medium text-slate-500 mt-0.5">
                            <span className="flex items-center gap-1 shrink-0">
                                <UserCheck className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-slate-400" />
                                {group.members} {group.members === 1 ? "member" : "members"}
                            </span>
                            <span className="hidden sm:inline">•</span>
                            <span className="truncate">By {group.createdBy}</span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
                    <div className="text-right">
                        <p className="text-[10px] sm:text-xs font-semibold text-slate-400">Total Spend</p>
                        <p className="text-sm sm:text-base font-extrabold text-slate-900">
                            ₹{(group.totalExpense || 0).toLocaleString()}
                        </p>
                        <div className="mt-1">
                            {group.userBalance === 0 ? (
                                <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] sm:text-xs font-semibold text-slate-600">
                                    All settled
                                </span>
                            ) : group.userBalance > 0 ? (
                                <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200/60 px-2 py-0.5 text-[10px] sm:text-xs font-bold text-emerald-700">
                                    Owed ₹{group.userBalance.toLocaleString()}
                                </span>
                            ) : (
                                <span className="inline-flex items-center rounded-full bg-rose-50 border border-rose-200/60 px-2 py-0.5 text-[10px] sm:text-xs font-bold text-rose-700">
                                    Owe ₹{Math.abs(group.userBalance).toLocaleString()}
                                </span>
                            )}
                        </div>
                    </div>
                    <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all" />
                </div>
            </div>
        </button>
    </article>
);

export default GroupCard;