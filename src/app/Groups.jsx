import { useEffect, useState } from "react";
import { Plus, Users } from "lucide-react";
import GroupCard from "../components/group/GroupCard";
import CreateGroupModal from "../components/group/CreateGroupModal";
import GroupDetailPage from "../components/group/GroupDetailPage";
import { useSelector } from "react-redux";
import Loader from "../components/ui/Loader";
import useGroup from "../features/group/useGroup";
import Skeleton from "../components/ui/Skeleton";

function Groups() {
    const { loading, groups } = useSelector((state) => state.group);
    const { fetchGroups } = useGroup();

    const [isGroupOpen, setIsGroupOpen] = useState(false);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [selectedGroup, setSelectedGroup] = useState({});

    useEffect(() => {
        if (!groups || groups.length < 1) fetchGroups();
    }, []);

    const handleGroupClick = (group) => {
        setSelectedGroup(group);
        setIsGroupOpen(true);
    };

    if (!isGroupOpen) {
        return (
            <main className="mx-auto min-h-screen max-w-6xl space-y-4 sm:space-y-6 px-3.5 py-4 pb-28 sm:px-6 sm:py-6">
                {loading === "postGroup" && <Loader />}

                {/* Header section */}
                <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                    <div>
                        <h1 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                            <span>Group Expenses</span>
                            <span className="rounded-full border border-emerald-200 bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                                {groups.length} {groups.length === 1 ? "Group" : "Groups"}
                            </span>
                        </h1>
                        <p className="mt-0.5 text-xs sm:text-sm font-medium text-slate-500">
                            Split bills, track shared balances, and settle up with friends
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => setShowCreateModal(true)}
                        className="inline-flex w-full sm:w-auto items-center justify-center space-x-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-emerald-700 active:scale-98"
                    >
                        <Plus className="h-4 w-4" />
                        <span>Create Group</span>
                    </button>
                </header>

                {loading === "fetchGroups" && <Skeleton />}

                {loading === "" && groups.length > 0 && (
                    <section aria-label="Groups list" className="space-y-3">
                        {groups.map((group) => (
                            <GroupCard
                                key={group.id}
                                group={group}
                                onClick={(g) => handleGroupClick(g)}
                            />
                        ))}
                    </section>
                )}

                {loading === "" && groups.length === 0 && (
                    <section className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-xs">
                        <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                            <Users className="h-8 w-8" />
                        </div>
                        <h2 className="text-lg font-bold text-slate-800">No groups created yet</h2>
                        <p className="mt-1 max-w-sm text-xs text-slate-500">
                            Create your first group for roommates, trips, or events to track and split shared bills.
                        </p>
                        <button
                            type="button"
                            onClick={() => setShowCreateModal(true)}
                            className="mt-4 flex items-center space-x-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-emerald-700"
                        >
                            <Plus className="h-4 w-4" />
                            <span>Create First Group</span>
                        </button>
                    </section>
                )}

                <CreateGroupModal
                    isOpen={showCreateModal}
                    onClose={() => setShowCreateModal(false)}
                />
            </main>
        );
    } else {
        return (
            <GroupDetailPage
                currGroup={selectedGroup}
                onBack={() => {
                    setSelectedGroup(null);
                    setIsGroupOpen(false);
                }}
            />
        );
    }
}

export default Groups;