import { Link } from "react-router-dom";
import logo from "../assets/logo2.png";

const HeadNavBar = () => {
    return (
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white px-3.5 py-2.5 shadow-xs sm:px-8 sm:py-3.5">
            <div className="mx-auto flex max-w-6xl items-center justify-between">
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
