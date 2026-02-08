# dev API

Dev API used to make special scenarios, that can be used, for example - reset databases after tests, when testing endpoints

Dev APIs currently placed inside [`server/api/dev/`](https://github.com/hahavenn/better/tree/main/server/api/dev) folder and can be accessed via `/api/dev/` prefix

::: danger
<ins>**READ RULES BEFORE USAGE AND CREATING!!!**</ins>
:::

## Rules

Some rules when creating dev API:

0. dev API **must not** be used for writing production code. It can be used only for testing and developing purposes
1. dev endpoint **must not** be defined in [`shared/constants/endpoints/`](https://github.com/hahavenn/better/tree/main/shared/constants/endpoints)
2. dev endpoint's response types are located in [`shared/types/api_response/dev/`](https://github.com/hahavenn/better/tree/main/shared/types/api_response/dev)
