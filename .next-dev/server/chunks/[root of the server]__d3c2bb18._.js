module.exports = {

"[project]/.next-internal/server/app/api/project-b/status/route/actions.js [app-rsc] (server actions loader, ecmascript)": (function(__turbopack_context__) {

var { g: global, __dirname, m: module, e: exports } = __turbopack_context__;
{
}}),
"[externals]/next/dist/compiled/next-server/app-route.runtime.dev.js [external] (next/dist/compiled/next-server/app-route.runtime.dev.js, cjs)": (function(__turbopack_context__) {

var { g: global, __dirname, m: module, e: exports } = __turbopack_context__;
{
const mod = __turbopack_context__.x("next/dist/compiled/next-server/app-route.runtime.dev.js", () => require("next/dist/compiled/next-server/app-route.runtime.dev.js"));

module.exports = mod;
}}),
"[externals]/@opentelemetry/api [external] (@opentelemetry/api, cjs)": (function(__turbopack_context__) {

var { g: global, __dirname, m: module, e: exports } = __turbopack_context__;
{
const mod = __turbopack_context__.x("@opentelemetry/api", () => require("@opentelemetry/api"));

module.exports = mod;
}}),
"[externals]/next/dist/compiled/next-server/app-page.runtime.dev.js [external] (next/dist/compiled/next-server/app-page.runtime.dev.js, cjs)": (function(__turbopack_context__) {

var { g: global, __dirname, m: module, e: exports } = __turbopack_context__;
{
const mod = __turbopack_context__.x("next/dist/compiled/next-server/app-page.runtime.dev.js", () => require("next/dist/compiled/next-server/app-page.runtime.dev.js"));

module.exports = mod;
}}),
"[externals]/next/dist/server/app-render/work-unit-async-storage.external.js [external] (next/dist/server/app-render/work-unit-async-storage.external.js, cjs)": (function(__turbopack_context__) {

var { g: global, __dirname, m: module, e: exports } = __turbopack_context__;
{
const mod = __turbopack_context__.x("next/dist/server/app-render/work-unit-async-storage.external.js", () => require("next/dist/server/app-render/work-unit-async-storage.external.js"));

module.exports = mod;
}}),
"[externals]/next/dist/server/app-render/work-async-storage.external.js [external] (next/dist/server/app-render/work-async-storage.external.js, cjs)": (function(__turbopack_context__) {

var { g: global, __dirname, m: module, e: exports } = __turbopack_context__;
{
const mod = __turbopack_context__.x("next/dist/server/app-render/work-async-storage.external.js", () => require("next/dist/server/app-render/work-async-storage.external.js"));

module.exports = mod;
}}),
"[externals]/next/dist/server/app-render/after-task-async-storage.external.js [external] (next/dist/server/app-render/after-task-async-storage.external.js, cjs)": (function(__turbopack_context__) {

var { g: global, __dirname, m: module, e: exports } = __turbopack_context__;
{
const mod = __turbopack_context__.x("next/dist/server/app-render/after-task-async-storage.external.js", () => require("next/dist/server/app-render/after-task-async-storage.external.js"));

module.exports = mod;
}}),
"[externals]/firebase-admin [external] (firebase-admin, cjs)": (function(__turbopack_context__) {

var { g: global, __dirname, m: module, e: exports } = __turbopack_context__;
{
const mod = __turbopack_context__.x("firebase-admin", () => require("firebase-admin"));

module.exports = mod;
}}),
"[externals]/firebase-admin/firestore [external] (firebase-admin/firestore, esm_import)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, a: __turbopack_async_module__ } = __turbopack_context__;
__turbopack_async_module__(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {
const mod = await __turbopack_context__.y("firebase-admin/firestore");

__turbopack_context__.n(mod);
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, true);}),
"[project]/firebase-applet-config.json (json)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v(JSON.parse("{\"projectId\":\"dukaango-ogv4x\",\"appId\":\"1:455013821994:web:592eb96f5b8efa91e6dd53\",\"apiKey\":\"AIzaSyCxIYpFy2Eo8kQC1mc6jd6zFAFmtdqLYZ0\",\"authDomain\":\"dukaango-ogv4x.firebaseapp.com\",\"firestoreDatabaseId\":\"ai-studio-c0019750-8e27-493c-9b8f-15b61f241ef3\",\"storageBucket\":\"dukaango-ogv4x.firebasestorage.app\",\"messagingSenderId\":\"455013821994\",\"measurementId\":\"G-HDQ7C0G6EY\",\"oAuthClientId\":\"455013821994-kbm20net8edgian1t27gn84ueahhq9aq.apps.googleusercontent.com\",\"recaptchaSiteKey\":\"\"}"));}}),
"[project]/src/lib/firebase-admin.ts [app-route] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, a: __turbopack_async_module__ } = __turbopack_context__;
__turbopack_async_module__(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {
__turbopack_context__.s({
    "getPrimaryAdmin": (()=>getPrimaryAdmin),
    "getSecondaryAdmin": (()=>getSecondaryAdmin),
    "primaryAuth": (()=>primaryAuth),
    "primaryFirestore": (()=>primaryFirestore),
    "secondaryAuth": (()=>secondaryAuth),
    "secondaryFirestore": (()=>secondaryFirestore)
});
var __TURBOPACK__imported__module__$5b$externals$5d2f$firebase$2d$admin__$5b$external$5d$__$28$firebase$2d$admin$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/firebase-admin [external] (firebase-admin, cjs)");
var __TURBOPACK__imported__module__$5b$externals$5d2f$firebase$2d$admin$2f$firestore__$5b$external$5d$__$28$firebase$2d$admin$2f$firestore$2c$__esm_import$29$__ = __turbopack_context__.i("[externals]/firebase-admin/firestore [external] (firebase-admin/firestore, esm_import)");
var __TURBOPACK__imported__module__$5b$project$5d2f$firebase$2d$applet$2d$config$2e$json__$28$json$29$__ = __turbopack_context__.i("[project]/firebase-applet-config.json (json)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$externals$5d2f$firebase$2d$admin$2f$firestore__$5b$external$5d$__$28$firebase$2d$admin$2f$firestore$2c$__esm_import$29$__
]);
([__TURBOPACK__imported__module__$5b$externals$5d2f$firebase$2d$admin$2f$firestore__$5b$external$5d$__$28$firebase$2d$admin$2f$firestore$2c$__esm_import$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__);
;
;
;
/**
 * @fileOverview Secure multi-project Admin SDK initialization.
 * Initializes instances for both Project A and Project B on the server.
 */ function normalizePrivateKey(raw) {
    if (!raw) return null;
    let cleaned = raw.trim();
    if (cleaned.startsWith('"') && cleaned.endsWith('"') || cleaned.startsWith("'") && cleaned.endsWith("'")) {
        cleaned = cleaned.slice(1, -1).trim();
    }
    cleaned = cleaned.replace(/\\n/g, '\n').replace(/\r\n/g, '\n');
    if (!cleaned.includes('-----BEGIN') && cleaned.length > 32) {
        try {
            const decoded = Buffer.from(cleaned, 'base64').toString('utf8').trim();
            if (decoded.includes('-----BEGIN') && decoded.includes('-----END')) {
                cleaned = decoded.replace(/\r\n/g, '\n');
            }
        } catch  {
        // Ignore base64 decode errors and validate below
        }
    }
    if (cleaned.includes('-----BEGIN') && cleaned.includes('-----END')) {
        return cleaned;
    }
    return null;
}
function ensurePrimaryApp() {
    const existing = __TURBOPACK__imported__module__$5b$externals$5d2f$firebase$2d$admin__$5b$external$5d$__$28$firebase$2d$admin$2c$__cjs$29$__["apps"].find((app)=>app?.name === 'primary');
    if (existing) return existing;
    return (0, __TURBOPACK__imported__module__$5b$externals$5d2f$firebase$2d$admin__$5b$external$5d$__$28$firebase$2d$admin$2c$__cjs$29$__["initializeApp"])({
        projectId: ("TURBOPACK compile-time value", "dukaango-ogv4x") || __TURBOPACK__imported__module__$5b$project$5d2f$firebase$2d$applet$2d$config$2e$json__$28$json$29$__["default"].projectId
    }, 'primary');
}
function ensureSecondaryApp() {
    const existing = __TURBOPACK__imported__module__$5b$externals$5d2f$firebase$2d$admin__$5b$external$5d$__$28$firebase$2d$admin$2c$__cjs$29$__["apps"].find((app)=>app?.name === 'secondary');
    if (existing) return existing;
    const projectId = process.env.SECOND_FIREBASE_PROJECT_ID?.trim();
    const clientEmail = process.env.SECOND_FIREBASE_CLIENT_EMAIL?.trim();
    const privateKey = normalizePrivateKey(process.env.SECOND_FIREBASE_PRIVATE_KEY);
    if (!projectId) {
        return null;
    }
    if (!clientEmail || !privateKey) {
        console.warn('Admin Node: Secondary Firebase credentials are incomplete or not a valid PEM private key. Falling back to primary project.');
        return null;
    }
    try {
        return (0, __TURBOPACK__imported__module__$5b$externals$5d2f$firebase$2d$admin__$5b$external$5d$__$28$firebase$2d$admin$2c$__cjs$29$__["initializeApp"])({
            credential: __TURBOPACK__imported__module__$5b$externals$5d2f$firebase$2d$admin__$5b$external$5d$__$28$firebase$2d$admin$2c$__cjs$29$__["credential"].cert({
                projectId,
                clientEmail,
                privateKey
            }),
            databaseURL: `https://${projectId}.firebaseio.com`,
            storageBucket: process.env.SECOND_FIREBASE_STORAGE_BUCKET
        }, 'secondary');
    } catch (error) {
        console.error('Admin Node: Secondary Init Fault:', error);
        return null;
    }
}
const getPrimaryAdmin = ()=>ensurePrimaryApp();
const getSecondaryAdmin = ()=>ensureSecondaryApp() ?? ensurePrimaryApp();
const primaryFirestore = ()=>{
    const app = getPrimaryAdmin();
    const databaseId = __TURBOPACK__imported__module__$5b$project$5d2f$firebase$2d$applet$2d$config$2e$json__$28$json$29$__["default"].firestoreDatabaseId;
    return databaseId && databaseId !== '(default)' ? (0, __TURBOPACK__imported__module__$5b$externals$5d2f$firebase$2d$admin$2f$firestore__$5b$external$5d$__$28$firebase$2d$admin$2f$firestore$2c$__esm_import$29$__["getFirestore"])(app, databaseId) : (0, __TURBOPACK__imported__module__$5b$externals$5d2f$firebase$2d$admin$2f$firestore__$5b$external$5d$__$28$firebase$2d$admin$2f$firestore$2c$__esm_import$29$__["getFirestore"])(app);
};
const secondaryFirestore = ()=>(0, __TURBOPACK__imported__module__$5b$externals$5d2f$firebase$2d$admin$2f$firestore__$5b$external$5d$__$28$firebase$2d$admin$2f$firestore$2c$__esm_import$29$__["getFirestore"])(getSecondaryAdmin());
const primaryAuth = ()=>getPrimaryAdmin().auth();
const secondaryAuth = ()=>getSecondaryAdmin().auth();
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),
"[project]/src/lib/rbac.ts [app-route] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.s({
    "ADMIN_EMAILS": (()=>ADMIN_EMAILS),
    "SUPER_ADMIN_EMAILS": (()=>SUPER_ADMIN_EMAILS),
    "getRoleDisplayLabel": (()=>getRoleDisplayLabel),
    "isAdminEmail": (()=>isAdminEmail),
    "isAdminRole": (()=>isAdminRole),
    "isSuperAdminEmail": (()=>isSuperAdminEmail),
    "resolveAuthoritativeRole": (()=>resolveAuthoritativeRole)
});
const SUPER_ADMIN_EMAILS = [
    'pramodtattooart@gmail.com'
];
const ADMIN_EMAILS = [
    'pramodtattooart@gmail.com',
    'admin@jobconnect.pro'
];
function isSuperAdminEmail(email) {
    if (!email) return false;
    return SUPER_ADMIN_EMAILS.includes(email.trim().toLowerCase());
}
function isAdminEmail(email) {
    if (!email) return false;
    return ADMIN_EMAILS.includes(email.trim().toLowerCase());
}
function isAdminRole(role) {
    const r = String(role || '').toLowerCase();
    return r === 'super_admin' || r === 'admin';
}
function resolveAuthoritativeRole(params) {
    const email = (params.email || '').trim().toLowerCase();
    if (isSuperAdminEmail(email)) return 'super_admin';
    if (isAdminEmail(email) || params.hasAdminClaim) return 'admin';
    // Non-admins can NEVER self-escalate via storedRole
    const stored = String(params.storedRole || '').toLowerCase();
    if (stored === 'vendor') return 'vendor';
    if (stored === 'user') return 'user';
    return 'agent';
}
function getRoleDisplayLabel(role) {
    switch(String(role || '').toLowerCase()){
        case 'super_admin':
            return 'Super Admin';
        case 'admin':
            return 'Admin';
        case 'vendor':
            return 'Vendor';
        case 'user':
            return 'User';
        default:
            return 'Agent';
    }
}
}}),
"[project]/src/lib/server-auth.ts [app-route] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, a: __turbopack_async_module__ } = __turbopack_context__;
__turbopack_async_module__(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {
__turbopack_context__.s({
    "verifyServerRequestAuth": (()=>verifyServerRequestAuth)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$firebase$2d$admin$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/firebase-admin.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$rbac$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/rbac.ts [app-route] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$firebase$2d$admin$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__
]);
([__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$firebase$2d$admin$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__);
;
;
async function verifyServerRequestAuth(request, options) {
    const authHeader = request.headers.get('authorization') || request.headers.get('Authorization') || '';
    if (!authHeader.startsWith('Bearer ')) {
        return {
            ok: false,
            status: 401,
            error: 'Authentication token required.'
        };
    }
    const token = authHeader.slice(7).trim();
    if (!token) {
        return {
            ok: false,
            status: 401,
            error: 'Empty authentication token.'
        };
    }
    try {
        const decoded = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$firebase$2d$admin$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["primaryAuth"])().verifyIdToken(token);
        const email = (decoded.email || '').trim().toLowerCase();
        const hasAdminClaim = Boolean(decoded.admin === true || decoded.role === 'admin' || decoded.role === 'super_admin');
        const role = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$rbac$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["resolveAuthoritativeRole"])({
            email,
            hasAdminClaim
        });
        const adminAllowed = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$rbac$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["isAdminRole"])(role);
        if (options?.requireAdmin && !adminAllowed) {
            return {
                ok: false,
                status: 403,
                error: 'Access Denied: Only authorized Admin or Super Admin accounts can access this endpoint.'
            };
        }
        return {
            ok: true,
            uid: decoded.uid,
            email,
            role,
            isAdmin: adminAllowed
        };
    } catch (err) {
        const expired = err?.code === 'auth/id-token-expired';
        return {
            ok: false,
            status: 401,
            error: expired ? 'Session expired. Please sign in again.' : 'Invalid authentication session.'
        };
    }
}
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),
"[project]/src/app/api/project-b/status/route.ts [app-route] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, a: __turbopack_async_module__ } = __turbopack_context__;
__turbopack_async_module__(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {
__turbopack_context__.s({
    "GET": (()=>GET)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$firebase$2d$admin$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/firebase-admin.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$server$2d$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/server-auth.ts [app-route] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$firebase$2d$admin$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$server$2d$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__
]);
([__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$firebase$2d$admin$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$server$2d$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__);
;
;
;
async function GET(request) {
    try {
        const authResult = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$server$2d$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["verifyServerRequestAuth"])(request, {
            requireAdmin: true
        });
        if (!authResult.ok) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                success: false,
                error: authResult.error
            }, {
                status: authResult.status
            });
        }
        const secondaryDb = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$firebase$2d$admin$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getSecondaryAdmin"])().firestore();
        const systemSnap = await secondaryDb.collection('system').doc('status').get();
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            success: true,
            bridge: 'Active',
            linkedAdmin: authResult.uid,
            role: authResult.role,
            projectBStatus: 'Connected',
            data: systemSnap.exists ? systemSnap.data() : {
                message: 'Node online, no specific data found.'
            }
        });
    } catch (error) {
        console.error('Bridge Fault:', error);
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            success: false,
            error: 'Bridge connection check failed.'
        }, {
            status: 500
        });
    }
}
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),

};

//# sourceMappingURL=%5Broot%20of%20the%20server%5D__d3c2bb18._.js.map