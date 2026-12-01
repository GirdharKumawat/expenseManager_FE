import { createSlice } from "@reduxjs/toolkit";

const initialState = {
    loading: "",
    summaryLoading: false,
    expenses: [],
    monthlySummary: null
};
const expenseSlice = createSlice({
    name: "expenses",
    initialState,
    reducers: {
        setLoading(state, action) {
            state.loading = action.payload;
        },
        setSummaryLoading(state, action) {
            state.summaryLoading = action.payload;
        },
        setMonthlySummary(state, action) {
            state.monthlySummary = action.payload;
        },
        setExpenses(state, action) {
            state.expenses = action.payload;
        },
        addExpense(state, action) {
            state.expenses = [action.payload, ...state.expenses];
        },
        addExpensesBulk(state, action) {
            state.expenses = [...action.payload, ...state.expenses];
        },
        removeExpense(state, action) {
            state.expenses = state.expenses.filter((expense) => expense.id !== action.payload);
        }
    }
});
export const {
    setLoading,
    setSummaryLoading,
    setMonthlySummary,
    setExpenses,
    addExpense,
    addExpensesBulk,
    removeExpense
} = expenseSlice.actions;
export default expenseSlice.reducer;
