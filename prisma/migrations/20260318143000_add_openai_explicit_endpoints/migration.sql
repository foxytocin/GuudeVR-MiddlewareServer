ALTER TABLE `AppConfig`
    ADD COLUMN `openAIChatEndpoint` TEXT NULL,
    ADD COLUMN `openAITtsEndpoint` TEXT NULL,
    ADD COLUMN `openAITranscriptionEndpoint` TEXT NULL;
