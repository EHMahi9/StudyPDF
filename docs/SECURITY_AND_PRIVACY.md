# StudyPDF — Security, Privacy & Data Protection Specification

> **DOCUMENT STATUS: DRAFT — FOR REVIEW — NOT APPROVED FOR IMPLEMENTATION**  
> **Document Version:** 0.1.1-DRAFT (Corrective Review)  
> **Authoring Date:** October 17, 2026  
> **Security Baseline:** Local-First Air-Gapped Operation / Zero-Knowledge Architecture  
> **Project Root:** `D:\Code\Node\study-pdf`  

---

## 1. Core Privacy Pillars & Non-Negotiable Boundaries

Students and researchers regularly paste proprietary research notes, sensitive academic inquiries, and personal learning prompts into conversational AI tools. StudyPDF is engineered from the ground up as a **zero-surveillance, offline-first student utility**.

The following nine privacy rules are permanent, mandatory architectural constraints:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                      STUDYPDF PRIVACY & SECURITY PILLARS                    │
├─────────────────────────────────────────────────────────────────────────────┤
│ 1. 🛑 NO BACKGROUND CLIPBOARD POLLING: Clipboard access occurs ONLY when     │
│    the user explicitly triggers a capture hotkey or clicks "Paste".         │
│ 2. 🛑 NO AUTOMATIC CLOUD TRANSMISSION: Zero bytes of user text or documents │
│    are ever transmitted over a network.                                     │
│ 3. 🛑 NO MANDATORY ACCOUNTS: No login, OAuth, email, or user tracking.      │
│ 4. 🛑 NO SILENT URL SCRAPING: Link-only shares are never scraped in the      │
│    background; login credentials and cookies are never stored.              │
│ 5. 🛡️ STRICT HTML SANITIZATION: All incoming Markdown is sanitized via      │
│    DOMPurify with script, iframe, and object execution strictly blocked.    │
│ 6. 🛡️ SAFE FILE ATTACHMENTS: Executable binaries are blocked; path          │
│    traversal is rejected; attachments are sandboxed in app-private storage. │
│ 7. 🛡️ SECURE DIAGNOSTIC LOGS: Error logs NEVER contain user prompt or note  │
│    text. PII and content strings are strictly redacted before output.       │
│ 8. 🛡️ COMPLETE LOCAL DATA PURGE: "Clear All Local Data" performs standard   │
│    application-level unlinking & deletion of StudyPDF databases and caches. │
│    Forensic or cryptographic hardware sanitization is not claimed.          │
│ 9. 🛡️ OFFLINE-FIRST ARCHITECTURE: Core functionality operates on            │
│    network-disabled air-gapped devices once native or web assets are loaded.│
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Clipboard Access Security Model

### 2.1 The Threat of Clipboard Surveillance
Operating systems allow desktop applications with elevated window permissions to poll or listen to the system clipboard continuously. Malicious or poorly designed utilities frequently inspect every copy event, exposing student passwords, private messages, and financial data.

### 2.2 StudyPDF Explicit-Trigger Enforcement
1. **Desktop Global Shortcut (Proposed Default: `Ctrl+Shift+S`):**
   - The desktop background listener registers **only** for the user-configured key combination (default: `Ctrl+Shift+S`) via `@tauri-apps/plugin-global-shortcut`.
   - The application shall **never** register continuous clipboard event listeners (e.g. `WM_CLIPBOARDUPDATE` on Windows or `NSPasteboard` polling on macOS).
   - Clipboard text is read **strictly at the moment** the user presses the configured shortcut.
   - If the Quick Capture palette is dismissed without saving, the in-memory clipboard text buffer is immediately dereferenced and overwritten with null.
2. **Mobile (Android / iOS):**
   - On Android and iOS, clipboard reading is strictly user-initiated via an explicit tap on the "Paste from Clipboard" button.
   - Background clipboard reading is prohibited by the OS and by application design.

