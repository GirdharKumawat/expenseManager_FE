import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import {
    setExpenses,
    setLoading,
    setSummaryLoading,
    setMonthlySummary,
    removeExpense,
    addExpense,
    addExpensesBulk
} from "./expenseSlice";
import axiosAPI from "../../axios";

const useExpense = () => {
    const dispatch = useDispatch();
    const monthlySummary = useSelector((state) => state.expense.monthlySummary);

    // Fetch monthly carry-forward summary for the specified { year, month } (defaults to current month on backend)
    const getMonthlySummary = async ({ year, month } = {}) => {
        try {
            dispatch(setSummaryLoading(true));
            const params = {};
            if (year != null) params.year = year;
            if (month != null) params.month = month;

            const response = await axiosAPI.get("api/transactions/monthly-summary", { params });
            if (response.status === 200) {
                dispatch(setMonthlySummary(response.data));
                return response.data;
            }
            return null;
        } catch (error) {
            toast.error("Failed to fetch monthly balance summary", {
                duration: 3000,
                position: "top-center"
            });
            return null;
        } finally {
            dispatch(setSummaryLoading(false));
        }
    };

    const refreshActiveMonthlySummary = async () => {
        if (monthlySummary?.year && monthlySummary?.month) {
            await getMonthlySummary({ year: monthlySummary.year, month: monthlySummary.month });
        } else {
            await getMonthlySummary();
        }
    };

    // function to fetch expenses
    const getExpenses = async () => {
        try {
            dispatch(setLoading("get"));
            const response = await axiosAPI.get("api/get/expenses/");

            if (response.status === 200) {
                const data = response.data;
                dispatch(setExpenses(data.data));
            }
        } catch (error) {
            // 401 errors are now handled automatically by axios interceptor
            toast.error("An error occurred while fetching expenses", {
                duration: 3000,
                position: "top-center"
            });
        } finally {
            dispatch(setLoading(""));
        }
    };

    // function to add an expense
    const postExpense = async (expenseData) => {
        try {
            dispatch(setLoading("add"));
            const response = await axiosAPI.post("api/add/expense/", expenseData);

            if (response.status === 201) {
                const data = response.data;
                toast.success("Transaction added successfully", {
                    duration: 3000,
                    position: "top-center"
                });
                dispatch(addExpense(data.data));
                await refreshActiveMonthlySummary();
                return true;
            }
            return false;
        } catch (error) {
            // 401 errors are now handled automatically by axios interceptor
            toast.error("An error occurred while adding the expense", {
                duration: 3000,
                position: "top-center"
            });
            return false;
        } finally {
            dispatch(setLoading(""));
        }
    };

    // function to add multiple verified expenses
    const postBulkExpenses = async (expensesList) => {
        try {
            dispatch(setLoading("bulk_add"));
            const response = await axiosAPI.post("api/add/expenses/bulk/", { expenses: expensesList });

            if (response.status === 201) {
                const data = response.data;
                toast.success(`${data.data.length} transactions saved successfully!`, {
                    duration: 4000,
                    position: "top-center"
                });
                dispatch(addExpensesBulk(data.data));
                await refreshActiveMonthlySummary();
                return true;
            }
        } catch (error) {
            toast.error("Failed to save imported transactions", {
                duration: 3000,
                position: "top-center"
            });
            return false;
        } finally {
            dispatch(setLoading(""));
        }
    };

    // function to parse bank/UPI statement file
    const parseStatement = async (fileObj) => {
        try {
            dispatch(setLoading("parse"));
            const formData = new FormData();
            formData.append("file", fileObj);

            const response = await axiosAPI.post("api/parse-statement/", formData, {
                headers: {
                    "Content-Type": "multipart/form-data"
                }
            });

            if (response.status === 200) {
                toast.success(`Successfully parsed ${response.data.count} transactions!`, {
                    duration: 3000,
                    position: "top-center"
                });
                return response.data;
            }
        } catch (error) {
            toast.error(error.response?.data?.error || "Failed to parse statement file", {
                duration: 4000,
                position: "top-center"
            });
            return null;
        } finally {
            dispatch(setLoading(""));
        }
    };

    // function to delete an expense
    const deleteExpense = async (expenseId) => {
        try {
            dispatch(setLoading("delete"));
            const response = await axiosAPI.delete(`api/delete/expense/${expenseId}/`);

            if (response.status === 204) {
                toast.success("Expense deleted successfully", {
                    duration: 3000,
                    position: "top-center"
                });
                dispatch(removeExpense(expenseId));
                await refreshActiveMonthlySummary();
            }
        } catch (error) {
            // 401 errors are now handled automatically by axios interceptor
            toast.error("An error occurred while deleting the expense", {
                duration: 3000,
                position: "top-center"
            });
        } finally {
            dispatch(setLoading(""));
        }
    };

    // function to test cookie authentication
    const testCookieAuth = async () => {
        try {
            const response = await axiosAPI.get("api/auth/isauthenticated/");
            return true;
        } catch (error) {
            return false;
        }
    };

    return {
        getExpenses,
        getMonthlySummary,
        deleteExpense,
        postExpense,
        postBulkExpenses,
        parseStatement,
        testCookieAuth
    };
};

export default useExpense;
