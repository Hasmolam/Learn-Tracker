import { prisma } from '@/lib/prisma'
import { saveSettings } from '@/app/actions'
import { ArrowLeft, Save } from 'lucide-react'
import Link from 'next/link'

export default async function SettingsPage() {
    const config = await prisma.userConfig.findUnique({ where: { id: 'config' } })

    return (
        <div className="max-w-3xl mx-auto py-8">
            <header className="mb-8 pb-8 border-b border-zinc-900">
                <h1 className="text-2xl font-bold text-white mb-2">Settings</h1>
                <p className="text-zinc-400">Manage your GitHub connection and profile settings.</p>
            </header>

            <form action={async (formData) => {
                'use server'
                await saveSettings(formData)
            }} className="space-y-8">

                <section className="space-y-4">
                    <h2 className="text-lg font-medium text-white">GitHub Integration</h2>
                    <div className="card p-6 space-y-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-zinc-300">Personal Access Token</label>
                            <input
                                name="githubToken"
                                type="password"
                                defaultValue={config?.githubToken || ''}
                                placeholder="ghp_..."
                                className="input"
                            />
                            <p className="text-xs text-zinc-500">Token must have <code>repo</code> scope permission.</p>
                        </div>
                    </div>
                </section>

                <section className="space-y-4">
                    <h2 className="text-lg font-medium text-white">Repository Details</h2>
                    <div className="card p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-zinc-300">GitHub Username</label>
                            <input
                                name="username"
                                defaultValue={config?.username || ''}
                                placeholder="yourusername"
                                className="input"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-zinc-300">Repository Name</label>
                            <input
                                name="repoName"
                                defaultValue={config?.repoName || ''}
                                placeholder="learntracker"
                                className="input"
                            />
                        </div>
                    </div>
                </section>

                <section className="space-y-4">
                    <h2 className="text-lg font-medium text-white">README.md Configuration</h2>
                    <div className="card p-6 space-y-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-zinc-300">Profile / Main Title</label>
                            <input
                                name="profileTitle"
                                defaultValue={config?.profileTitle || '🚀 Learn Tracker Portfolio'}
                                placeholder="e.g. My Learning Portfolio"
                                className="input"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-zinc-300">Profile Description</label>
                            <textarea
                                name="profileDescription"
                                defaultValue={config?.profileDescription || ''}
                                placeholder="Automated learning portfolio tracked via Learn Tracker."
                                className="input min-h-[80px]"
                            />
                        </div>
                    </div>
                </section>

                <div className="flex justify-end gap-4">
                    <button
                        formAction={async () => {
                            "use server"
                            const { syncAllCourses } = await import('@/app/actions')
                            await syncAllCourses()
                        }}
                        className="btn btn-secondary"
                    >
                        Import / Sync All from GitHub
                    </button>
                    <button type="submit" className="btn btn-primary">
                        <Save size={16} className="mr-2" /> Save Changes
                    </button>
                </div>
            </form>
        </div>
    )
}
