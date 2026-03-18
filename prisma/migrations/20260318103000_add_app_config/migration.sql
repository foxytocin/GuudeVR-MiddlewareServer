-- CreateTable
CREATE TABLE `AppConfig` (
  `id` INTEGER NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  `stableDiffusionServer` TEXT NULL,
  `stableDiffusionBasicAuth` TEXT NULL,
  `openAIEndpoint` TEXT NULL,
  `openAIModel` TEXT NULL,
  `openAIApiKey` TEXT NULL,

  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Seed singleton row
INSERT INTO `AppConfig` (`id`, `updatedAt`) VALUES (1, CURRENT_TIMESTAMP(3));
