import { Users } from "lucide-react";

const GroupCardSkeleton = () => {
    return (
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm animate-pulse">
            <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-200">
                        <Users className="h-6 w-6 text-gray-400" />
                    </div>
                    <div>
                        <div className="mb-1 h-5 w-24 rounded bg-gray-200"></div>
                        <div className="h-4 w-16 rounded bg-gray-200"></div>
                    </div>
                </div>
                <div className="text-right">
                    <div className="mb-2 h-4 w-20 rounded bg-gray-200"></div>
                    <div className="h-6 w-28 rounded-full bg-gray-200"></div>
                </div>
            </div>
            <div className="h-3 w-20 rounded bg-gray-200"></div>
        </div>
    );
};

function Skeleton() {
    return (
        <div className="w-full space-y-4">
            {[1, 2, 3].map((i) => (
                <GroupCardSkeleton key={i} />
            ))}
        </div>
    );
}

export default Skeleton;