-- AlterTable
ALTER TABLE `agendamento` ADD COLUMN `grupoRecorrenciaId` VARCHAR(191) NULL,
    ADD COLUMN `recorrencia` ENUM('NENHUMA', 'SEMANAL', 'MENSAL') NOT NULL DEFAULT 'NENHUMA';

-- CreateIndex
CREATE INDEX `Agendamento_grupoRecorrenciaId_idx` ON `Agendamento`(`grupoRecorrenciaId`);