---

## 3. Inbound Content Sanitization & XSS Mitigation

### 3.1 DOMPurify Sanitization Protocol for Markdown & KaTeX
All inbound Markdown text (whether received via Share Sheet, selection context, shortcut, or manual paste) is parsed through a strict multi-layer sanitization pipeline. To preserve KaTeX formula layout without exposing the application to XSS or unsafe CSS:

1. **Profile Activation & Extension:** Enables standard HTML, MathML, and SVG parsing profiles via `USE_PROFILES: { html: true, mathMl: true, svg: true }`. Note: DOMPurify documentation mandates that `ALLOWED_TAGS` must not be combined with `USE_PROFILES`; instead, supplemental application tags and attributes are declared using `ADD_TAGS` and `ADD_ATTR`.
2. **Style Sanitization via Official DOMPurify Hook:** Because DOMPurify does **not** possess an `ALLOWED_STYLE_PROPERTIES` configuration option, style attribute safety is enforced using the official `uponSanitizeAttribute` hook API. When inspecting a `style` attribute, the hook parses CSS declarations, enforces a strict allowlist of safe layout properties required by KaTeX, and strips any values containing `url(`, `expression(`, `@import`, `-moz-binding`, or invalid characters.
3. **Exclusion of `position` and `top`:** CSS properties `position`, `top`, `bottom`, `left`, `right`, and `z-index` are strictly excluded from the inline style allowlist. KaTeX's inline rendering relies on `vertical-align`, `display: inline-block`, `margin-left/right`, and `border-bottom-width` (its positioning classes are handled via external stylesheet `katex.min.css`). Stripping `position` and `top` ensures that full-screen overlays (e.g. `position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;`) are reliably and demonstrably rejected.
4. **Link Hardening Hook:** The `afterSanitizeAttributes` hook enforces `rel="noopener noreferrer"` and `target="_blank"` on all anchor tags.

> [!IMPORTANT]
> **Sanitizer Verification Status:** The 53 passing automated unit tests (`npm test -- --run`) in `src/` validate only the existing web baseline sanitizer configuration. This revised `uponSanitizeAttribute` hook, strict CSS property restriction, and profile configuration represents a planned specification / unverified prototype and has not yet been executed or validated in the production codebase.

```typescript
import DOMPurify from 'dompurify';

// Strict allowlist of safe CSS layout properties demonstrably required for inline KaTeX layout
export const SAFE_KATEX_CSS_PROPERTIES = new Set<string>([
  'vertical-align',
  'width',
  'height',
  'min-width',
  'max-width',
  'margin-left',
  'margin-right',
  'border-top-width',
  'border-bottom-width',
  'display',
]);

let isPurifyConfigured = false;

/**
 * Explicitly initializes and registers DOMPurify security hooks.
 * Must be invoked prior to executing any sanitization calls.
 */
export function configureDomPurify(purify: typeof DOMPurify): void {
  if (isPurifyConfigured) return;

  // Hook 1: Enforce strict CSS style property filtering on inline style attributes
  purify.addHook('uponSanitizeAttribute', (node, data) => {
    if (data.attrName === 'style') {
      const rawStyle = data.attrValue || '';
      // Reject dangerous CSS constructs immediately
      if (/url\(|expression\(|@import|-moz-binding|javascript:/i.test(rawStyle)) {
        data.attrValue = '';
        return;
      }

      // Parse individual CSS declarations
      const declarations = rawStyle.split(';').map(d => d.trim()).filter(Boolean);
      const safeDeclarations: string[] = [];

      for (const decl of declarations) {
        const colonIdx = decl.indexOf(':');
        if (colonIdx === -1) continue;
        const prop = decl.substring(0, colonIdx).trim().toLowerCase();
        const val = decl.substring(colonIdx + 1).trim();

        // Verify property is in the safe KaTeX layout allowlist (position and top are excluded)
        if (SAFE_KATEX_CSS_PROPERTIES.has(prop)) {
          // Verify value contains only safe characters (dimensions, numbers, standard keywords)
          if (/^[a-zA-Z0-9.,%#\s\-()]+$/.test(val) && !/url|expression|javascript/i.test(val)) {
            safeDeclarations.push(`${prop}: ${val}`);
          }
        }
      }

      data.attrValue = safeDeclarations.join('; ');
    }
  });

  // Hook 2: Hardened outbound links
  purify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'A') {
      node.setAttribute('target', '_blank');
      node.setAttribute('rel', 'noopener noreferrer');
    }
  });

  isPurifyConfigured = true;
}

export function sanitizeHtml(rawHtml: string): string {
  // Ensure hooks are explicitly registered on the DOMPurify instance before use
  configureDomPurify(DOMPurify);

  return DOMPurify.sanitize(rawHtml, {
    USE_PROFILES: { html: true, mathMl: true, svg: true },
    ADD_TAGS: ['task-list-item', 'annotation', 'semantics'],
    ADD_ATTR: ['target', 'rel', 'style', 'open'],
    ALLOWED_URI_REGEXP: /^(?:(?:(?:f|ht)tps?|mailto):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i,
    FORBID_TAGS: ['script', 'iframe', 'frame', 'object', 'embed', 'form', 'link'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur']
  });
}
```

