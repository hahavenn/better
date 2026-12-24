<script setup lang="ts">
import table from "../../../../../tests/playwright/screenshots/desktop-light/spaces/passwords/rows.test.ts/entries.png"
import mobile from "../../../../../tests/playwright/screenshots/mobile-light/spaces/passwords/rows.test.ts/entries.png"
import detail from "../../../../../tests/playwright/screenshots/mobile-light/spaces/passwords/rows.test.ts/details.png"
</script>

# Passwords space

Use a Passwords space to keep a login, a password and a description together. You can leave the space unnamed. Keep private information inside the entries because the space name and description remain visible when locked.

## Create and unlock a space

1. Choose **Create**, then **Passwords**. Deletion protection starts enabled.
2. Leave **Use a master password** checked and enter the same nonempty phrase twice. **Create** stays disabled until both fields match and contain a password. Each space has its own master password. Better cannot recover a forgotten one. If you clear the checkbox, anyone signed in to your account can read the entries. This mode needs a configured server key.
3. Create the space. It opens immediately. The tutorial walks through adding and using a real entry. You can restart the tutorial from the space menu.

The lock button in the header closes a protected space immediately. Leaving the space, reloading or closing the page also ends access. Switching to another browser tab leaves the current tab unlocked. There is no inactivity timer. On return, enter the master password and press **Enter** or **Unlock**. Each tab opens independently.

## Archive a space

Choose **Space actions** → **Archive space** to hide a space from your everyday tabs. Open the archive beside **Create**, or choose **Open archive** if all spaces are archived. Select the space and unlock it as usual to work with entries. Archiving preserves master password and deletion protection settings. Use **Space actions** → **Restore space** to put it back in your ordinary tabs.

## Work with entries

| Goal               | Action                                                                                                                                                                                                                                    |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Add                | Choose **Add entry** or the empty-state action. Desktop starts a row at the top. On mobile the button below the list opens a full-screen form.                                                                                            |
| Fill in a password | Enter a value or use the dice in a new entry to generate 20 characters with upper- and lowercase Latin letters, digits and symbols. Login and description are optional. Whitespace is preserved.                                          |
| Save or cancel     | Use the check mark or cross on desktop and the footer actions on mobile. Save applies the change immediately. Locking discards an unsaved draft.                                                                                          |
| Inspect or edit    | Use the eye to show or hide the password. Each field has a copy button. On mobile open the three dots beside the login, then use **Actions** at the bottom. The menu contains **Edit** and the creation and modification dates.           |
| Find a record      | Search checks the login and description locally. It ignores case, punctuation, symbols and spaces. Passwords are excluded. Newest and oldest use creation time. Choose alphabetical order or click the Login heading to sort by login.    |
| Copy or move       | Choose **Copy to…** or **Move to…**. Pick another Passwords space with enough room, enter its master password if prompted and press **Confirm**. Or choose **Create space** to set up a new destination. **Duplicate** keeps a copy here. |
| Delete             | Use the trash button or the menu and confirm. A selection takes one confirmation. **Delete all** includes entries hidden by search. There is no trash or version history.                                                                 |

Each space holds 100 entries. Descriptions allow 10,000 UTF-16 code units. Some characters such as emoji use two units. Repeated logins are allowed. The space menu shows the current count and encryption method.

Use the row checkboxes to select several entries. On mobile open an entry’s actions and choose **Select** to start with that entry checked. You can copy or move the selection together. Creating a destination keeps the source unlocked during the operation. If the transfer cannot be confirmed, check the new space before retrying.

### Example: find and update a library login

Save an entry with login `reader` and description `City library`. Search for `citylibrary`. On desktop, use the eye beside the masked password or open the three dots at the end of the row to edit it. The icons beside each field copy that field only.

<img :src="table" alt="Desktop password table with search, sorting and two masked entries">

On a phone, open the three dots beside `reader`. The full-screen view groups all three fields above the **Actions** button. Choose **Edit**, change the login and tap **Save**. Clear the search to see the other entries again.

<div style="display: flex; gap: 1rem; align-items: flex-start">
  <img
    :src="mobile"
    style="width: 46%"
    alt="Phone list showing only logins and detail buttons"
  >
  <img
    :src="detail"
    style="width: 46%"
    alt="Library entry details and the Actions button at the bottom"
  >
</div>

## Change protection

Open **Master password** in the space menu. To set one, enter and repeat the new password. To change or remove an existing one, enter the current password first. After a change, open protected tabs again with the new password. Removing protection gives access through the Better account. Space deletion protection is separate and uses your Better account password. Forgetting the master password does not prevent account deletion.

## Back up or transfer entries

- **Encrypted Better copy** creates a `.passwords.better` file with its own password. Keep this password separately. Changing your master password later leaves existing copies unchanged.
- **Plain CSV** creates a readable file with three columns. Anyone with the file can read its passwords. Spreadsheet software can interpret some fields as formulas. Handle the file accordingly.

Export includes the whole space, even when a search is active. For import, choose the file and enter its file password if encrypted. Check column assignments if the CSV headers differ. Only the password column is required. Review the counts and reported record numbers. Exact duplicates are skipped by default. Clear that checkbox to keep repeated entries. **Import (N)** adds the accepted records after confirmation. If they exceed available space, make room or use another space. A damaged encrypted file or incorrect file password prevents publication.

If another tab changed the space, reopen it and check the latest data before retrying. Copying a secret places it on the device clipboard. Locking the space cannot recall clipboard data or downloaded files.
