'use server'

import { prisma } from '@/lib/prisma'
import { GitHubService } from '@/lib/github'
import { revalidatePath } from 'next/cache'

// Helper to get GitHub Service based on DB config
async function getGitHubService() {
    const config = await prisma.userConfig.findUnique({ where: { id: 'config' } })
    if (!config || !config.githubToken || !config.repoName || !config.username) {
        // Fallback to env if not in DB, for MVP
        if (process.env.GITHUB_TOKEN && process.env.GITHUB_REPO_OWNER && process.env.GITHUB_REPO_NAME) {
            return new GitHubService(process.env.GITHUB_TOKEN, process.env.GITHUB_REPO_OWNER, process.env.GITHUB_REPO_NAME);
        }
        return null;
    }
    return new GitHubService(config.githubToken, config.username, config.repoName)
}



// --- Course Actions ---
export async function deleteCourse(courseId: string) {
    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!course) return;

    try {
        const gh = await getGitHubService();
        if (gh) {
            // Delete folder from GitHub
            // Note: Title might have spaces, we need to handle that if encoded? 
            // In creation we used `Courses/${title}/README.md`. 
            // `createOrUpdateFile` handles path. GitHub usually handles spaces in path calls okay or encoded.
            // Let's rely on standard string, maybe just ensure spaces match how we created.
            // In syncCourse: `Courses/${course.title.replace(/ /g, ' ')}` aka just title.
            await gh.deleteFolder(`Courses/${course.title}`, `Delete Course: ${course.title}`);

            const allCourses = await prisma.course.findMany({
                where: { id: { not: courseId } } // Exclude the one we are deleting
            });
            await gh.updateMainReadme(allCourses);
        }
    } catch (e) {
        console.error("Failed to sync delete to GitHub:", e);
    }

    await prisma.course.delete({ where: { id: courseId } });

    revalidatePath('/');
    return course;
}

export async function updateCourse(courseId: string, data: FormData) {
    const title = data.get('title') as string;
    const url = data.get('url') as string;

    const course = await prisma.course.update({
        where: { id: courseId },
        data: { title, url }
    });

    try {
        await syncCourse(courseId);
    } catch (e) { console.error(e) }

    revalidatePath(`/courses/${courseId}`);
    revalidatePath('/');
    return course;
}


export async function createCourse(data: FormData) {
    const title = data.get('title') as string
    const url = data.get('url') as string
    const tagsStr = data.get('tags') as string
    const tags = tagsStr.split(',').map(t => t.trim()).filter(Boolean)

    const course = await prisma.course.create({
        data: {
            title,
            url,
            tags,
        }
    })

    // Sync with GitHub
    // Sync with GitHub
    try {
        const gh = await getGitHubService()
        if (gh) {
            await gh.updateCourseReadme(course, [])
            // Also update main readme
            const allCourses = await prisma.course.findMany();
            await gh.updateMainReadme(allCourses);
        }
    } catch (error) {
        console.error("GitHub Sync Error (Create Course):", error);
        // Continue without failing the request
    }

    revalidatePath('/')
    return course
}

export async function addSyllabusItem(courseId: string, title: string, parentId?: string) {
    // Determine new order: Max order of siblings + 1
    const lastItem = await prisma.syllabusItem.findFirst({
        where: {
            courseId,
            parentId: parentId || null
        },
        orderBy: { order: 'desc' },
        select: { order: true }
    });

    const newOrder = (lastItem?.order ?? -1) + 1;

    const item = await prisma.syllabusItem.create({
        data: {
            title,
            courseId,
            parentId,
            order: newOrder
        }
    })

    // Sync
    await syncCourse(courseId);
    revalidatePath(`/courses/${courseId}`)
    return item;
}

export async function updateSyllabusOrder(items: { id: string, order: number }[], courseId: string) {
    const updates = items.map(item =>
        prisma.syllabusItem.update({
            where: { id: item.id },
            data: { order: item.order }
        })
    );

    await Promise.all(updates);
    revalidatePath(`/courses/${courseId}`);
}