### 3.2 Hyperlink Security
1. All generated anchor tags (`<a>`) MUST automatically receive:
   ```html
   rel="noopener noreferrer" target="_blank"
   ```
2. Protocols starting with `javascript:`, `vbscript:`, or `data:text/html` are permanently stripped by the normalizer.

---

## 4. Attachment Security, Backups & Path Traversal Prevention

### 4.1 Blocked File Extensions & Content Verification
When accepting attachments or local imports, StudyPDF enforces the same allowlist as `CROSS_PLATFORM_SRS.md` FR-CAP-007. Supported extensions are `.md`, `.txt`, `.pdf`, `.png`, `.jpg`/`.jpeg`, and `.webp`; permitted MIME types are `text/plain`, `text/markdown`, `application/pdf`, `image/png`, `image/jpeg`, and `image/webp`. Executable scripts, binaries, and installer packages are permanently rejected:

```typescript
const BLOCKED_EXTENSIONS = new Set([
  'exe', 'bat', 'cmd', 'sh', 'bash', 'vbs', 'ps1', 'msi',
  'apk', 'ipa', 'deb', 'rpm', 'jar', 'app', 'com', 'scr',
  'php', 'py', 'rb', 'pl', 'js', 'mjs', 'ts'
]);

const ALLOWED_MIME_TYPES = new Set([
  'text/plain',
  'text/markdown',
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp'
]);
```

