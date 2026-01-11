import { prisma } from '@/lib/prisma'
import DashboardView from '@/components/DashboardView'

export default async function Home() {
  const courses = await prisma.course.findMany({
    orderBy: { updatedAt: 'desc' },
    include: { syllabus: true }
  })

  return <DashboardView courses={courses} />
}
