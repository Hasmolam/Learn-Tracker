'use client'

import {
    addSyllabusItem,
    updateSyllabusOrder,
    toggleSyllabusItem,
    deleteSyllabusItem,
    updateSyllabusItem,
    getExerciseContent,
    deleteExercise,
    uploadExercise,
    syncExercisesFromGitHub,
    deleteCourse,
    updateCourse,
    importYoutubePlaylist
} from '@/app/actions'
import {
    ArrowLeft,
    CheckCircle2,
    Circle,
    Plus,
    FolderGit2,
    Check,
    ExternalLink,
    Trash2,
    Upload,
    Loader2,
    FileIcon,
    Pencil,
    Settings as SettingsIcon,
    X,
    Save,
    ChevronRight,
    ChevronDown,
    Folder,
    ArrowRight,
    GripVertical,
    Play,
    FileCode,
    Github,
    RefreshCw,
    Youtube,
    Link2
} from 'lucide-react'
import { Reorder } from 'framer-motion'
import Link from 'next/link'
import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import clsx from 'clsx'

export default function CourseDetailView({ course, config }: { course: any, config: any }) {
    const [isUploading, setIsUploading] = useState(false)
    const [isEditingCourse, setIsEditingCourse] = useState(false)
    const [uploadTarget, setUploadTarget] = useState<string>('')
    const [isSyncing, setIsSyncing] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null)
    const router = useRouter()

    async function handleSync() {
        setIsSyncing(true);
        try {
            await syncExercisesFromGitHub(course.id);
        } catch (error) {
            console.error(error);
        } finally {
            setIsSyncing(false);
        }
    }

    async function handleUpload(files: FileList, targetPath: string = '') {
        if (!files.length) return;

        setIsUploading(true);
        const formData = new FormData();

        Array.from(files).forEach((file) => {
            formData.append('files', file);
            // If targetPath is set, prepend it.
            // also check webkitRelativePath for folder drag-and-drop structure preservation
            const relPath = file.webkitRelativePath || file.name;
            const cleanTarget = targetPath.endsWith('/') ? targetPath.slice(0, -1) : targetPath;
            const finalPath = cleanTarget ? `${cleanTarget}/${relPath}` : relPath;
            formData.append('paths', finalPath);
        });

        try {
            await uploadExercise(course.id, formData);
            alert(`Successfully uploaded ${files.length} file(s) to GitHub!`);
        } catch (error) {
            alert('Failed to upload. Check console.');
            console.error(error);
        } finally {
            setIsUploading(false);
            setUploadTarget('');
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    }

    function handleFolderUploadClick(path: string) {
        setUploadTarget(path);
        fileInputRef.current?.click();
    }

    async function handleDeleteCourse() {
        if (!confirm('Are you sure you want to delete this ENTIRE course? This cannot be undone.')) return;
        await deleteCourse(course.id);
        router.push('/');
    }

    return (
        <div className="max-w-6xl mx-auto py-6">
            {/* Minimal Header */}
            <div className="mb-8 border-b border-zinc-900 pb-8">
                <div className="flex justify-between items-center mb-4">
                    <Link href="/" className="inline-flex items-center gap-2 text-sm text-zinc-500 hover:text-white transition-colors">
                        <ArrowLeft size={16} /> Back
                    </Link>
                    <div className="flex gap-2">
                        <button
                            onClick={() => setIsEditingCourse(!isEditingCourse)}
                            className="btn btn-secondary text-xs h-8"
                        >
                            <Pencil size={12} className="mr-2" /> Edit Course
                        </button>
                        <button
                            onClick={handleDeleteCourse}
                            className="btn btn-secondary bg-red-500/10 text-red-500 border-red-500/20 hover:bg-red-500/20 text-xs h-8"
                        >
                            <Trash2 size={12} className="mr-2" /> Delete
                        </button>
                    </div>
                </div>

                {isEditingCourse ? (
                    <form action={async (formData) => {
                        await updateCourse(course.id, formData);
                        setIsEditingCourse(false);
                    }} className="card p-6 mb-6 animate-in fade-in slide-in-from-top-2">
                        <div className="grid gap-4">
                            <div className="space-y-2">
                                <label className="text-xs font-medium text-zinc-400">Course Title</label>
                                <input name="title" defaultValue={course.title} className="input" required />
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs font-medium text-zinc-400">Course URL</label>
                                <input name="url" defaultValue={course.url || ''} className="input" />
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs font-medium text-zinc-400">README Description (Intro)</label>
                                <textarea
                                    name="description"
                                    defaultValue={course.description || ''}
                                    className="input min-h-[80px]"
                                    placeholder="Brief introduction for this course..."
                                />
                            </div>
                            <div className="flex justify-end gap-2 mt-2">
                                <button type="button" onClick={() => setIsEditingCourse(false)} className="btn btn-ghost">Cancel</button>
                                <button type="submit" className="btn btn-primary">Save Changes</button>
                            </div>
                        </div>
                    </form>
                ) : (
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h1 className="text-3xl font-bold text-white tracking-tight">{course.title}</h1>
                            {course.url && (
                                <a href={course.url} target="_blank" className="inline-flex items-center gap-1 text-sm text-blue-500 hover:text-blue-400 mt-1">
                                    Course Link <ExternalLink size={12} />
                                </a>
                            )}
                        </div>
                        <div className="flex items-center gap-4">
                            <div className="text-right">
                                <span className="text-sm text-zinc-500">Progress</span>
                                <p className="text-2xl font-bold text-white">{course.progress}%</p>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Main Content */}
            <div className="space-y-12">
                {/* Syllabus Section */}
                <div className="space-y-6">
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-white">Syllabus</h2>
                        <span className="text-xs text-zinc-500">{course.syllabus.filter((i: any) => i.isCompleted).length} / {course.syllabus.length} completed</span>
                    </div>

                    <div className="card divide-y divide-zinc-800 overflow-hidden">
                        <SyllabusTree items={course.syllabus} courseId={course.id} />
                    </div>
                </div>

                {/* Exercises List Section */}
                <div className="border-t border-zinc-900 pt-8">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                        <h2 className="text-xl font-semibold text-white flex items-center gap-2">
                            <FileIcon size={20} className="text-blue-500" />
                            Uploaded Exercises
                        </h2>

                        <div className="flex items-center gap-2">
                            {/* Sync Button */}
                            <button
                                onClick={handleSync}
                                disabled={isSyncing}
                                className={clsx(
                                    "btn btn-secondary text-xs h-9",
                                    isSyncing && "opacity-75 cursor-not-allowed"
                                )}
                                title="Sync from GitHub"
                            >
                                <RefreshCw size={14} className={clsx("mr-2", isSyncing && "animate-spin")} />
                                {isSyncing ? 'Syncing...' : 'Sync GitHub'}
                            </button>

                            {/* Upload Files Button */}
                            <button
                                onClick={() => {
                                    setUploadTarget("");
                                    fileInputRef.current?.click();
                                }}
                                className="btn btn-secondary text-xs h-9"
                            >
                                <Upload size={14} className="mr-2" /> Upload Files
                            </button>

                            {/* Upload Folder Button */}
                            <label className="btn btn-secondary text-xs h-9 cursor-pointer">
                                <Folder size={14} className="mr-2" /> Upload Folder
                                <input
                                    type="file"
                                    className="hidden"
                                    // @ts-expect-error webkitdirectory is supported
                                    webkitdirectory=""
                                    directory=""
                                    multiple
                                    onChange={(e) => e.target.files && handleUpload(e.target.files)}
                                />
                            </label>
                        </div>
                    </div>

                    {/* Hidden Standard File Input for "Upload Files" button */}
                    <input
                        type="file"
                        className="hidden"
                        ref={fileInputRef}
                        multiple
                        onChange={(e) => e.target.files && handleUpload(e.target.files, uploadTarget)}
                    />

                    {course.exercises && course.exercises.length > 0 ? (
                        <div className="card p-2 bg-zinc-900/30">
                            <FileTree
                                exercises={course.exercises}
                                config={config}
                                onUploadClick={handleFolderUploadClick}
                                onUploadDrop={handleUpload}
                            />
                        </div>
                    ) : (
                        <div
                            className="text-center py-12 bg-zinc-900/20 rounded-xl border border-dashed border-zinc-800 cursor-pointer hover:bg-zinc-900/40 transition-colors"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <div className="flex justify-center mb-3">
                                <Upload size={32} className="text-zinc-600" />
                            </div>
                            <p className="text-zinc-500">No exercises uploaded yet.</p>
                            <p className="text-xs text-zinc-600 mt-1">Click to upload or drag and drop files here.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

// --- File Tree Components ---

type TreeNode = {
    name: string;
    path: string;
    type: 'file' | 'folder';
    exercise?: any;
    children?: { [key: string]: TreeNode };
}

function buildFileTree(exercises: any[]) {
    const root: { [key: string]: TreeNode } = {};

    exercises.forEach(ex => {
        const parts = ex.path.split('/');
        let current = root;

        parts.forEach((part: string, index: number) => {
            const isFile = index === parts.length - 1;

            if (!current[part]) {
                current[part] = {
                    name: part,
                    path: parts.slice(0, index + 1).join('/'),
                    type: isFile ? 'file' : 'folder',
                    exercise: isFile ? ex : undefined,
                    children: isFile ? undefined : {}
                };
            }
            if (!isFile) {
                current = current[part].children!;
            }
        });
    });

    return root;
}

function sortNodes(nodes: TreeNode[]) {
    return nodes.sort((a, b) => {
        if (a.type === b.type) {
            return a.name.localeCompare(b.name);
        }
        return a.type === 'folder' ? -1 : 1;
    });
}

function FileTree({ exercises, config, onUploadClick, onUploadDrop }: {
    exercises: any[],
    config: any,
    onUploadClick: (path: string) => void,
    onUploadDrop: (files: FileList, target: string) => void
}) {
    const tree = buildFileTree(exercises);
    return (
        <div className="flex flex-col gap-1">
            {sortNodes(Object.values(tree)).map((node) => (
                <FileTreeNode
                    key={node.path}
                    node={node}
                    config={config}
                    level={0}
                    onUploadClick={onUploadClick}
                    onUploadDrop={onUploadDrop}
                />
            ))}
        </div>
    )
}

function FileTreeNode({ node, config, level, onUploadClick, onUploadDrop }: {
    node: TreeNode,
    config: any,
    level: number,
    onUploadClick: (path: string) => void,
    onUploadDrop: (files: FileList, target: string) => void
}) {
    const [isOpen, setIsOpen] = useState(false);
    const [isDragOver, setIsDragOver] = useState(false);

    function handleDrop(e: React.DragEvent) {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(false);
        if (node.type === 'folder' && e.dataTransfer.files) {
            onUploadDrop(e.dataTransfer.files, node.path);
        }
    }

    // File view logic
    const [isDeleting, setIsDeleting] = useState(false);
    const [isViewing, setIsViewing] = useState(false);
    const [content, setContent] = useState<string>('');
    const [isLoading, setIsLoading] = useState(false);

    async function handleDelete(e: React.MouseEvent) {
        e.stopPropagation();
        if (!confirm(`Delete ${node.type} "${node.name}"?`)) return;
        setIsDeleting(true);
        if (node.exercise) {
            await deleteExercise(node.exercise.id);
        }
    }

    async function handleView(e: React.MouseEvent) {
        if (node.type === 'folder') {
            setIsOpen(!isOpen);
            return;
        }

        e.preventDefault();
        setIsLoading(true);
        try {
            const data = await getExerciseContent(node.exercise.id);
            setContent(data);
            setIsViewing(true);
        } catch (error) {
            alert('Failed to load content. Ensure GitHub token is valid.');
        } finally {
            setIsLoading(false);
        }
    }

    if (isDeleting) return null;

    return (
        <>
            <div
                className={clsx(
                    "flex items-center justify-between p-2 rounded transition-colors cursor-pointer group select-none pr-3",
                    level > 0 && "ml-4", // Indentation
                    isDragOver ? "bg-blue-500/20 border border-blue-500/50" : "hover:bg-zinc-800/50"
                )}
                onClick={handleView}
                onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (node.type === 'folder') setIsDragOver(true);
                }}
                onDragLeave={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDragOver(false);
                }}
                onDrop={handleDrop}
            >
                <div className="flex items-center gap-2 overflow-hidden">
                    {node.type === 'folder' ? (
                        <>
                            {isOpen ? <ChevronDown size={16} className="text-zinc-500" /> : <ChevronRight size={16} className="text-zinc-500" />}
                            <Folder size={16} className="text-blue-400 fill-blue-400/20" />
                        </>
                    ) : (
                        <div className="ml-6 relative">
                            {isLoading ? <Loader2 size={16} className="animate-spin text-blue-500" /> : <FileIcon size={16} className="text-zinc-500" />}
                        </div>
                    )}
                    <span className={clsx("text-sm truncate", node.type === 'folder' ? "font-semibold text-zinc-200" : "text-zinc-300")}>
                        {node.name}
                    </span>
                </div>

                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    {node.type === 'folder' && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                onUploadClick(node.path);
                            }}
                            className="p-1.5 text-zinc-500 hover:text-white hover:bg-zinc-700/50 rounded"
                            title="Upload to this folder"
                        >
                            <Upload size={14} />
                        </button>
                    )}

                    {node.type === 'file' && (
                        <button
                            onClick={handleDelete}
                            className="p-1.5 text-zinc-600 hover:text-red-500 hover:bg-red-500/10 rounded transition-all"
                            title="Delete"
                        >
                            <Trash2 size={14} />
                        </button>
                    )}
                </div>
            </div>

            {node.type === 'folder' && isOpen && node.children && (
                <div className="border-l border-zinc-800 ml-4 pl-1">
                    {sortNodes(Object.values(node.children)).map((child) => (
                        <FileTreeNode
                            key={child.path}
                            node={child}
                            config={config}
                            level={level + 1}
                            onUploadClick={onUploadClick}
                            onUploadDrop={onUploadDrop}
                        />
                    ))}
                </div>
            )}

            {/* Viewer Modal (Same as before) -- Only for files */}
            {isViewing && node.type === 'file' && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={(e) => { e.stopPropagation(); setIsViewing(false); }}>
                    <div className="bg-zinc-900 border border-zinc-800 rounded-xl w-full max-w-4xl h-[80vh] flex flex-col shadow-2xl animate-in fade-in zoom-in-95" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-between p-4 border-b border-zinc-800">
                            <h3 className="font-semibold text-white flex items-center gap-2">
                                <FileIcon size={16} className="text-blue-500" />
                                {node.name}
                            </h3>
                            <button onClick={() => setIsViewing(false)} className="p-2 hover:bg-zinc-800 rounded-lg transition-colors">
                                <X size={20} className="text-zinc-500 hover:text-white" />
                            </button>
                        </div>
                        <div className="flex-1 overflow-auto p-4 bg-zinc-950 font-mono text-sm text-zinc-300">
                            <pre>{content}</pre>
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}



function SyllabusTree({ items, courseId }: { items: any[], courseId: string }) {
    // Group parents
    const [sections, setSections] = useState<any[]>(items.filter(i => !i.parentId).sort((a, b) => a.order - b.order));
    const hasInit = useRef(false);

    // Sync sections if props change
    if (!hasInit.current && items.length > 0) {
        setSections(items.filter(i => !i.parentId).sort((a, b) => a.order - b.order));
        hasInit.current = true;
    }

    async function handleReorder(newOrder: any[]) {
        setSections(newOrder);
        const updates = newOrder.map((item, index) => ({ id: item.id, order: index }));
        await updateSyllabusOrder(updates, courseId);
    }

    const getChildren = (parentId: string) => items.filter(i => i.parentId === parentId).sort((a, b) => a.order - b.order);

    return (
        <div className="divide-y divide-zinc-800/50">
            <Reorder.Group axis="y" values={sections} onReorder={handleReorder} className="divide-y divide-zinc-800/50">
                {sections.map(section => (
                    <SyllabusSection
                        key={section.id}
                        section={section}
                        childrenItems={getChildren(section.id)}
                    />
                ))}
            </Reorder.Group>

            {/* Add New Section Form */}
            <div className="p-4 bg-zinc-900/30">
                <div className="flex flex-col gap-4">
                    {/* Add Main Topic */}
                    <form
                        action={async (formData) => {
                            await addSyllabusItem(courseId, formData.get('title') as string);
                            (document.getElementById('add-section-form') as HTMLFormElement)?.reset();
                        }}
                        id="add-section-form"
                        className="flex gap-3"
                    >
                        <input
                            name="title"
                            placeholder="Add Main Topic (e.g. Fundamentals)..."
                            className="input bg-zinc-950"
                            required
                        />
                        <button type="submit" className="btn btn-secondary whitespace-nowrap">
                            <Plus size={16} /> Add Section
                        </button>
                    </form>

                    {/* Import YouTube Playlist */}
                    <form
                        action={async (formData) => {
                            const url = formData.get('url') as string;
                            if (!url) return;
                            try {
                                await importYoutubePlaylist(courseId, url);
                                (document.getElementById('import-youtube-form') as HTMLFormElement)?.reset();
                                alert('Playlist imported successfully!');
                            } catch (e) {
                                alert('Failed to import playlist. Check the URL and API Key.');
                                console.error(e);
                            }
                        }}
                        id="import-youtube-form"
                        className="flex gap-3 pt-4 border-t border-zinc-900/50"
                    >
                        <div className="relative flex-1">
                            <Youtube size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-red-500" />
                            <input
                                name="url"
                                placeholder="Paste YouTube Playlist URL to auto-import topics..."
                                className="input bg-zinc-950 pl-10 text-xs"
                                required
                            />
                        </div>
                        <button type="submit" className="btn btn-secondary whitespace-nowrap text-xs">
                            Import Playlist
                        </button>
                    </form>
                </div>
            </div>

            {items.length === 0 && (
                <div className="p-8 text-center text-zinc-500 text-sm">
                    Start by adding topics to your learning path.
                </div>
            )}
        </div>
    )
}

function SyllabusSection({ section, childrenItems }: { section: any, childrenItems: any[] }) {
    const [isExpanded, setIsExpanded] = useState(true);
    const [isAdding, setIsAdding] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [title, setTitle] = useState(section.title);
    const [items, setItems] = useState(childrenItems);
    const hasInit = useRef(false);

    // Sync items if props change
    if (!hasInit.current && childrenItems.length > 0) {
        setItems(childrenItems);
        hasInit.current = true;
    }

    // Update local state when incoming props change length (new item added)
    if (childrenItems.length !== items.length) {
        setItems(childrenItems);
    }

    async function handleReorderItems(newOrder: any[]) {
        setItems(newOrder);
        const updates = newOrder.map((item, index) => ({ id: item.id, order: index }));
        await updateSyllabusOrder(updates, section.courseId);
    }

    async function handleRename(e: React.FormEvent) {
        e.preventDefault();
        setIsEditing(false);
        if (title.trim() !== section.title) {
            await updateSyllabusItem(section.id, title);
        }
    }

    return (
        <Reorder.Item value={section} id={section.id} className="bg-zinc-900/10">
            {/* Section Header */}
            <div className="flex items-center justify-between p-3 bg-zinc-900/50 hover:bg-zinc-800/50 transition-colors group">
                <div className="flex items-center gap-3 flex-1">
                    <div className="cursor-grab active:cursor-grabbing text-zinc-600 hover:text-zinc-400 p-1 rounded hover:bg-zinc-800" onClick={(e) => e.stopPropagation()}>
                        <GripVertical size={14} />
                    </div>

                    {isEditing ? (
                        <form onSubmit={handleRename} className="flex-1">
                            <input
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                className="bg-zinc-950 text-zinc-200 text-sm px-2 py-1 rounded w-full border border-blue-500/50 focus:outline-none"
                                autoFocus
                                onBlur={handleRename}
                                onClick={(e) => e.stopPropagation()}
                            />
                        </form>
                    ) : (
                        <div className="flex items-center gap-2 flex-1 cursor-pointer" onClick={() => setIsExpanded(!isExpanded)}>
                            {isExpanded ? <ChevronDown size={14} className="text-zinc-500" /> : <ChevronRight size={14} className="text-zinc-500" />}
                            <h4 className={clsx("font-medium text-zinc-200 text-sm", section.isCompleted && "line-through text-zinc-500")}>
                                {section.title}
                            </h4>
                            <div className="text-xs text-zinc-600 font-mono bg-zinc-900 px-1.5 py-0.5 rounded">
                                {childrenItems.filter(c => c.isCompleted).length}/{childrenItems.length}
                            </div>
                        </div>
                    )}
                </div>

                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    {!isEditing && (
                        <button
                            onClick={() => setIsEditing(true)}
                            className="text-zinc-500 hover:text-blue-400 p-1 rounded hover:bg-zinc-800"
                            title="Rename"
                        >
                            <Pencil size={12} />
                        </button>
                    )}
                    <button
                        onClick={() => setIsAdding(!isAdding)}
                        className="text-xs flex items-center gap-1 text-blue-400 hover:text-blue-300 px-2 py-1 rounded hover:bg-blue-500/10"
                    >
                        <Plus size={12} /> Add Topic
                    </button>
                    <SyllabusItemActions item={section} />
                </div>
            </div>

            {/* Items List */}
            {isExpanded && (
                <div className="border-l-2 border-zinc-800 ml-4 pl-0">
                    <Reorder.Group axis="y" values={items} onReorder={handleReorderItems}>
                        {items.map(item => (
                            <SyllabusItem key={item.id} item={item} />
                        ))}
                    </Reorder.Group>

                    {/* Add Sub-topic Form */}
                    {isAdding && (
                        <div className="p-3 pl-4 animate-in fade-in slide-in-from-top-2">
                            <form
                                action={async (formData) => {
                                    await addSyllabusItem(section.courseId, formData.get('title') as string, section.id);
                                    setIsAdding(false);
                                }}
                                className="flex gap-2"
                            >
                                <input
                                    name="title"
                                    placeholder={`Topic under ${section.title}...`}
                                    className="input h-8 text-sm"
                                    autoFocus
                                    required
                                />
                                <button type="submit" className="p-2 bg-blue-600 text-white rounded hover:bg-blue-500">
                                    <ArrowRight size={14} />
                                </button>
                            </form>
                        </div>
                    )}
                </div>
            )}
        </Reorder.Item>
    )
}

function SyllabusItem({ item }: { item: any }) {
    const [completed, setCompleted] = useState(item.isCompleted)
    const [isEditing, setIsEditing] = useState(false);
    const [title, setTitle] = useState(item.title);

    async function handleToggle() {
        if (isEditing) return; // Disable toggle while editing
        const newState = !completed
        setCompleted(newState)
        try {
            await toggleSyllabusItem(item.id, newState)
        } catch {
            setCompleted(!newState) // Revert on error
        }
    }

    async function handleRename(e: React.FormEvent) {
        e.preventDefault();
        setIsEditing(false);
        if (title.trim() !== item.title) {
            await updateSyllabusItem(item.id, title);
        }
    }

    return (
        <Reorder.Item value={item} id={item.id}
            onClick={handleToggle}
            className={clsx(
                "group flex items-center justify-between p-3 pl-4 transition-colors cursor-pointer hover:bg-zinc-900/50 border-b border-zinc-800/50 last:border-0",
                completed && "bg-zinc-900/20"
            )}
        >
            <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="cursor-grab active:cursor-grabbing text-zinc-600 hover:text-zinc-400 p-1 -ml-2 rounded hover:bg-zinc-800 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
                    <GripVertical size={12} />
                </div>
                <div className={clsx(
                    "w-4 h-4 rounded-full border flex items-center justify-center transition-colors shrink-0",
                    completed ? "bg-green-600 border-green-600 text-white" : "border-zinc-700 text-transparent hover:border-zinc-500"
                )}>
                    <Check size={10} strokeWidth={3} />
                </div>

                {isEditing ? (
                    <form onSubmit={handleRename} className="flex-1" onClick={(e) => e.stopPropagation()}>
                        <input
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className={clsx(
                                "bg-zinc-950 text-sm px-2 py-1 rounded w-full border border-blue-500/50 focus:outline-none",
                                completed ? "text-zinc-600 line-through" : "text-zinc-300"
                            )}
                            autoFocus
                            onBlur={handleRename}
                        />
                    </form>
                ) : (
                    <span className={clsx(
                        "text-sm transition-colors select-none truncate pr-4",
                        completed ? "text-zinc-600 line-through" : "text-zinc-400 group-hover:text-zinc-300"
                    )}>
                        {item.title}
                    </span>
                )}
            </div>

            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
                {!isEditing && (
                    <button
                        onClick={(e) => { e.stopPropagation(); setIsEditing(true); }}
                        className="text-zinc-600 hover:text-blue-400 p-1 rounded hover:bg-zinc-800"
                    >
                        <Pencil size={12} />
                    </button>
                )}
                <SyllabusItemActions item={item} />
            </div>
        </Reorder.Item>
    )
}

function SyllabusItemActions({ item }: { item: any }) {
    const [isDeleting, setIsDeleting] = useState(false);

    async function handleDelete(e: React.MouseEvent) {
        e.stopPropagation();
        if (!confirm('Start deletion?')) return;

        setIsDeleting(true);
        await deleteSyllabusItem(item.id);
    }

    if (isDeleting) return <Loader2 size={14} className="animate-spin text-zinc-500" />

    return (
        <button
            onClick={handleDelete}
            className="p-1.5 text-zinc-600 hover:text-red-500 hover:bg-red-500/10 rounded transition-all"
        >
            <Trash2 size={12} />
        </button>
    )
}
