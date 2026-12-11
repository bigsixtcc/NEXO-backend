-- AlterTable
ALTER TABLE `user` ADD COLUMN `resetPinExpira` DATETIME(3) NULL,
    ADD COLUMN `resetPinHash` VARCHAR(191) NULL,
    ADD COLUMN `resetTentativas` INTEGER NOT NULL DEFAULT 0;
