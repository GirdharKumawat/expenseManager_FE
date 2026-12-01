export const MONTHS = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec"
];

/**
 * Parse a "YYYY-MM-DD" (or ISO timestamp) date string without UTC-midnight timezone shifts.
 * Returns { year, month, day } with 1-indexed month, or null if invalid.
 */
export function parseDateParts(dateValue) {
    if (!dateValue) return null;

    if (typeof dateValue === "string") {
        const match = dateValue.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (match) {
            const year = Number(match[1]);
            const month = Number(match[2]);
            const day = Number(match[3]);
            if (year >= 1 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
                return { year, month, day };
            }
        }
    }

    const parsed = new Date(dateValue);
    if (Number.isNaN(parsed.getTime())) return null;

    return {
        year: parsed.getFullYear(),
        month: parsed.getMonth() + 1,
        day: parsed.getDate()
    };
}

/**
 * Format a date string into "Mon YYYY" (e.g. "Dec 2026").
 */
export function getMonthLabelFromDate(dateValue) {
    const parts = parseDateParts(dateValue);
    if (!parts) return "";
    return `${MONTHS[parts.month - 1]} ${parts.year}`;
}

/**
 * Convert a monthFilter label like "Dec 2026" to { year: 2026, month: 12 }.
 * Returns null for "all" or invalid values.
 */
export function parseMonthFilter(monthFilter) {
    if (!monthFilter || monthFilter === "all") return null;
    const [monStr, yearStr] = monthFilter.split(" ");
    const monthIndex = MONTHS.indexOf(monStr);
    const year = Number(yearStr);
    if (monthIndex === -1 || !Number.isInteger(year) || year < 1 || year > 9999) {
        return null;
    }
    return { year, month: monthIndex + 1 };
}

/**
 * Build an ordered (newest-first) list of "Mon YYYY" options spanning from the
 * earliest transaction month (or 6 months ago) through the current month so empty
 * carry-forward months remain selectable.
 */
export function buildMonthOptions(expenses = [], now = new Date()) {
    const currentIndex = now.getFullYear() * 12 + now.getMonth();
    const defaultStartIndex = currentIndex - 5;

    let minIndex = defaultStartIndex;
    let maxIndex = currentIndex;
    const outlierIndices = new Set();

    expenses.forEach((expense) => {
        const parts = parseDateParts(expense?.date);
        if (!parts) return;
        const idx = parts.year * 12 + (parts.month - 1);

        // Guard contiguous fill to a realistic 10-year window while still keeping outliers selectable
        if (idx >= currentIndex - 120 && idx <= currentIndex + 24) {
            if (idx < minIndex) minIndex = idx;
            if (idx > maxIndex) maxIndex = idx;
        } else {
            outlierIndices.add(idx);
        }
    });

    const allIndices = new Set(outlierIndices);
    for (let idx = minIndex; idx <= maxIndex; idx += 1) {
        allIndices.add(idx);
    }

    return Array.from(allIndices)
        .sort((a, b) => b - a)
        .map((idx) => {
            const year = Math.floor(idx / 12);
            const month = idx % 12;
            return `${MONTHS[month]} ${year}`;
        });
}

/**
 * Convert a numeric or decimal-string rupee value to integer paise.
 */
export function toPaise(value) {
    const num = Number(value);
    if (!Number.isFinite(num)) return 0;
    return Math.round(num * 100);
}

/**
 * Sum item amounts using integer paise math to avoid floating-point drift.
 */
export function sumAmountsINR(items, predicate = () => true) {
    const totalPaise = items.reduce((sum, item) => {
        if (!predicate(item)) return sum;
        return sum + toPaise(item?.amount);
    }, 0);
    return totalPaise / 100;
}

/**
 * Format an absolute amount in Indian Rupee grouping (e.g. "1,234.56").
 */
export function formatINR(value) {
    return Math.abs(Number(value || 0)).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

/**
 * Format a signed rupee amount cleanly (e.g. "-₹1,500.00" or "₹1,500.00").
 */
export function formatSignedINR(value) {
    const num = Number(value || 0);
    const formatted = formatINR(num);
    return num < 0 ? `-₹${formatted}` : `₹${formatted}`;
}
