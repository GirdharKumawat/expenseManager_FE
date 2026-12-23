import { Link } from "react-router-dom";
import logo from "../assets/logo2.png";

const HeadNavBar = () => {
    return (
        <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center border-b border-slate-200 bg-white px-3.5 shadow-sm sm:h-[68px] sm:px-8">
            <div className="mx-auto flex w-full max-w-6xl items-center justify-between">
                <Link to="/" className="flex items-center space-x-2.5 sm:space-x-3">
                    <div className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 p-1.5 shadow-sm sm:h-10 sm:w-10">
                        <img className="h-full w-full object-contain" src={logo} alt="Expense Manager Logo" />
                    </div>
                    <div>
                        <span className="flex items-center gap-1 text-lg font-extrabold tracking-tight text-slate-900 sm:gap-1.5 sm:text-2xl">
                            <span>Expense</span>
                            <span className="text-emerald-600">Manager</span>
                        </span>
                    </div>
                </Link>
            </div>
        </header>
    );
};

export default HeadNavBar;
