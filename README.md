# Bhavyta Enterprises website

One standalone Next.js 16 App Router project serves the customer storefront and the protected web admin panel. The sibling bhavyta-backend project owns MongoDB, authentication, payment verification, inventory and transactional messaging. There is no mobile app.

## Local development

Install Node.js 24 and dependencies with npm ci in both project folders. Start each project in its own terminal. Use development mode on localhost. If earlier Next processes occupy ports 3000 or 3001, stop those processes in their terminals before restarting.

```powershell
Set-Location D:\com\bhavyta-backend
npm.cmd run dev
```

```powershell
Set-Location D:\com\bhavyta-frontend
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
npm.cmd run dev
```

Open [Store](http://localhost:3001/) and [Admin login](http://localhost:3001/admin/login). The API readiness endpoint is http://localhost:3000/api/v1/health. Configure BACKEND_URL=http://localhost:3000 and FRONTEND_URL=http://localhost:3001 in the backend. Use the same hostname consistently for cookies. Seed the first administrator with npm run seed in the backend using an administrator email and a temporary strong password. Configure Gmail for OTP and run the backend worker on a schedule to deliver queued notifications and enquiries.

## Public settings

Every NEXT_PUBLIC_ variable is visible in the browser. Never include passwords, JWT signing secrets, provider tokens or database strings. Copy the template into .env.local and rebuild when changing public settings.

| Key | Purpose |
| --- | --- |
| NEXT_PUBLIC_API_BASE_URL | API origin and /api/v1 prefix without a trailing slash |
| NEXT_PUBLIC_SITE_URL | Public website origin for Open Graph and sitemap |
| NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME | Match the backend Cloudinary account for catalog images |
| NEXT_PUBLIC_CONTACT_EMAIL, NEXT_PUBLIC_CONTACT_PHONE, NEXT_PUBLIC_CONTACT_ADDRESS | Optional owner-approved public contact details |

Configure the protected integration credentials only on the backend. COD works without Razorpay and can be disabled by a super admin in Settings. Keep Razorpay credentials empty until you are ready for test checkout. The page loads the hosted checkout script only when paying online. The server must verify the transaction. An order may remain pending until capture or a signed webhook. Check the order before retrying. See the sibling project's docs/payments.md.

The backend uses the refresh-token route. Customer and staff sessions use different HttpOnly cookies with rotation, so browser restarts are supported until expiration or revocation. The registration token stays in component memory. A checkout retry key is held temporarily in sessionStorage. No JWT is saved in web storage.

## Operations

- Choose or drop up to 12 product images in the admin editor. Use the arrows to set the cover, or select existing photos from the library. Saving uploads selected files individually. Removing a photo detaches it from the record and keeps the asset in the library. Create categories before products. To select a best seller or featured product, edit a product and check the corresponding box. Product, coupon and campaign amounts use rupees in the editor. Enter variant price adjustments in rupees. The API stores paise. Dates in campaign forms use UTC.
- Promotions, products, ratings, reviews and checkout values come from the REST API. Store images use Cloudinary public IDs from MongoDB. Empty banner and category lists hide those sections. All active products use normal checkout rules. Set Top tag in the product editor to customize the badge.
- Optional mobile number changes require the backend verification provider. Contact form submissions are saved in Admin > Enquiries, newest first. Staff can refresh the inbox, open an email reply, mark an enquiry resolved, or reopen it. Email notifications are also queued when ADMIN_EMAIL is configured. Earlier email-only submissions are not imported. The admin order panel exposes email, configured SMS messaging, and a WhatsApp click-to-chat link. Configure the courier tracking URL template in Admin > Settings with `{trackingId}` where the order's tracking ID belongs; it is included in order details and update messages.
- Product selectors list the first 100 records. Search by name and tick products or categories to include them. Add-all deal actions use successive cart writes. If one fails, review the cart before retrying. Configurable items require individual variant selection. Final offers and eligibility are calculated by the backend.
- Review editable about and policy text with the business before publication. Provide actual contact details, category and catalog assets, and verify provider settings in staging.

## Deployment and checks

Build with npm run check and npm run build. Start with npm start on port 3001. Deploy the API and website separately on HTTPS hosts under the same registrable domain. Set the exact frontend origin in the API, configure the backend trusted proxy and have it overwrite X-Real-IP. Keep any API base URL reachable from browser and rendering server. Run npm audit as part of release checks.

Run npm test with Chrome installed, the sibling backend dependencies available and ports 3310 and 3311 free. It builds a separate .next-test tree, starts a test-only loopback API adapter with a temporary MongoDB replica set and intercepted mail, and runs Playwright. The test fixture never loads backend .env credentials. Test screenshots go to test-results. Production deployment does not depend on the test fixture or sibling files. [Phase notes](docs/phases.md) list checks and gaps.