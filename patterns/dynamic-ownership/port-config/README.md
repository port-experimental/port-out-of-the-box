# Port configuration

What the [dynamic ownership pattern](../README.md) creates in Port, and the ways to apply it. The [guide](../gettingstarted.md#3-apply-the-pattern) has the commands.

| Folder | What it is |
|---|---|
| [`definitions/`](definitions) | The Port objects as JSON: blueprint additions, workflows, and dashboards. These files do not depend on any tool. An agent or a script can apply them through the Port API. |
| [`port-cli/`](port-cli) | `apply.sh`, which applies the definitions with the Port CLI. It can create everything the pattern needs. |

To apply without the CLI, use the files in `definitions/` through the Port API. The guide covers this under [Apply without the Port CLI](../gettingstarted.md#apply-without-the-port-cli).
