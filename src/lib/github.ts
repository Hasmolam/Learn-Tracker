import { Octokit } from 'octokit'

// Initialize Octokit with the token from env (or user config later)
// Note: In a real multi-user app, this would come from the user's session/db
const getOctokit = (token: string) => new Octokit({ auth: token });

export interface FileUpdate {
    path: string;
    content: string | Buffer; // Buffer for binary, string for text
    message: string;
}

export class GitHubService {
    private octokit: Octokit;
    private owner: string;
    private repo: string;

    constructor(token: string, owner: string, repo: string) {
        this.octokit = getOctokit(token);
        this.owner = owner;
        this.repo = repo;
    }

    // Check if repo exists, if not create it (optional, usually we assume it exists or user provides it)
    async getRepository() {
        try {
            const { data } = await this.octokit.rest.repos.get({
                owner: this.owner,
                repo: this.repo
            });
            return data;
        } catch (error) {
            // If not found, one might want to create it, but for now we throw
            throw new Error(`Repository ${this.owner}/${this.repo} not found or not accessible.`);
        }
    }

    // Create a file or update it
    async createOrUpdateFile(path: string, content: string | Buffer, message: string) {
        let sha: string | undefined;

        try {
            const { data } = await this.octokit.rest.repos.getContent({
                owner: this.owner,
                repo: this.repo,
                path,
            });

            // If file exists, get its info to update
            if (!Array.isArray(data) && 'sha' in data) {
                sha = data.sha;
            }
        } catch (e: any) {
            // 404 means file doesn't exist, which is fine
            if (e.status !== 404) throw e;
        }

        // Convert content to base64
        const contentEncoded = Buffer.isBuffer(content)
            ? content.toString('base64')
            : Buffer.from(content).toString('base64');

        await this.octokit.rest.repos.createOrUpdateFileContents({
            owner: this.owner,
            repo: this.repo,
            path,
            message,
            content: contentEncoded,
            sha, // Required if updating
        });
    }

    async syncCourseStructure(courseName: string) {
        // GitHub doesn't have empty folders, we must create a file inside.
        // We'll create a generic README.md for the course if it doesn't exist?
        // Actually updateCourseReadme handles this.
        // This is just a placeholder if we need specific folder setup.
        // For now, doing nothing as updateCourseReadme will create the folder.
    }

    async updateMainReadme(courses: any[], config?: any) {
        const title = config?.profileTitle || '🚀 Learn Tracker Portfolio';
        const description = config?.profileDescription || 'Automated learning portfolio tracked via Learn Tracker.';

        const header = `# ${title}\n\n${description}\n\n`;
        const tableHeader = `| Course | Progress | Status | Verification |\n|---|---|---|---|\n`;

        const rows = courses.map((c: any) => {
            const status = c.progress === 100 ? '✅ Completed' : '🚧 In Progress';
            // Use %20 for spaces in links
            const coursePath = `./Courses/${c.title.replace(/ /g, '%20')}`;
            const link = `[${c.title}](${coursePath})`;
            return `| ${link} | ![Progress](https://geps.dev/progress/${c.progress}) | ${status} | [View](${coursePath}) |`;
        }).join('\n');

        const content = header + tableHeader + rows;
        await this.createOrUpdateFile('README.md', content, 'Update Main Dashboard');
    }

    async updateCourseReadme(course: any, syllabus: any[]) {
        const header = `# ${course.title}\n\n`;
        const progressParam = `![Progress](https://geps.dev/progress/${course.progress})`;
        const descText = course.description ? `${course.description}\n\n` : '';
        const desc = `Current Progress: ${course.progress}%\n\n${progressParam}\n\n${descText}`;

        // Format Syllabus: 
        // Main topics (no parent) -> ### Title
        // Sub topics (has parent) -> - [ ] Title
        let syllabusContent = `## 📚 Syllabus\n\n`;

        // Sort items by order
        const sortedItems = [...syllabus].sort((a, b) => a.order - b.order);
        const mainTopics = sortedItems.filter(i => !i.parentId);

        for (const topic of mainTopics) {
            // Add Main Topic Header (formatted as H3 to distinguish from Section Header H2)
            // Or use H3? Let's use H3.
            syllabusContent += `### ${topic.title}\n`;

            // Find Sub-topics
            const subTopics = sortedItems.filter(i => i.parentId === topic.id);
            if (subTopics.length > 0) {
                syllabusContent += subTopics.map(item => {
                    return `- [${item.isCompleted ? 'x' : ' '}] ${item.title}`;
                }).join('\n') + '\n'; // Add newline after list
            }
            // If no subtopics, maybe main topic has checkmark? Logic:
            // "Kurs bazlı readmelerde üst topicler'de normal topic gibi gösteriliyor böyle olmasın."
            // This means main topics should NOT be checklist items. They are Headers.
            // But if there are no children, does it track progress itself?
            // For now, only children are checklist items. 
            // If main topic stands alone without children, it's just a section header.

            syllabusContent += '\n'; // Separator
        }

        // Handle orphaned items if any (shouldn't happen in tree logic but good for safety)
        const orphaned = sortedItems.filter(i => i.parentId && !syllabus.find(p => p.id === i.parentId));
        if (orphaned.length > 0) {
            syllabusContent += `### Other\n`;
            syllabusContent += orphaned.map(item => `- [${item.isCompleted ? 'x' : ' '}] ${item.title}`).join('\n') + '\n';
        }


        const fileListHeader = `\n\n## 📂 Exercises & Files\n\nCheck the [exercises](./exercises) folder for code and artifacts.`;

        const content = header + desc + syllabusContent + fileListHeader;
        const safeTitle = course.title.replace(/ /g, ' ');
        await this.createOrUpdateFile(`Courses/${safeTitle}/README.md`, content, `Update ${course.title} Progress`);
    }

