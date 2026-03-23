-- CreateTable: ApiCredential
CREATE TABLE `ApiCredential` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `name` VARCHAR(128) NOT NULL,
    `apiKey` TEXT NOT NULL,
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `ApiCredential` ADD UNIQUE INDEX `ApiCredential_name_key`(`name`);

-- Migrate existing API keys from AppConfig into ApiCredential
INSERT INTO `ApiCredential` (`updatedAt`, `name`, `apiKey`)
SELECT NOW(3), 'OpenAI', `openAIApiKey`
FROM `AppConfig`
WHERE `id` = 1 AND `openAIApiKey` IS NOT NULL AND TRIM(`openAIApiKey`) != '';

INSERT INTO `ApiCredential` (`updatedAt`, `name`, `apiKey`)
SELECT NOW(3), 'Open WebUI', `openWebUIApiKey`
FROM `AppConfig`
WHERE `id` = 1 AND `openWebUIApiKey` IS NOT NULL AND TRIM(`openWebUIApiKey`) != '';

-- Add new credential ID columns to AppConfig
ALTER TABLE `AppConfig` ADD COLUMN `openAIChatCredentialId` INTEGER NULL;
ALTER TABLE `AppConfig` ADD COLUMN `openAITtsCredentialId` INTEGER NULL;
ALTER TABLE `AppConfig` ADD COLUMN `openAITranscriptionCredentialId` INTEGER NULL;

-- Map old openAIChatCredentialProvider → new credentialId
UPDATE `AppConfig` SET `openAIChatCredentialId` = (
    SELECT `id` FROM `ApiCredential` WHERE `name` = 'Open WebUI' LIMIT 1
)
WHERE `id` = 1 AND `openAIChatCredentialProvider` = 'openwebui'
  AND EXISTS (SELECT 1 FROM `ApiCredential` WHERE `name` = 'Open WebUI');

UPDATE `AppConfig` SET `openAIChatCredentialId` = (
    SELECT `id` FROM `ApiCredential` WHERE `name` = 'OpenAI' LIMIT 1
)
WHERE `id` = 1 AND `openAIChatCredentialId` IS NULL
  AND (`openAIChatCredentialProvider` = 'openai' OR `openAIChatCredentialProvider` IS NULL)
  AND EXISTS (SELECT 1 FROM `ApiCredential` WHERE `name` = 'OpenAI');

-- Map old openAITtsCredentialProvider → new credentialId
UPDATE `AppConfig` SET `openAITtsCredentialId` = (
    SELECT `id` FROM `ApiCredential` WHERE `name` = 'Open WebUI' LIMIT 1
)
WHERE `id` = 1 AND `openAITtsCredentialProvider` = 'openwebui'
  AND EXISTS (SELECT 1 FROM `ApiCredential` WHERE `name` = 'Open WebUI');

UPDATE `AppConfig` SET `openAITtsCredentialId` = (
    SELECT `id` FROM `ApiCredential` WHERE `name` = 'OpenAI' LIMIT 1
)
WHERE `id` = 1 AND `openAITtsCredentialId` IS NULL
  AND (`openAITtsCredentialProvider` = 'openai' OR `openAITtsCredentialProvider` IS NULL)
  AND EXISTS (SELECT 1 FROM `ApiCredential` WHERE `name` = 'OpenAI');

-- Map old openAITranscriptionCredentialProvider → new credentialId
UPDATE `AppConfig` SET `openAITranscriptionCredentialId` = (
    SELECT `id` FROM `ApiCredential` WHERE `name` = 'Open WebUI' LIMIT 1
)
WHERE `id` = 1 AND `openAITranscriptionCredentialProvider` = 'openwebui'
  AND EXISTS (SELECT 1 FROM `ApiCredential` WHERE `name` = 'Open WebUI');

UPDATE `AppConfig` SET `openAITranscriptionCredentialId` = (
    SELECT `id` FROM `ApiCredential` WHERE `name` = 'OpenAI' LIMIT 1
)
WHERE `id` = 1 AND `openAITranscriptionCredentialId` IS NULL
  AND (`openAITranscriptionCredentialProvider` = 'openai' OR `openAITranscriptionCredentialProvider` IS NULL)
  AND EXISTS (SELECT 1 FROM `ApiCredential` WHERE `name` = 'OpenAI');

-- Drop old columns
ALTER TABLE `AppConfig` DROP COLUMN `openAIApiKey`;
ALTER TABLE `AppConfig` DROP COLUMN `openWebUIApiKey`;
ALTER TABLE `AppConfig` DROP COLUMN `openAIChatCredentialProvider`;
ALTER TABLE `AppConfig` DROP COLUMN `openAITtsCredentialProvider`;
ALTER TABLE `AppConfig` DROP COLUMN `openAITranscriptionCredentialProvider`;

-- Add foreign key constraints
ALTER TABLE `AppConfig` ADD CONSTRAINT `AppConfig_openAIChatCredentialId_fkey`
    FOREIGN KEY (`openAIChatCredentialId`) REFERENCES `ApiCredential`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `AppConfig` ADD CONSTRAINT `AppConfig_openAITtsCredentialId_fkey`
    FOREIGN KEY (`openAITtsCredentialId`) REFERENCES `ApiCredential`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `AppConfig` ADD CONSTRAINT `AppConfig_openAITranscriptionCredentialId_fkey`
    FOREIGN KEY (`openAITranscriptionCredentialId`) REFERENCES `ApiCredential`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
