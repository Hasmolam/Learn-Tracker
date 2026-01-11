'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutGrid, Book, Settings, Github } from 'lucide-react'
import clsx from 'clsx'

const navItems = [
    { name: 'Dashboard', href: '/', icon: LayoutGrid },
    { name: 'Settings', href: '/settings', icon: Settings },
]

interface SidebarProps {
    config?: {
        username: string | null;
        repoName: string | null;
    } | null;
}

export default function Sidebar({ config }: SidebarProps) {
    const pathname = usePathname()

    return (
        <aside className="fixed left-0 top-0 h-screen w-64 bg-zinc-950 border-r border-zinc-900 z-50 flex flex-col">
            <div className="h-16 flex items-center px-6 border-b border-zinc-900">
                <div className="w-6 h-6 bg-white rounded-md flex items-center justify-center mr-3">
                    <span className="text-zinc-950 font-bold text-xs">L</span>
                </div>
                <span className="font-semibold text-sm tracking-tight">LearnTracker</span>
            </div>

            <nav className="flex-1 p-4 space-y-1">
                <div className="px-2 mb-2">
                    <p className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider">Menu</p>
                </div>
                {navItems.map((item) => {
                    const isActive = pathname === item.href
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={clsx(
                                "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                                isActive
                                    ? "bg-zinc-900 text-zinc-100"
                                    : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900/50"
                            )}>
                            <item.icon size={16} />
                            <span>{item.name}</span>
                        </Link>
                    )
                })}
            </nav>

            <div className="p-4 border-t border-zinc-900">
                <a
                    href={config?.username && config?.repoName ? `https://github.com/${config.username}/${config.repoName}` : 'https://github.com'}
                    target="_blank"
                    className="flex items-center gap-3 px-3 py-2 text-zinc-500 hover:text-zinc-300 transition-colors text-sm font-medium"
                >
                    <Github size={16} />
                    <span>GitHub Repo</span>
                </a>
            </div>
        </aside>
    )
}