    async uploadExerciseFile(courseTitle: string, fileName: string, fileContent: Buffer | string) {
        const path = `Courses/${courseTitle}/exercises/${fileName}`;
        await this.createOrUpdateFile(path, fileContent, `Upload exercise: ${fileName}`);
    }

    async getFileContent(path: string) {
        try {
            const { data } = await this.octokit.rest.repos.getContent({
                owner: this.owner,
                repo: this.repo,
                path,
            }) as any; // Type assertion as getContent/data can be array or object

            if (Array.isArray(data)) throw new Error('Path is a directory, not a file');
            if (!data.content) return ''; // Empty file

            if (data.encoding === 'base64') {
                return Buffer.from(data.content, 'base64').toString('utf-8');
            }
            return data.content;
        } catch (error) {
            console.error("Error fetching file content:", error);
            throw error;
        }
    }

    async deleteFile(path: string, message: string) {
        try {
            // Get SHA first
            const { data } = await this.octokit.rest.repos.getContent({
                owner: this.owner,
                repo: this.repo,
                path,
            }) as any;

            if (Array.isArray(data)) return; // Don't delete directories this way for now

            await this.octokit.rest.repos.deleteFile({
                owner: this.owner,
                repo: this.repo,
                path,
                message,
                sha: data.sha
            });
        } catch (error: any) {
            if (error.status !== 404) {
                console.error("Error deleting file:", error);
                throw error;
            }
            // If 404, file already deleted, which is fine
        }
    }

    async deleteFolder(path: string, message: string) {
        try {
            const { data } = await this.octokit.rest.repos.getContent({
                owner: this.owner,
                repo: this.repo,
                path,
            }) as any;

            if (Array.isArray(data)) {
                for (const item of data) {
                    if (item.type === 'dir') {
                        await this.deleteFolder(item.path, message);
                    } else if (item.type === 'file') {
                        await this.deleteFile(item.path, message);
                    }
                }
            } else if (data.type === 'file') {
                await this.deleteFile(data.path, message);
            }
        } catch (error: any) {
            if (error.status !== 404) {
                console.error("Error deleting folder:", error);
                // Don't throw, just log. Course deletion should proceed in DB even if GitHub fails partially.
            }
        }
    }


    async listFilesRecursive(path: string): Promise<string[]> {
        let files: string[] = [];
        try {
            const { data } = await this.octokit.rest.repos.getContent({
                owner: this.owner,
                repo: this.repo,
                path,
            }) as any;

            if (Array.isArray(data)) {
                for (const item of data) {
                    if (item.type === 'file') {
                        // Store relative to the requested path if needed, or just item.name if flat
                        // But recursive needs full relative structure.
                        // item.path is "Courses/Title/exercises/file.ext"
                        // We want just "file.ext" or "sub/file.ext" relative to the `path` argument?
                        // Let's return the full path relative to the repo root for clarity, 
                        // and let the caller handle stripping.
                        // Actually, item.path is the full path from repo root.
                        files.push(item.path);
                    } else if (item.type === 'dir') {
                        const subFiles = await this.listFilesRecursive(item.path);
                        files = files.concat(subFiles);
                    }
                }
            } else if (data.type === 'file') {
                files.push(data.path);
            }
        } catch (error: any) {
            if (error.status !== 404) {
                console.error("Error listing files:", error);
                throw error;
            }
            // Returns empty if folder not found
        }
        return files;
    }

    async listFolders(path: string): Promise<string[]> {
        try {
            const { data } = await this.octokit.rest.repos.getContent({
                owner: this.owner,
                repo: this.repo,
                path,
            }) as any;

            if (Array.isArray(data)) {
                return data
                    .filter((item: any) => item.type === 'dir')
                    .map((item: any) => item.name);
            }
            return [];
        } catch (error: any) {
            if (error.status !== 404) {
                console.error("Error listing folders:", error);
                throw error;
            }
            return [];
        }
    }
}