### 4.2 Path Traversal & Sandbox Isolation
1. **Path Sanitization:** When saving attachments, incoming filenames are stripped of directory traversal sequences (`../`, `..\`, `/`, `\`). Filenames are assigned an immutable UUID:
   $$\text{Storage Path} = \text{AppPrivateDir} + \text{"/attachments/"} + \text{UUID} + \text{"."} + \text{Ext}$$
2. **Android `content://` URI Safety:** Android share intents deliver media via scoped `content://` URIs. StudyPDF opens an input stream using `ContentResolver.openInputStream(uri)`, reads the byte payload into memory with a 25 MB ceiling, copies the bytes into the application's private internal storage (`context.filesDir`), and closes the stream.
3. **iOS App Group Isolation:** Files shared via the iOS Share Extension are copied directly into the shared App Group container (`FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: "group.com.studypdf.app")`). *Note:* `group.com.studypdf.app` is an illustrative App Group identifier requiring an active paid Apple Developer Program enrollment and custom provisioning profile entitlements. Permissions on this container are restricted exclusively to the host app bundle ID and extension bundle ID.

### 4.3 Backup Archive Security Validation & Unencrypted Warning
1. **Unencrypted Archive Warning:** Exported `.studypdf` archives are unencrypted ZIP containers containing plain JSON and attachments. Users must be explicitly warned in the export dialog to store archives only on encrypted media or trusted cloud storage.
2. **Zip Slip Protection:** The archive extraction pipeline MUST validate all paths before unpacking. Any archive member containing `..`, absolute paths, leading slashes, or resolving outside the target staging directory is rejected immediately.
3. **Zip Bomb Defense:** The unpacker verifies that total uncompressed byte size does not exceed a 10:1 ratio relative to archive size, with a strict ceiling of 500 MB.

---

## 5. Diagnostic Logging: Privacy by Design & Safe Field Allowlist

### 5.1 Prevention at Ingestion vs. Reactive Regex Scrubbing
Attempting to sanitize diagnostic logs using reactive regular expressions (e.g. searching for `sourceText=.*` after text has entered log arguments) is fragile, error-prone, and violates privacy-by-design principles. User text, notes, prompt contents, URLs, and file paths MUST NEVER be passed as arguments to logger functions in the first place.

### 5.2 Strict Allowlist of Safe Diagnostic Fields
Application loggers accept ONLY structured diagnostic event objects adhering to an immutable, strongly-typed allowlist. Freeform string interpolation (e.g. `logger.info("Captured: " + text)`) is strictly prohibited by architectural policy and enforced by linter rules.

> [!IMPORTANT]
> **Canary Verification Status:** The synthetic secret canary verification test suite (`TC-SEC-02`) remains a **planned test specification**. It has not yet been executed in a compiled cross-platform build and will be verified when native mobile and desktop test harnesses are assembled.

```typescript
/**
 * Closed union of permissible diagnostic error codes.
 * Freeform error strings are strictly prohibited.
 */
export type DiagnosticErrorCode =
  | 'STORAGE_QUOTA_EXCEEDED'
  | 'STORAGE_UNAVAILABLE'
  | 'DATABASE_LOCKED'
  | 'TRANSACTION_ABORTED'
  | 'CORRUPT_ARCHIVE'
  | 'UNSUPPORTED_MIME_TYPE'
  | 'PAYLOAD_TOO_LARGE'
  | 'PARSER_SYNTAX_ERROR'
  | 'RENDER_TIMEOUT'
  | 'PDF_EXPORT_FAILED'
  | 'NETWORK_UNAVAILABLE_OFFLINE';

/**
 * Closed union of permissible diagnostic error classes.
 */
export type DiagnosticErrorClass =
  | 'QuotaExceededError'
  | 'SecurityError'
  | 'TypeError'
  | 'RangeError'
  | 'SyntaxError'
  | 'AbortError'
  | 'TimeoutError'
  | 'SqliteError'
  | 'StorageError'
  | 'UnknownError';

export type DiagnosticEventName =
  | 'app_init'
  | 'capture_received'
  | 'triage_transition'
  | 'editor_render'
  | 'export_started'
  | 'export_completed'
  | 'export_failed'
  | 'storage_purge_executed'
  | 'backup_export_created'
  | 'backup_import_completed';

export interface DiagnosticLogEvent {
  readonly timestamp: number;
  readonly level: 'debug' | 'info' | 'warn' | 'error';
  readonly event: DiagnosticEventName;
  readonly platform: 'windows' | 'android' | 'ios' | 'web';
  readonly route?: 'mobile_share_target' | 'mobile_text_selection' | 'desktop_global_shortcut' | 'manual_paste';
  readonly category?: 'full_text' | 'link_only' | 'selected_text' | 'attachment_only';
  readonly metrics?: {
    readonly charCount?: number;
    readonly wordCount?: number;
    readonly byteSize?: number;
    readonly durationMs?: number;
    readonly documentCount?: number;
  };
  readonly errorDetails?: {
    readonly errorCode: DiagnosticErrorCode;
    readonly errorClass: DiagnosticErrorClass;
  };
}

const PERMITTED_LEVELS = new Set(['debug', 'info', 'warn', 'error']);
const PERMITTED_EVENTS = new Set<DiagnosticEventName>([
  'app_init', 'capture_received', 'triage_transition', 'editor_render',
  'export_started', 'export_completed', 'export_failed', 'storage_purge_executed',
  'backup_export_created', 'backup_import_completed'
]);
const PERMITTED_PLATFORMS = new Set(['windows', 'android', 'ios', 'web']);
const PERMITTED_ROUTES = new Set(['mobile_share_target', 'mobile_text_selection', 'desktop_global_shortcut', 'manual_paste', 'file_import']);
const PERMITTED_CATEGORIES = new Set(['full_text', 'link_only', 'selected_text', 'attachment_only']);
const PERMITTED_ERROR_CODES = new Set<DiagnosticErrorCode>([
  'STORAGE_QUOTA_EXCEEDED', 'STORAGE_UNAVAILABLE', 'DATABASE_LOCKED', 'TRANSACTION_ABORTED',
  'CORRUPT_ARCHIVE', 'UNSUPPORTED_MIME_TYPE', 'PAYLOAD_TOO_LARGE', 'PARSER_SYNTAX_ERROR',
  'RENDER_TIMEOUT', 'PDF_EXPORT_FAILED', 'NETWORK_UNAVAILABLE_OFFLINE'
]);
const PERMITTED_ERROR_CLASSES = new Set<DiagnosticErrorClass>([
  'QuotaExceededError', 'SecurityError', 'TypeError', 'RangeError', 'SyntaxError',
  'AbortError', 'TimeoutError', 'SqliteError', 'StorageError', 'UnknownError'
]);

export class SafeDiagnosticLogger {
  private static events: DiagnosticLogEvent[] = [];

  /**
   * Ingests a diagnostic event. Performs strict runtime validation and constructs
   * a fresh, sanitized object copying ONLY approved fields.
   */
  public static log(rawEvent: unknown): void {
    if (!rawEvent || typeof rawEvent !== 'object') return;
    const evt = rawEvent as Record<string, any>;

    // Validate essential enum fields
    if (!PERMITTED_LEVELS.has(evt.level) || !PERMITTED_EVENTS.has(evt.event)) {
      return;
    }

    // Construct fresh object with exclusively approved allowlist fields
    const sanitizedEvent: DiagnosticLogEvent = {
      timestamp: typeof evt.timestamp === 'number' ? evt.timestamp : Date.now(),
      level: evt.level,
      event: evt.event,
      platform: PERMITTED_PLATFORMS.has(evt.platform) ? evt.platform : 'web',
      ...(evt.route && PERMITTED_ROUTES.has(evt.route) ? { route: evt.route } : {}),
      ...(evt.category && PERMITTED_CATEGORIES.has(evt.category) ? { category: evt.category } : {}),
      ...(evt.metrics && typeof evt.metrics === 'object' ? {
        metrics: {
          ...(typeof evt.metrics.charCount === 'number' ? { charCount: evt.metrics.charCount } : {}),
          ...(typeof evt.metrics.wordCount === 'number' ? { wordCount: evt.metrics.wordCount } : {}),
          ...(typeof evt.metrics.byteSize === 'number' ? { byteSize: evt.metrics.byteSize } : {}),
          ...(typeof evt.metrics.durationMs === 'number' ? { durationMs: evt.metrics.durationMs } : {}),
          ...(typeof evt.metrics.documentCount === 'number' ? { documentCount: evt.metrics.documentCount } : {}),
        }
      } : {}),
      ...(evt.errorDetails && typeof evt.errorDetails === 'object' &&
          PERMITTED_ERROR_CODES.has(evt.errorDetails.errorCode) &&
          PERMITTED_ERROR_CLASSES.has(evt.errorDetails.errorClass) ? {
        errorDetails: {
          errorCode: evt.errorDetails.errorCode,
          errorClass: evt.errorDetails.errorClass
        }
      } : {})
    };

    if (process.env.NODE_ENV !== 'production') {
      console.log(`[StudyPDF:${sanitizedEvent.level.toUpperCase()}] ${sanitizedEvent.event}`, {
        platform: sanitizedEvent.platform,
        route: sanitizedEvent.route,
        metrics: sanitizedEvent.metrics,
        error: sanitizedEvent.errorDetails?.errorCode
      });
    }

    this.events.push(sanitizedEvent);
  }

  public static getEvents(): readonly DiagnosticLogEvent[] {
    return this.events;
  }

  public static clear(): void {
    this.events = [];
  }
}
```

### 5.3 Production Build Stripping
In release builds, all `console.log` and `console.debug` statements are completely stripped from production binaries using Vite `esbuild.drop: ['console', 'debugger']`. Diagnostic event collection is restricted to ephemeral in-memory debugging sessions with zero persistent logging to disk.

---

## 6. Data Purge & Scoped Storage Hygiene

### 6.1 "Clear All Local Data" Action (`FR-INB-004`)
The application includes a prominent, accessible purge action in Settings:
1. When triggered, the system requires secondary confirmation via a modal dialog: *"This will permanently delete all saved documents, collections, and attachments from this device. This action cannot be undone."*
2. Upon confirmation, the application executes standard application-level deletion:
   - **Web Platform:** Deletes the `StudyPDF_DB` IndexedDB database via `indexedDB.deleteDatabase('StudyPDF_DB')`, and removes strictly StudyPDF-owned keys (`studypdf_*`) from `localStorage` and `sessionStorage`. It MUST NOT invoke `localStorage.clear()` or `sessionStorage.clear()`, preserving unrelated origin data in shared environments.
   - **Native Mobile & Desktop:** Closes SQLite connections, deletes `studypdf.db`, unlinks all files in the `/attachments` directory, and clears application-owned cache folders.
3. **Data Sanitization Boundary:** Data deletion is standard application-level unlinking and database removal; cryptographic or forensic overwriting of storage sectors is not claimed.
4. The UI immediately resets to the pristine initial state without requiring a page reload.

### 6.2 OS Uninstallation Behavior
- **Android:** Uninstalling StudyPDF triggers the OS to delete `context.filesDir`, purging all SQLite databases and attachments cleanly.
- **iOS:** Uninstalling the host app deletes the main sandbox. App Group shared containers are removed by the OS when all apps belonging to the App Group are uninstalled.
- **Windows (NSIS):** The uninstaller script includes an explicit checkbox: *"Remove local study notes and database"*, ensuring clean removal of `AppData/Local/com.studypdf.app`.

---

## 7. Security Acceptance Criteria (Open Review Checklist)

- [ ] Background clipboard polling is strictly prohibited; hotkey and paste access is strictly user-initiated.
- [ ] Zero outbound HTTP/WebSocket network calls occur during capture, triage, and export.
- [ ] DOMPurify sanitization strictly enforced on Markdown inputs, preserving KaTeX MathML tags and layout styles while blocking script/iframe execution.
- [ ] Executable attachments permanently blocked by extension and MIME whitelisting.
- [ ] Path traversal sequences (`../`) rejected with UUID-based sandbox isolation; ZIP archives protected against Zip Slip and Zip Bombs.
- [ ] Diagnostic logging strictly adheres to the `DiagnosticLogEvent` allowlist schema, completely excluding user text, prompt contents, and file paths by design rather than relying on reactive redaction.
- [ ] "Clear All Local Data" purges StudyPDF databases and attachments with scoped web key deletion.
- [ ] Core functionality operates on network-disabled air-gapped devices once loaded.
