import { prisma } from '@/lib/prisma'
import CourseDetailView from '@/components/CourseDetailView'
import { notFound } from 'next/navigation'

export default async function CoursePage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    const course = await prisma.course.findUnique({
        where: { id },
        include: {
            syllabus: { orderBy: { id: 'asc' } },
            exercises: { orderBy: { createdAt: 'desc' } }
        }
    })

    if (!course) notFound()

    const config = await prisma.userConfig.findUnique({ where: { id: 'config' } })

    return <CourseDetailView course={course} config={config} />
}
