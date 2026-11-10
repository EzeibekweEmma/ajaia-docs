-- CreateEnum
CREATE TYPE "document_share_role" AS ENUM ('VIEWER', 'EDITOR');

-- AlterTable
-- Existing collaborators retain the editor access they had before roles existed.
ALTER TABLE "document_shares"
ADD COLUMN "role" "document_share_role" NOT NULL DEFAULT 'EDITOR';