export async function toggleSyllabusItem(itemId: string, completed: boolean) {
    const item = await prisma.syllabusItem.update({
        where: { id: itemId },
        data: { isCompleted: completed },
        include: { parent: { include: { children: true } } }
    });

    // Cascade logic: If item is child, check siblings
    if (item.parentId && item.parent) {
        if (completed) {
            // Check if all siblings are now completed
            const allSiblingsCompleted = item.parent.children.every(child => child.isCompleted);
            if (allSiblingsCompleted && !item.parent.isCompleted) {
                await toggleSyllabusItem(item.parentId, true);
            }
        } else {
            // If child unchecked, uncheck parent if it was checked
            if (item.parent.isCompleted) {
                await toggleSyllabusItem(item.parentId, false);
            }
        }
    }

    // Update Course Progress
    await calculateAndSaveProgress(item.courseId);

    // Sync
    await syncCourse(item.courseId);

    revalidatePath(`/courses/${item.courseId}`)
    return item;
}

export async function deleteSyllabusItem(itemId: string) {
    const item = await prisma.syllabusItem.delete({
        where: { id: itemId }
    })

    // Update Course Progress
    await calculateAndSaveProgress(item.courseId);

    // Sync
    await syncCourse(item.courseId);

    revalidatePath(`/courses/${item.courseId}`)
    return item;
}

export async function updateSyllabusItem(itemId: string, title: string) {
    const item = await prisma.syllabusItem.update({
        where: { id: itemId },
        data: { title }
    });

    await syncCourse(item.courseId);
    revalidatePath(`/courses/${item.courseId}`);
    return item;
}

export async function uploadExercise(courseId: string, formData: FormData) {
    const files = formData.getAll('files') as File[];
    const paths = formData.getAll('paths') as string[];

    if (!files || files.length === 0) return;

    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!course) return;

    try {
        const gh = await getGitHubService();
        if (gh) {
            // Upload sequentially or parallel? Parallel might hit rate limits, but let's do Promise.all with concurrency limit or just simple map for now.
            // For robustness, let's do sequential or batched.
            for (let i = 0; i < files.length; i++) {
                const file = files[i];
                // Use provided path if available (folder upload), else filename
                const filePath = paths[i] || file.name;

                const buffer = Buffer.from(await file.arrayBuffer());
                await gh.uploadExerciseFile(course.title, filePath, buffer);

                // Save to DB
                await prisma.exercise.create({
                    data: {
                        name: file.name,
                        path: filePath,
                        courseId: course.id
                    }
                });
            }
        }
    } catch (error) {
        console.error("GitHub Sync Error (Upload):", error);
        throw error;
    }

    revalidatePath(`/courses/${courseId}`);
}

export async function deleteExercise(exerciseId: string) {
    const exercise = await prisma.exercise.findUnique({
        where: { id: exerciseId },
        include: { course: true } // Include course to get title
    });
    if (!exercise) return; // Already deleted or not found

    try {
        const gh = await getGitHubService();
        if (gh) {
            // Construct full path matching how it was uploaded
            const fullPath = `Courses/${exercise.course.title}/exercises/${exercise.path}`;
            await gh.deleteFile(fullPath, `Delete exercise: ${exercise.name}`);
        }
    } catch (e) {
        console.error("Failed to delete from GitHub, but proceeding with DB deletion:", e);
    }

    await prisma.exercise.delete({
        where: { id: exerciseId }
    });

    revalidatePath(`/courses/${exercise.courseId}`);
}

export async function syncExercisesFromGitHub(courseId: string) {
    const course = await prisma.course.findUnique({
        where: { id: courseId }
    });
    if (!course) return;

    const gh = await getGitHubService();
    if (!gh) return;

    try {
        const exercisePath = `Courses/${course.title}/exercises`;
        // List all files in the exercises folder
        const allFiles = await gh.listFilesRecursive(exercisePath);

        // Normalize paths to be relative to the exercises folder for comparison
        // GitHub returns "Courses/Title/exercises/sub/file.ext"
        // We want "sub/file.ext" or just "file.ext"
        const ghFiles = allFiles.map(f => {
            // Remove the prefix "Courses/Title/exercises/"
            // Safe removal: split by exercisePath + '/'
            return f.startsWith(exercisePath + '/') ? f.substring(exercisePath.length + 1) : f;
        });

        // Get existing DB exercises
        const dbExercises = await prisma.exercise.findMany({
            where: { courseId }
        });

        // Determine added and removed
        const dbPaths = new Set(dbExercises.map(e => e.path));
        const ghPaths = new Set(ghFiles);

        const toAdd = ghFiles.filter(p => !dbPaths.has(p));
        const toDelete = dbExercises.filter(e => !ghPaths.has(e.path));

        console.log(`Syncing Course ${course.title}: Adding ${toAdd.length}, Deleting ${toDelete.length}`);

        // Execute DB updates
        // Additions
        for (const path of toAdd) {
            // Name is just the filename part
            const name = path.split('/').pop() || path;
            await prisma.exercise.create({
                data: {
                    name,
                    path,
                    courseId
                }
            });
        }

        // Deletions
        for (const exercise of toDelete) {
            await prisma.exercise.delete({
                where: { id: exercise.id }
            });
        }

        revalidatePath(`/courses/${courseId}`);

    } catch (error) {
        console.error("Sync Exercises Error:", error);
        // Don't throw to UI, just log
    }
}

