import { SignupForm } from "@/components/signup-form.jsx";
import logo from "@/assets/logo2.png";

export default function Signup() {
    return (
        <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-4 selection:bg-emerald-500 selection:text-white sm:p-6">
            <div className="flex w-full max-w-md flex-col gap-6">
                {/* Brand Logo Header */}
                <header className="flex flex-col items-center space-y-2 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 p-2 shadow-sm">
                        <img className="h-full w-full object-contain" src={logo} alt="Expense Manager" />
                    </div>
                    <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                        Expense<span className="text-emerald-600">Manager</span>
                    </h1>
                </header>

                <SignupForm />
            </div>
        </main>
    );
}
