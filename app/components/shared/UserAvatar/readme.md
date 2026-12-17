# UserAvatar

Displays a square saved avatar with corners rounded to 20% of its side. The component owns presentation only: consumers own loading, menus, camera access and upload behavior.

| Prop           | Default  | Meaning                                                                                         |
| -------------- | -------- | ----------------------------------------------------------------------------------------------- |
| `src`          | Required | Image URL or null; null and failed loads show the account icon                                  |
| `label`        | Required | Accessible image name unless decorative                                                         |
| `size`         | `--s-12` | Shared size token used for both dimensions                                                      |
| `decorative`   | false    | Hide from assistive technology when nearby content identifies the user                          |
| `inheritColor` | false    | Make the fallback icon inherit the enclosing control's color; uploaded photos keep their pixels |

A changed URL retries image rendering after a failure. Photos fill the square with object-fit cover; the wrapper has no opaque matte. The header and mobile account controls opt into inherited foregrounds, while the profile keeps the default icon color and supplies its own border. There are no emitted events, slots, exposed methods or provide/inject contracts.
