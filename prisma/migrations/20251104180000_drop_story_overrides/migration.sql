-- Drop per-story override columns now that RuleSet is the single source of truth
ALTER TABLE `Story`
  DROP COLUMN `generalRules`,
  DROP COLUMN `successRules`,
  DROP COLUMN `helpRules`,
  DROP COLUMN `errorRules`;

