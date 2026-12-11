/*
  Warnings:

  - You are about to drop the column `imagem` on the `servico` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `servico` DROP COLUMN `imagem`;

-- CreateTable
CREATE TABLE `ServicoImagem` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `servicoId` INTEGER NOT NULL,
    `url` VARCHAR(191) NOT NULL,
    `publicId` VARCHAR(191) NOT NULL,
    `legenda` VARCHAR(191) NULL,
    `ordem` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `ServicoImagem_servicoId_ordem_idx`(`servicoId`, `ordem`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ServicoImagem` ADD CONSTRAINT `ServicoImagem_servicoId_fkey` FOREIGN KEY (`servicoId`) REFERENCES `Servico`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