export async function getExerciseContent(exerciseId: string) {
    const exercise = await prisma.exercise.findUnique({
        where: { id: exerciseId },
        include: { course: true }
    });
    if (!exercise) throw new Error('Exercise not found');

    const gh = await getGitHubService();
    if (!gh) throw new Error('GitHub service not configured');

    const fullPath = `Courses/${exercise.course.title}/exercises/${exercise.path}`;
    return await gh.getFileContent(fullPath);
}

// --- Helpers ---

async function calculateAndSaveProgress(courseId: string) {
    const items = await prisma.syllabusItem.findMany({ where: { courseId } });
    if (items.length === 0) return;

    const completedCount = items.filter(i => i.isCompleted).length;
    const progress = Math.round((completedCount / items.length) * 100);

    await prisma.course.update({
        where: { id: courseId },
        data: { progress }
    })
}

async function syncCourse(courseId: string) {
    const gh = await getGitHubService();
    if (!gh) return;

    const course = await prisma.course.findUnique({
        where: { id: courseId },
        include: { syllabus: true }
    });

    if (course) {
        try {
            await gh.updateCourseReadme(course, course.syllabus);
            // Optimize: Maybe only update Main Readme sometimes? For now doing it always for consistency
            const allCourses = await prisma.course.findMany();
            await gh.updateMainReadme(allCourses);
        } catch (error) {
            console.error("GitHub Sync Error (Sync Course):", error);
        }
    }
}


export async function syncAllCourses() {
    const gh = await getGitHubService();
    if (!gh) return;

    try {
        const folders = await gh.listFolders('Courses');
        console.log("Found courses on GitHub:", folders);

        for (const title of folders) {
            // 1. Upsert Course
            let course = await prisma.course.findFirst({ where: { title } });
            if (!course) {
                course = await prisma.course.create({
                    data: {
                        title,
                        url: '', // Can't guess URL easily? Maybe from README meta if we had it.
                        tags: []
                    }
                });
            }

            // 2. Sync Exercises
            await syncExercisesFromGitHub(course.id);

            // 3. Sync Syllabus from README (Basic Restoration)
            try {
                const readmePath = `Courses/${title}/README.md`;
                const content = await gh.getFileContent(readmePath);

                // Parse "## 📚 Syllabus" section
                // Look for lines starting with "- [ ]" or "- [x]" after the header
                // until the next "## " header.
                const syllabusRegex = /## 📚 Syllabus([\s\S]*?)(?=\n## |$)/;
                const match = content.match(syllabusRegex);

                if (match && match[1]) {
                    const lines = match[1].split('\n');
                    let order = 0;

                    for (const line of lines) {
                        const itemMatch = line.match(/^- \[([ x])\] (.*)/);
                        if (itemMatch) {
                            const isCompleted = itemMatch[1] === 'x';
                            const itemTitle = itemMatch[2].trim();

                            // Check if item exists (simple check by title for this import)
                            const existingItem = await prisma.syllabusItem.findFirst({
                                where: { courseId: course.id, title: itemTitle }
                            });

                            if (!existingItem) {
                                await prisma.syllabusItem.create({
                                    data: {
                                        courseId: course.id,
                                        title: itemTitle,
                                        isCompleted,
                                        order: order++
                                    }
                                });
                            }
                        }
                    }
                }
            } catch (e) {
                console.log(`No README or Syllabus found for ${title}`, e);
            }
        }
        revalidatePath('/');
    } catch (error) {
        console.error("Sync All Courses Error:", error);
        throw error; // Propagate to UI
    }
}

export async function saveSettings(formData: FormData) {
    const githubToken = formData.get('githubToken') as string
    const repoName = formData.get('repoName') as string
    const username = formData.get('username') as string

    await prisma.userConfig.upsert({
        where: { id: 'config' },
        update: { githubToken, repoName, username },
        create: { id: 'config', githubToken, repoName, username }
    })

    revalidatePath('/settings')
}
