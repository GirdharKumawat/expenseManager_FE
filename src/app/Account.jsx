import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { useAuth } from "../features/auth/useAuth";
import { Book, LogOut, ShieldCheck, FileText, User, Mail, ChevronRight } from "lucide-react";

function Account() {
    const navigate = useNavigate();
    const { logoutUser, fetchUser } = useAuth();
    const { username, email } = useSelector((state) => state.auth);

    useEffect(() => {
        if (!username) {
            fetchUser();
        }
    }, []);

    const handleLogout = () => {
        logoutUser();
        navigate("/login");
    };

    return (
        <main className="mx-auto max-w-md space-y-6 px-4 py-8 pb-28 sm:px-6">
            <header>
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                    Account Profile
                </h1>
                <p className="mt-1 text-sm font-medium text-slate-500">
                    Manage your account and preferences
                </p>
            </header>

            {username ? (
                <div className="space-y-4">
                    {/* Profile Header Card */}
                    <section
                        aria-label="User profile"
                        className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-xs"
                    >
                        <div className="flex items-center space-x-4">
                            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-600 text-2xl font-extrabold text-white shadow-sm">
                                {username.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0 flex-1">
                                <h2 className="truncate text-xl font-bold text-slate-900">{username}</h2>
                                <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs font-medium text-slate-500">
                                    <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                    <span className="truncate">{email || "No email linked"}</span>
                                </p>
                            </div>
                        </div>
                    </section>

                    {/* Quick Menu Options */}
                    <nav
                        aria-label="Account links and settings"
                        className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs"
                    >
                        <button
                            type="button"
                            onClick={() => navigate("/guide")}
                            className="group flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-slate-50"
                        >
                            <div className="flex items-center space-x-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                                    <Book className="h-5 w-5" />
                                </div>
                                <div>
                                    <h3 className="text-sm font-bold text-slate-800 transition-colors group-hover:text-emerald-700">
                                        User Guide
                                    </h3>
                                    <p className="text-xs text-slate-500">How tracking and group splits work</p>
                                </div>
                            </div>
                            <ChevronRight className="h-5 w-5 text-slate-400 transition-all group-hover:translate-x-0.5 group-hover:text-emerald-600" />
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate("/terms")}
                            className="group flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-slate-50"
                        >
                            <div className="flex items-center space-x-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                                    <FileText className="h-5 w-5" />
                                </div>
                                <div>
                                    <h3 className="text-sm font-bold text-slate-800 transition-colors group-hover:text-blue-700">
                                        Terms of Service
                                    </h3>
                                    <p className="text-xs text-slate-500">Usage terms and disclaimers</p>
                                </div>
                            </div>
                            <ChevronRight className="h-5 w-5 text-slate-400 transition-all group-hover:translate-x-0.5 group-hover:text-blue-600" />
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate("/privacy")}
                            className="group flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-slate-50"
                        >
                            <div className="flex items-center space-x-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                                    <ShieldCheck className="h-5 w-5" />
                                </div>
                                <div>
                                    <h3 className="text-sm font-bold text-slate-800 transition-colors group-hover:text-purple-700">
                                        Privacy Policy
                                    </h3>
                                    <p className="text-xs text-slate-500">How your account data is handled</p>
                                </div>
                            </div>
                            <ChevronRight className="h-5 w-5 text-slate-400 transition-all group-hover:translate-x-0.5 group-hover:text-purple-600" />
                        </button>

                        {/* Current App Version */}
                        <div className="flex w-full items-center justify-between p-4 text-left">
                            <div className="flex items-center space-x-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 text-slate-600">
                                    <User className="h-5 w-5" />
                                </div>
                                <div>
                                    <h3 className="text-sm font-bold text-slate-800">Current Version</h3>
                                    <p className="text-xs text-slate-500">v1.0.1</p>
                                </div>
                            </div>
                        </div>
                    </nav>

                    {/* Logout Button */}
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm font-bold text-rose-700 transition-all hover:bg-rose-100 hover:text-rose-800 active:scale-98"
                    >
                        <LogOut className="h-4 w-4" />
                        <span>Log Out</span>
                    </button>
                </div>
            ) : (
                <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xs">
                    <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-emerald-600 border-t-transparent" />
                    <p className="text-xs font-semibold text-slate-500">Loading user profile...</p>
                </div>
            )}
        </main>
    );
}

export default Account;
