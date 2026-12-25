---
"@mostrajs/cms": minor
---

An invalid CMS config, or none, stops Medusa's start, with the error in the log under `[cms]`.

**Behaviour changes - read before upgrading**
- Medusa no longer starts while the CMS config breaks a rule, or the plugin is registered without a `config`. Until now Medusa started, and the CMS routes answered the error. The log shows `[cms] The CMS config is invalid: <where>: <problem>`: fix the part of the config it names. The same holds for every command that loads the app, such as `medusa exec` and the scripts step of `medusa db:migrate`, which `--skip-scripts` leaves out.

**Features**
- A valid config logs `[cms] The CMS config is valid: <n> collections, <n> block types` when Medusa starts.
