-- AlterTable
ALTER TABLE "SyllabusItem" ADD COLUMN     "parentId" TEXT;

-- AddForeignKey
ALTER TABLE "SyllabusItem" ADD CONSTRAINT "SyllabusItem_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "SyllabusItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
