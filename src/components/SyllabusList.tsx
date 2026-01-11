'use client'

import { useState } from 'react'
import { toggleSyllabusItem, addSyllabusItem } from '@/app/actions'
import { CheckCircle, Circle, Plus, Loader2 } from 'lucide-react'

export default function SyllabusList({ courseId, items }: { courseId: string, items: any[] }) {
    const [isAdding, setIsAdding] = useState(false)

    return (
        <div className="space-y-4">
            <h2 className="text-xl font-bold bg-gradient-to-r from-sky-400 to-purple-400 bg-clip-text text-transparent mb-6">
                Syllabus
            </h2>

            <div className="space-y-2">
                {items.map((item) => (
                    <SyllabusItem key={item.id} item={item} />
                ))}
            </div>

            {items.length === 0 && <p className="text-slate-500 text-sm">No items yet.</p>}

            <form
                action={async (formData) => {
                    setIsAdding(true);
                    await addSyllabusItem(courseId, formData.get('title') as string);
                    setIsAdding(false);
                    // Reset form
                    const form = document.getElementById('add-syllabus-form') as HTMLFormElement;
                    form?.reset();
                }}
                id="add-syllabus-form"
                className="mt-6 flex gap-2"
            >
                <input
                    name="title"
                    placeholder="Add topic..."
                    className="bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-2 w-full text-sm focus:outline-none focus:border-sky-500 transition-colors"
                />
                <button disabled={isAdding} className="bg-sky-500/10 text-sky-400 hover:bg-sky-500/20 p-2 rounded-lg transition-colors">
                    {isAdding ? <Loader2 className="animate-spin" size={20} /> : <Plus size={20} />}
                </button>
            </form>
        </div>
    )
}

function SyllabusItem({ item }: { item: any }) {
    const [completed, setCompleted] = useState(item.isCompleted)
    const [loading, setLoading] = useState(false)

    async function handleToggle() {
        setLoading(true)
        // Optimistic update
        const newState = !completed
        setCompleted(newState)

        try {
            await toggleSyllabusItem(item.id, newState)
        } catch (e) {
            setCompleted(!newState) // Revert on error
            console.error(e)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div
            onClick={handleToggle}
            className={`
                group flex items-center gap-3 p-3 rounded-lg border transition-all cursor-pointer
                ${completed
                    ? 'bg-sky-500/5 border-sky-500/20'
                    : 'bg-slate-800/20 border-slate-800 hover:border-slate-700 hover:bg-slate-800/40'}
            `}
        >
            <div className={`transition-colors ${completed ? 'text-sky-400' : 'text-slate-600 group-hover:text-slate-500'}`}>
                {loading ? <Loader2 className="animate-spin" size={20} /> : (completed ? <CheckCircle size={20} /> : <Circle size={20} />)}
            </div>
            <span className={`text-sm ${completed ? 'text-slate-400 line-through' : 'text-slate-200'}`}>
                {item.title}
            </span>
        </div>
    )
}
