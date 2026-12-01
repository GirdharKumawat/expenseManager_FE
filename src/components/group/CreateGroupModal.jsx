import { X } from "lucide-react";
import { useState } from "react";
import useGroup from "../../features/group/useGroup";

const CreateGroupModal = ({ isOpen, onClose }) => {
    const [groupName, setGroupName] = useState("");
    const [description, setDescription] = useState("");

    const { postGroup } = useGroup();

    const handleSubmit = (e) => {
        e.preventDefault();
        if (groupName.trim() && description.trim()) {
            postGroup({
                name: groupName.trim(),
                description: description.trim()
            });
            setGroupName("");
            setDescription("");
            onClose();
        }
    };

    if (!isOpen) return null;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-group-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50"
        >
            <div className="m-4 w-full max-w-md rounded-2xl bg-white p-6">
                <div className="mb-4 flex items-center justify-between">
                    <h2 id="create-group-title" className="text-xl font-bold text-slate-800">
                        Create Group
                    </h2>
                    <button
                        type="button"
                        aria-label="Close modal"
                        onClick={onClose}
                        className="rounded-full p-2 hover:bg-gray-100"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="create-group-name" className="mb-1 block text-sm font-medium text-slate-700">
                            Group Name
                        </label>
                        <input
                            id="create-group-name"
                            type="text"
                            value={groupName}
                            onChange={(e) => setGroupName(e.target.value)}
                            className="w-full rounded-lg border border-gray-300 p-3 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500"
                            placeholder="Enter group name"
                        />
                    </div>
                    <div>
                        <label htmlFor="create-group-description" className="mb-1 block text-sm font-medium text-slate-700">
                            Group Description
                        </label>
                        <input
                            id="create-group-description"
                            type="text"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="w-full rounded-lg border border-gray-300 p-3 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500"
                            placeholder="Enter group description"
                        />
                    </div>

                    <div className="flex space-x-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 rounded-lg border border-gray-300 px-4 py-3 font-medium text-slate-700 hover:bg-gray-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={!groupName.trim() || !description.trim()}
                            className="flex-1 rounded-lg bg-emerald-600 px-4 py-3 font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Create Group
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CreateGroupModal;