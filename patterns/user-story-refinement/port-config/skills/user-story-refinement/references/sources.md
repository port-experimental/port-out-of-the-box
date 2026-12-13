# Sources

What a run reads besides the request. Check each before relying on it; skip optional source that fails.

| Source | Required | Use |
|---|---|---|
| `user_story_request`, `user_story_refined`, `save_user_story` | Yes, in Port | Fields to read, inputs to write |
| Refined stories and open requests | Yes, in Port | Match same need |
| ROI rates | Yes | [roi-defaults.yaml](roi-defaults.yaml) unless org overrides. Warn if `last_verified` over 12 months old. |
| Org's catalog blueprints | No | Whether data story needs is already in place, for size drivers |
| Sources org's agent instructions name | No | Extra context, e.g. existing story library |

Read only. Write only through `submit_user_story`, `save_user_story` and workflows org's agent instructions allow.
