import { Home, User, Users, PieChart } from "lucide-react";
import { NavLink } from "react-router-dom";
import { useState, useEffect } from "react";

function BottomNavBar() {
    const [isModalOpen, setIsModalOpen] = useState(false);

    useEffect(() => {
        const checkModalState = () => {
            const isOverflowHidden = document.body.style.overflow === "hidden";
            setIsModalOpen(isOverflowHidden);
        };

        checkModalState();

        const observer = new MutationObserver(checkModalState);
        observer.observe(document.body, { attributes: true, attributeFilter: ["style"] });

        const handleOpenExpenseEvent = () => setIsModalOpen(true);
        const handleModalEvent = (e) => {
            setIsModalOpen(e.detail?.isOpen ?? true);
        };

        window.addEventListener("open-add-expense", handleOpenExpenseEvent);
        window.addEventListener("modal-state-change", handleModalEvent);

        return () => {
            observer.disconnect();
            window.removeEventListener("open-add-expense", handleOpenExpenseEvent);
            window.removeEventListener("modal-state-change", handleModalEvent);
        };
    }, []);

    if (isModalOpen) {
        return null;
    }

    return (
        <div className="pointer-events-none fixed inset-x-0 bottom-3 z-40 px-3 pb-[env(safe-area-inset-bottom)] transition-all duration-300 animate-slideUp">
            <nav
                aria-label="Bottom Navigation"
                className="pointer-events-auto mx-auto flex max-w-md items-center justify-around rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lg sm:rounded-full sm:justify-between sm:px-5"
            >
                <NavLink
                    to="/"
                    className={({ isActive }) =>
                        `relative flex min-w-[64px] flex-col items-center justify-center rounded-xl px-3 py-1.5 transition-all duration-200 sm:rounded-full ${
                            isActive
                                ? "bg-emerald-50 font-semibold text-emerald-700"
                                : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        }`
                    }
                >
                    <Home className="h-5 w-5" />
                    <span className="mt-0.5 text-[10px] font-semibold">Home</span>
                </NavLink>

                <NavLink
                    to="/analysis"
                    className={({ isActive }) =>
                        `relative flex min-w-[64px] flex-col items-center justify-center rounded-xl px-3 py-1.5 transition-all duration-200 sm:rounded-full ${
                            isActive
                                ? "bg-emerald-50 font-semibold text-emerald-700"
                                : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        }`
                    }
                >
                    <PieChart className="h-5 w-5" />
                    <span className="mt-0.5 text-[10px] font-semibold">Analysis</span>
                </NavLink>

                <NavLink
                    to="/groups"
                    className={({ isActive }) =>
                        `relative flex min-w-[64px] flex-col items-center justify-center rounded-xl px-3 py-1.5 transition-all duration-200 sm:rounded-full ${
                            isActive
                                ? "bg-emerald-50 font-semibold text-emerald-700"
                                : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        }`
                    }
                >
                    <Users className="h-5 w-5" />
                    <span className="mt-0.5 text-[10px] font-semibold">Groups</span>
                </NavLink>

                <NavLink
                    to="/account"
                    className={({ isActive }) =>
                        `relative flex min-w-[64px] flex-col items-center justify-center rounded-xl px-3 py-1.5 transition-all duration-200 sm:rounded-full ${
                            isActive
                                ? "bg-emerald-50 font-semibold text-emerald-700"
                                : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        }`
                    }
                >
                    <User className="h-5 w-5" />
                    <span className="mt-0.5 text-[10px] font-semibold">Account</span>
                </NavLink>
            </nav>
        </div>
    );
}

export default BottomNavBar;
