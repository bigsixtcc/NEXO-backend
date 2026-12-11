-- DropForeignKey
ALTER TABLE `agendamento` DROP FOREIGN KEY `Agendamento_clienteId_fkey`;

-- AlterTable
ALTER TABLE `agendamento` MODIFY `clienteId` INTEGER NULL;

-- AddForeignKey
ALTER TABLE `Agendamento` ADD CONSTRAINT `Agendamento_clienteId_fkey` FOREIGN KEY (`clienteId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
