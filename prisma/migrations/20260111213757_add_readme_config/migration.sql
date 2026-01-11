-- AlterTable
ALTER TABLE "UserConfig" ADD COLUMN     "autoUpdateCourseReadme" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "autoUpdateMainReadme" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "readmeHeader" TEXT DEFAULT '## My Learning Progress';
