-- CreateTable
CREATE TABLE `RuleSet` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `description` TEXT NULL,
  `generalRules` LONGTEXT NOT NULL,
  `successRules` LONGTEXT NOT NULL,
  `helpRules` LONGTEXT NOT NULL,
  `errorRules` LONGTEXT NOT NULL,
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `RuleSet_name_key` ON `RuleSet`(`name`);

-- AlterTable
ALTER TABLE `Story` ADD COLUMN `ruleSetId` INTEGER NULL,
    ADD COLUMN `generalRules` LONGTEXT NULL,
    ADD COLUMN `successRules` LONGTEXT NULL,
    ADD COLUMN `helpRules` LONGTEXT NULL,
    ADD COLUMN `errorRules` LONGTEXT NULL;

-- AddForeignKey
ALTER TABLE `Story` ADD CONSTRAINT `Story_ruleSetId_fkey` FOREIGN KEY (`ruleSetId`) REFERENCES `RuleSet`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

