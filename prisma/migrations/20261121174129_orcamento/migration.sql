-- AlterTable
ALTER TABLE `agendamento` ADD COLUMN `valorCombinado` DOUBLE NULL;

-- CreateTable
CREATE TABLE `Orcamento` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `empresaId` INTEGER NOT NULL,
    `titulo` VARCHAR(191) NOT NULL,
    `descricao` TEXT NOT NULL,
    `categoria` VARCHAR(191) NOT NULL,
    `prazo` DATETIME(3) NULL,
    `status` ENUM('ABERTO', 'FECHADO', 'CANCELADO') NOT NULL DEFAULT 'ABERTO',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Orcamento_categoria_status_idx`(`categoria`, `status`),
    INDEX `Orcamento_empresaId_idx`(`empresaId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PropostaOrcamento` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `orcamentoId` INTEGER NOT NULL,
    `prestadorId` INTEGER NOT NULL,
    `servicoId` INTEGER NOT NULL,
    `valor` DOUBLE NOT NULL,
    `data` DATETIME(3) NOT NULL,
    `horario` VARCHAR(191) NOT NULL,
    `mensagem` TEXT NULL,
    `status` ENUM('ENVIADA', 'ACEITA', 'RECUSADA') NOT NULL DEFAULT 'ENVIADA',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `agendamentoId` INTEGER NULL,

    UNIQUE INDEX `PropostaOrcamento_agendamentoId_key`(`agendamentoId`),
    INDEX `PropostaOrcamento_prestadorId_idx`(`prestadorId`),
    UNIQUE INDEX `PropostaOrcamento_orcamentoId_prestadorId_key`(`orcamentoId`, `prestadorId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Orcamento` ADD CONSTRAINT `Orcamento_empresaId_fkey` FOREIGN KEY (`empresaId`) REFERENCES `Empresa`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PropostaOrcamento` ADD CONSTRAINT `PropostaOrcamento_orcamentoId_fkey` FOREIGN KEY (`orcamentoId`) REFERENCES `Orcamento`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PropostaOrcamento` ADD CONSTRAINT `PropostaOrcamento_prestadorId_fkey` FOREIGN KEY (`prestadorId`) REFERENCES `Prestador`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PropostaOrcamento` ADD CONSTRAINT `PropostaOrcamento_servicoId_fkey` FOREIGN KEY (`servicoId`) REFERENCES `Servico`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PropostaOrcamento` ADD CONSTRAINT `PropostaOrcamento_agendamentoId_fkey` FOREIGN KEY (`agendamentoId`) REFERENCES `Agendamento`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
