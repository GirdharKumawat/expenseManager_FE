import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Home from "./app/Home.jsx";
import ExpenseAnalysisPage from "./app/ExpenseAnalysisPage.jsx";
import Groups from "./app/Groups.jsx";
import Signup from "@/app/Signup.jsx";
import Login from "@/app/Login.jsx";
import { Outlet } from "react-router";
import BottomNavBar from "@/components/BottomNavBar.jsx";
import HeadNavBar from "@/components/HeadNavBar.jsx";
import Account from "@/app/Account.jsx";
import UserGuide from "@/components/UserGuide.jsx";
import TermsAndConditions from "@/components/TermsAndConditions.jsx";
import PrivacyPolicy from "@/components/PrivacyPolicy.jsx";
import ProtectedComponents from "./components/ProtectedComponents.jsx";
import { Toaster } from "sonner";

/**
 * Layout with Bottom Navigation Bar
 */

function LayoutWithBottomNavBar() {
    return (
        <>
            <Outlet />
            <BottomNavBar />
        </>
    );
}
function LayoutWithHeadNavBar() {
    return (
        <div className="min-h-screen overflow-x-clip pt-14 sm:pt-[68px]">
            <HeadNavBar />
            <Outlet />
        </div>
    );
}

/**
 * App Component
 */

function App() {
    return (
        <>
            <BrowserRouter>
                <Routes>
                    <Route element={<LayoutWithHeadNavBar />}>
                        <Route element={<LayoutWithBottomNavBar />}>
                            <Route
                                path="/"
                                element={
                                    <ProtectedComponents>
                                        <Home />
                                    </ProtectedComponents>
                                }
                            />
                            <Route
                                path="/account"
                                element={
                                    <ProtectedComponents>
                                        <Account />
                                    </ProtectedComponents>
                                }
                            />
                            <Route
                                path="/analysis"
                                element={
                                    <ProtectedComponents>
                                        <ExpenseAnalysisPage />
                                    </ProtectedComponents>
                                }
                            />
                            <Route
                                path="/groups"
                                element={
                                    <ProtectedComponents>
                                        <Groups />
                                    </ProtectedComponents>
                                }
                            />
                        </Route>
                    </Route>

                    {/* Pages without Bottom Navigation Bar */}
                    <Route path="/guide" element={<UserGuide />} />
                    <Route path="/terms" element={<TermsAndConditions />} />
                    <Route path="/privacy" element={<PrivacyPolicy />} />
                    <Route path="/signup" element={<Signup />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </BrowserRouter>
            <Toaster richColors position="top-center" />
        </>
    );
}

export default App;
