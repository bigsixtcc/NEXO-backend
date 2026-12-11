/*
  Warnings:

  - A unique constraint covering the columns `[cnpj]` on the table `Prestador` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `bairro` to the `Prestador` table without a default value. This is not possible if the table is not empty.
  - Added the required column `cep` to the `Prestador` table without a default value. This is not possible if the table is not empty.
  - Added the required column `cidade` to the `Prestador` table without a default value. This is not possible if the table is not empty.
  - Added the required column `cnpj` to the `Prestador` table without a default value. This is not possible if the table is not empty.
  - Added the required column `estado` to the `Prestador` table without a default value. This is not possible if the table is not empty.
  - Added the required column `numero` to the `Prestador` table without a default value. This is not possible if the table is not empty.
  - Added the required column `rua` to the `Prestador` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `prestador` ADD COLUMN `bairro` VARCHAR(191) NOT NULL,
    ADD COLUMN `cep` VARCHAR(191) NOT NULL,
    ADD COLUMN `cidade` VARCHAR(191) NOT NULL,
    ADD COLUMN `cnpj` VARCHAR(191) NOT NULL,
    ADD COLUMN `complemento` VARCHAR(191) NULL,
    ADD COLUMN `estado` VARCHAR(191) NOT NULL,
    ADD COLUMN `numero` VARCHAR(191) NOT NULL,
    ADD COLUMN `rua` VARCHAR(191) NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX `Prestador_cnpj_key` ON `Prestador`(`cnpj`);
