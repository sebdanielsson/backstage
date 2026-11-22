---
'@backstage/plugin-scaffolder-backend-module-yeoman': patch
---

Updated `yeoman-environment` to version 8. It requires Node.js `^22.22.2 || ^24.15.0 || >=26.0.0`, which every Node.js version Backstage supports already meets. Generator prompts now run on Inquirer 14 instead of 13. Inquirer 14 rejects a prompt with an unregistered `type`, where Inquirer 13 treated it as a text input.
