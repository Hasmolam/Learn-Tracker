/*
  Warnings:

  - You are about to drop the column `autoUpdateCourseReadme` on the `UserConfig` table. All the data in the column will be lost.
  - You are about to drop the column `autoUpdateMainReadme` on the `UserConfig` table. All the data in the column will be lost.
  - You are about to drop the column `readmeHeader` on the `UserConfig` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Course" ADD COLUMN     "description" TEXT;

-- AlterTable
ALTER TABLE "UserConfig" DROP COLUMN "autoUpdateCourseReadme",
DROP COLUMN "autoUpdateMainReadme",
DROP COLUMN "readmeHeader",
ADD COLUMN     "profileDescription" TEXT,
ADD COLUMN     "profileTitle" TEXT DEFAULT '🚀 Learn Tracker Portfolio';
