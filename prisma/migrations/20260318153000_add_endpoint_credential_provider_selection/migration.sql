ALTER TABLE `AppConfig`
    ADD COLUMN `openAIChatCredentialProvider` VARCHAR(32) NULL,
    ADD COLUMN `openAITtsCredentialProvider` VARCHAR(32) NULL,
    ADD COLUMN `openAITranscriptionCredentialProvider` VARCHAR(32) NULL,
    ADD COLUMN `openWebUIApiKey` TEXT NULL;
