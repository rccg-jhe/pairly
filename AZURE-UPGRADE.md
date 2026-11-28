# Pairly 2.0.2 · Azure upgrade and host setup

Use the existing Linux Node.js 24 Web App and the same MongoDB Atlas database. The master admin manages rooms created before Pairly 2.0. Each Entra host gets a personal workspace on first successful sign-in.

If Pairly 2.0 or 2.0.1 is already deployed, go straight to **3. Deploy the ZIP** and use your current App Service settings. New participants choose **Male** or **Female** when a room asks for Gender. The private table and exports preserve earlier answers as entered.

## 1. Prepare the Microsoft Entra app registration

1. In the directory whose users may host rooms, open **Microsoft Entra admin center → Entra ID → App registrations → New registration**. Name it **Pairly Hosts** and choose **Accounts in this organizational directory only** (single tenant).
2. Add a **Web** platform redirect URI under **Authentication**. Use the exact HTTPS origin hosts will use for Pairly, followed by `/api/auth/entra/callback`. For example, `https://pairly.example.org/api/auth/entra/callback`. Use the default domain from the Azure Web App's Overview if that is your public site. Hosts must start sign-in on that same origin for the browser callback cookie to work.
3. From **Overview**, copy the **Directory (tenant) ID** and **Application (client) ID**. Under **Certificates & secrets → Client secrets**, create a confidential web app secret and copy its **Value**. Record its expiry for rotation.
4. Pairly requests the delegated OpenID Connect scopes `openid profile`. Authentication uses the server-side authorisation code flow with PKCE. The app does not call Microsoft Graph or use implicit grants.
5. A single-tenant app can admit existing guest objects in that directory. For an approved group of hosts, set **Enterprise applications → Pairly Hosts → Properties → Assignment required? → Yes** and assign the permitted users or groups under **Users and groups**. Use your organisation's normal consent process.

[App registration](https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-register-app) · [Redirect URIs](https://learn.microsoft.com/en-us/entra/identity-platform/reply-url) · [User assignment](https://learn.microsoft.com/en-us/entra/identity-platform/howto-restrict-your-app-to-a-set-of-users)

## 2. Configure the existing Azure Web App

Go to **Settings → Environment variables → App settings**. Add these four settings and apply.

| Setting | Value |
| --- | --- |
| `ENTRA_TENANT_ID` | Directory (tenant) ID of the single permitted directory |
| `ENTRA_CLIENT_ID` | Application (client) ID of the Pairly registration |
| `ENTRA_CLIENT_SECRET` | Client secret value, or an App Service Key Vault reference to it |
| `ENTRA_REDIRECT_URI` | The exact Web redirect URI from step 1 |

Retain `MONGODB_URI`, `PRESENTER_USERNAME`, `PRESENTER_PASSWORD_HASH`, `NODE_ENV=production` and `SCM_DO_BUILD_DURING_DEPLOYMENT=true`. Use one App Service instance with `npm start` and HTTPS Only. Pairly handles host sign-in inside the app. If Azure App Service Authentication is enabled, allow anonymous requests through to Pairly so guest phones can open the join link. The master admin login is available while the Entra settings are being prepared.

[App Service settings](https://learn.microsoft.com/en-us/azure/app-service/configure-common) · [Key Vault references](https://learn.microsoft.com/en-us/azure/app-service/app-service-key-vault-references)

## 3. Deploy the ZIP

In Azure Cloud Shell (Bash), upload `pairly-azure.zip` through **Manage files → Upload**, select the application's subscription, and run:

```bash
az webapp deploy --resource-group "YOUR_RESOURCE_GROUP" --name "YOUR_WEB_APP_NAME" --src-path "$HOME/pairly-azure.zip" --type zip
```

Azure restarts the site when the deployment is applied. Schedule the change between live events. Open `/api/health` and verify `"db":"connected"`. If Microsoft sign-in is missing, check the four setting names and values, the tenant and app GUIDs, and the exact callback path. A redirect URI mismatch in Microsoft sign-in usually means the registered Web redirect and the App Service setting differ.

[ZIP deployment](https://learn.microsoft.com/en-us/azure/app-service/deploy-zip)

## 4. Verify a room

1. Open `/present` and sign in as master admin. **All rooms** includes rooms from the earlier release. The master admin can open and manage every room.
2. In a separate browser profile, choose **Continue with Microsoft**. The first sign-in registers a host. Create a room with **Add gender** or **Add custom question**. Choose **Required** for any question that must be answered. An optional Gender question can be left blank.
3. Use two separate phones or browser profiles to join. Open **Host menu → Private participant table** and confirm one column per question. Use **Edit join questions** to rename or add custom fields, change which fields are required, or turn off **Ask at join**. Earlier answers stay visible in the private table. Earlier participants have a blank entry for a newly added question.
4. Choose **Host menu → Enter presentation mode** for the projector. The display shows the QR code, room code, names and shuffle. **Full screen** expands the browser where supported, and **Exit presentation** returns to the controls. In a second window, the private table can stay on the host's personal screen.
5. Shuffle, then choose **Lock participant leaving**. Phones keep their match and see a lock message. The lock applies to leaving and switching out of that room. The host can admit late joiners, remove a participant, re-shuffle, or unlock leaving. Closing the browser does not withdraw a participant.
6. Sign in as a second Entra host in a separate browser profile. Their workspace starts with their own rooms. An existing room's private table and room controls are available only to its owner and the master admin. Joining via the QR code is open to participants.
7. For a live tenant acceptance check, also try a Microsoft account that has no membership or guest access to the permitted directory. It should receive no Pairly presenter session.

## Export the participant table

From the room, choose **Host menu → Private participant table**. Under **Export all participants**, select **Export Excel** or **Export CSV**. Both files contain the complete room roster, the answers to each configured question and the assignment status. The search box only filters the on-screen table.

Tick **Include PINs in export** to add each participant’s PIN and gift PIN. The Excel workbook stores PINs as text so a value such as `0042` keeps all four digits. The room owner and the master admin can download the table.

## Source and future releases

The editable source is in `pairly-source-2.0.2.zip`. It contains both `frontend/` and `backend/`. With Node.js 24 and the `zip` utility on macOS or Linux, run `bash scripts/package-azure.sh` from the source directory to rebuild the deployment ZIP. To run the original flow smoke test against a running site, run `npm ci` inside `backend`, then `API_URL=https://YOUR_PAIRLY_HOST npm run smoke`. Use the local master admin credentials. The smoke test creates and removes a temporary room.

If a rollback becomes necessary after hosts have used this release, stop public access before deploying a version older than 2.0. Those versions have no Entra ownership checks or leave locks and treat all rooms as belonging to the local presenter. Restore this version to re-enable workspace controls.
