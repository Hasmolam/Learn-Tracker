-- DropForeignKey
ALTER TABLE "SyllabusItem" DROP CONSTRAINT "SyllabusItem_courseId_fkey";

-- AddForeignKey
ALTER TABLE "SyllabusItem" ADD CONSTRAINT "SyllabusItem_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;
