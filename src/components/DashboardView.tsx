'use client'

import Link from 'next/link'
import { createCourse } from '@/app/actions'
import { Plus, BookOpen, Clock, Activity, ArrowRight } from 'lucide-react'
import { useState } from 'react'

export default function DashboardView({ courses }: { courses: any[] }) {
    const [isCreating, setIsCreating] = useState(false)

    return (
        <div className="max-w-5xl mx-auto py-8">
            {/* Header with Action */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-white">Dashboard</h1>
                    <p className="text-zinc-400 text-sm mt-1">Track your learning progress and sync with GitHub.</p>
                </div>
                <button
                    onClick={() => setIsCreating(!isCreating)}
                    className="btn btn-primary"
                >
                    <Plus size={16} className="mr-2" /> New Course
                </button>
            </div>

            {/* Creation Form (Expandable) */}
            {isCreating && (
                <div className="card p-6 mb-8 animate-in fade-in slide-in-from-top-2 duration-300">
                    <h3 className="text-sm font-medium text-white mb-4">Create New Course</h3>
                    <form action={async (formData) => {
                        await createCourse(formData);
                        setIsCreating(false);
                    }} className="flex flex-col md:flex-row gap-4">
                        <div className="flex-1 space-y-2">
                            <input
                                name="title"
                                placeholder="Course Title (e.g. Next.js Mastery)"
                                className="input"
                                required
                            />
                        </div>
                        <div className="flex-1 space-y-2">
                            <input
                                name="url"
                                placeholder="Course URL (Optional)"
                                className="input"
                            />
                        </div>
                        <input type="hidden" name="tags" value="Learning" />
                        <div className="flex items-center gap-2">
                            <button type="button" onClick={() => setIsCreating(false)} className="btn btn-ghost">Cancel</button>
                            <button type="submit" className="btn btn-secondary">Create Course</button>
                        </div>
                    </form>
                </div>
            )}

            {/* Content Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {courses.map((course) => (
                    <Link href={`/courses/${course.id}`} key={course.id} className="group">
                        <div className="card h-full p-5 hover:bg-zinc-900 transition-colors">
                            <div className="flex justify-between items-start mb-4">
                                <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400 group-hover:text-white transition-colors">
                                    <BookOpen size={18} />
                                </div>
                                {course.progress === 100 && (
                                    <span className="inline-flex items-center rounded-full bg-green-500/10 px-2 py-1 text-xs font-medium text-green-500 ring-1 ring-inset ring-green-500/20">
                                        Done
                                    </span>
                                )}
                            </div>

                            <h3 className="text-base font-semibold text-zinc-100 mb-1 group-hover:text-blue-400 transition-colors">
                                {course.title}
                            </h3>
                            <div className="flex items-center gap-2 text-xs text-zinc-500 mb-4">
                                <span>{course.syllabus.length} topics</span>
                                <span>•</span>
                                <span>Updated just now</span>
                            </div>

                            <div className="space-y-2">
                                <div className="flex justify-between text-xs font-medium">
                                    <span className="text-zinc-400">Progress</span>
                                    <span className="text-zinc-200">{course.progress}%</span>
                                </div>
                                <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-blue-600 rounded-full transition-all duration-500"
                                        style={{ width: `${course.progress}%` }}
                                    />
                                </div>
                            </div>
                        </div>
                    </Link>
                ))}

                {courses.length === 0 && !isCreating && (
                    <div className="col-span-full py-16 text-center border border-dashed border-zinc-800 rounded-xl bg-zinc-900/20">
                        <BookOpen size={32} className="mx-auto text-zinc-600 mb-4" />
                        <h3 className="text-sm font-medium text-zinc-300">No courses yet</h3>
                        <p className="text-zinc-500 text-sm mt-1 mb-4">Get started by creating your first learning path.</p>
                        <button onClick={() => setIsCreating(true)} className="btn btn-secondary">
                            Create First Course
                        </button>
                    </div>
                )}
            </div>
        </div>
    )
}
