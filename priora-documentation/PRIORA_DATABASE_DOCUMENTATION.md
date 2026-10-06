# Priora Database Architecture & Entity Dictionary

## 1. Database Overview & Architectural Role

Priora implements a **Hybrid AI Cache Architecture** using **Neon Serverless PostgreSQL** managed via **Prisma ORM v7** (`@prisma/adapter-pg` with `pg.Pool`).

### 1.1 Architectural Philosophy: Gmail as Source of Truth
In Priora, the remote Gmail server is always the ultimate **Source of Truth** for email storage, state, and identity. The local PostgreSQL database does **not** attempt to replicate an entire email archive. Instead, it serves as a high-performance **Local AI Synthesis & Vector Cache Layer**:
1. **Working Dataset Window:** Maintains an active 15-day rolling working dataset of active communication threads.
2. **Text-Only Ingestion:** Stores sanitized plain-text message bodies (`bodyText` / `bodyTextEncrypted`). **Zero raw binary attachments** and **zero raw HTML payloads** are persisted, guaranteeing enterprise data privacy and minimizing database bloat.
3. **Structured Intelligence Persistence:** Persists LLM extraction artifacts—such as urgency scores, executive briefs, commitments, deadlines, and recommended actions—preventing repetitive, expensive API calls to AI inference providers.
4. **Asynchronous Dispatch & Automation Queue:** Stores scheduled outbox dispatches with row-level concurrency locks and persists automated rule configurations and audit logs.

### 1.2 Connection Pooling & Engine Configuration
- **Database Engine:** PostgreSQL (Neon Serverless)
- **Client Driver:** `@prisma/adapter-pg` version `^7.9.1` utilizing Node.js `pg` driver (`^8.22.0`)
- **Connection Normalization:** Configured in `src/lib/prisma.ts` with automatic parameter rewriting to inject `uselibpqcompat=true` when `sslmode=require` is present, ensuring seamless SSL negotiation with Neon's connection pooler.
- **Pool Sizing:** Maximum 20 client connections, 30,000ms idle timeout, and 20,000ms connection timeout.

---

## 2. Entity Relationship Diagram (ERD)

The following Mermaid diagram represents the complete, verified relational schema defined in `prisma/schema.prisma`.

```mermaid
erDiagram
    User ||--o{ Session : "authenticates"
    User ||--o{ Account : "owns OAuth accounts"
    User ||--o{ GmailAccount : "connects"
    User ||--o{ SyncState : "tracks health"
    User ||--o{ ScheduledEmail : "schedules"
    User ||--o{ AutomationRule : "configures"
    User ||--o{ AutomationLog : "audits"

    GmailAccount ||--o| SyncState : "maintains"
    GmailAccount ||--o{ Thread : "aggregates"
    GmailAccount ||--o{ Email : "ingests"
    GmailAccount ||--o{ Label : "categorizes"
    GmailAccount ||--o{ ScheduledEmail : "routes outbox"

    Thread ||--o{ Email : "contains"
    Thread ||--o{ LabelOnThread : "tagged with"
    Label ||--o{ LabelOnThread : "applied to"

    AutomationRule ||--o{ AutomationLog : "triggers"

    User {
        string id PK
        string email UK
        string name
        boolean emailVerified
        string image
        string avatarUrl
        datetime createdAt
        datetime updatedAt
    }

    Session {
        string id PK
        string token UK
        string userId FK
        datetime expiresAt
        string ipAddress
        string userAgent
        datetime createdAt
        datetime updatedAt
    }

    Account {
        string id PK
        string accountId
        string providerId
        string userId FK
        string accessToken
        string refreshToken
        string idToken
        datetime accessTokenExpiresAt
        datetime refreshTokenExpiresAt
        string scope
        string password
        string issuer
        datetime createdAt
        datetime updatedAt
    }

    Verification {
        string id PK
        string identifier
        string value
        datetime expiresAt
        datetime createdAt
        datetime updatedAt
    }

    GmailAccount {
        string id PK
        string userId FK
        string email
        string historyId
        datetime lastSyncedAt
        datetime createdAt
        datetime updatedAt
    }

    SyncState {
        string id PK
        string accountId FK "Unique"
        string userId FK
        string lastHistoryId
        datetime lastSyncedAt
        string status
        string errorMessage
        int totalThreadsSynced
        datetime createdAt
        datetime updatedAt
    }

    Thread {
        string id PK
        string gmailThreadId
        string accountId FK
        string subject
        string snippet
        boolean isUnread
        boolean isArchived
        boolean isSnoozed
        datetime snoozedUntil
        datetime lastMessageAt
        datetime internalDate
        string priority
        string category
        string aiSummary
        string executiveBrief
        string keyDecisionRequired
        int urgencyScore
        int importanceScore
        boolean actionRequired
        string suggestedReply
        json keyInformation
        json aiInsights
        json recommendedAction
        string embedding
        datetime analyzedAt
        int aiVersion
        datetime createdAt
        datetime updatedAt
    }

    Email {
        string id PK
        string gmailId
        string gmailThreadId
        string threadId FK
        string accountId FK
        string subject
        string fromEmail
        string fromName
        string toEmail
        string toName
        json ccEmails
        string snippet
        string bodyText
        datetime internalDate
        boolean isUnread
        boolean hasAttachments
        json attachmentMeta
        string embedding
        datetime createdAt
        datetime updatedAt
    }

    Label {
        string id PK
        string gmailLabelId
        string accountId FK
        string name
        string type
        datetime createdAt
        datetime updatedAt
    }

    LabelOnThread {
        string threadId FK, PK
        string labelId FK, PK
        datetime createdAt
    }

    ScheduledEmail {
        string id PK
        string userId FK
        string accountId FK
        string threadId
        json toEmails
        json toNames
        json ccEmails
        json bccEmails
        string subject
        string bodyTextEncrypted
        datetime scheduledAt
        string userTimezone
        string userFormattedTime
        string status
        string idempotencyKey
        string lockWorkerId
        datetime lockAcquiredAt
        int attempts
        int maxAttempts
        datetime lastAttemptAt
        string lastErrorMessage
        string sentGmailMessageId
        string sentGmailThreadId
        datetime sentAt
        datetime cancelledAt
        datetime createdAt
        datetime updatedAt
    }

    AutomationRule {
        string id PK
        string userId FK
        string name
        string description
        boolean isActive
        int priorityOrder
        json conditions
        json actions
        int totalTriggered
        datetime lastTriggeredAt
        datetime createdAt
        datetime updatedAt
    }

    AutomationLog {
        string id PK
        string userId FK
        string ruleId FK
        string threadId
        string emailSubject
        string senderEmail
        string actionExecuted
        string status
        json diagnostics
        datetime createdAt
    }
```

---

## 3. Comprehensive Entity Dictionary

### 3.1 Model: `User`
- **Purpose:** Primary executive user identity. Manages account profile and anchors all sessions, connected Gmail inboxes, rules, and scheduled tasks.
- **Source File:** `prisma/schema.prisma#L13-L30`
- **Fields:**
  | Field Name | Type | Modifiers / Constraints | Description |
  | :--- | :--- | :--- | :--- |
  | `id` | `String` | `@id @default(cuid())` | Unique user identifier. |
  | `email` | `String` | `@unique` | Primary email address. |
  | `name` | `String?` | Optional | User's full name. |
  | `emailVerified` | `Boolean` | `@default(false)` | Flag indicating if email has been verified. |
  | `image` | `String?` | Optional | Profile avatar image URL. |
  | `avatarUrl` | `String?` | Optional | Secondary avatar URL placeholder. |
  | `createdAt` | `DateTime` | `@default(now())` | Record creation timestamp. |
  | `updatedAt` | `DateTime` | `@updatedAt` | Automatic update timestamp. |
- **Relations:**
  - One-to-Many with `Session` (`sessions`)
  - One-to-Many with `Account` (`accounts`)
  - One-to-Many with `GmailAccount` (`gmailAccounts`)
  - One-to-Many with `SyncState` (`syncStates`)
  - One-to-Many with `ScheduledEmail` (`scheduledEmails`)
  - One-to-Many with `AutomationRule` (`automationRules`)
  - One-to-Many with `AutomationLog` (`automationLogs`)

---

### 3.2 Model: `Session`
- **Purpose:** Better Auth server-side session management. Stores active user tokens, client device fingerprints, and expiration limits.
- **Source File:** `prisma/schema.prisma#L33-L43`
- **Fields:**
  | Field Name | Type | Modifiers / Constraints | Description |
  | :--- | :--- | :--- | :--- |
  | `id` | `String` | `@id @default(cuid())` | Unique session ID. |
  | `token` | `String` | `@unique` | Opaque cryptographically secure session token. |
  | `userId` | `String` | Foreign Key | References `User.id` with `onDelete: Cascade`. |
  | `expiresAt` | `DateTime` | Required | Timestamp when session expires. |
  | `ipAddress` | `String?` | Optional | IP address of the authenticating client. |
  | `userAgent` | `String?` | Optional | Browser user agent string. |
  | `createdAt` | `DateTime` | `@default(now())` | Session creation time. |
  | `updatedAt` | `DateTime` | `@updatedAt` | Session renewal time. |

---

### 3.3 Model: `Account`
- **Purpose:** Better Auth third-party OAuth account store. Houses Google OAuth tokens (`accessToken`, `refreshToken`, `idToken`) and granted OAuth scopes.
- **Source File:** `prisma/schema.prisma#L46-L62`
- **Fields:**
  | Field Name | Type | Modifiers / Constraints | Description |
  | :--- | :--- | :--- | :--- |
  | `id` | `String` | `@id @default(cuid())` | Unique account record ID. |
  | `accountId` | `String` | Required | External provider identifier (e.g. Google user ID). |
  | `providerId` | `String` | Required | Provider name (`"google"`). |
  | `userId` | `String` | Foreign Key | References `User.id` with `onDelete: Cascade`. |
  | `accessToken` | `String?` | `@db.Text` | Short-lived OAuth 2.0 bearer token for Gmail API calls. |
  | `refreshToken` | `String?` | `@db.Text` | Long-lived refresh token for offline credential renewal. |
  | `idToken` | `String?` | `@db.Text` | OpenID Connect identity token. |
  | `accessTokenExpiresAt`| `DateTime?` | Optional | Timestamp when access token expires. |
  | `refreshTokenExpiresAt`| `DateTime?`| Optional | Expiration for refresh token (if applicable). |
  | `scope` | `String?` | `@db.Text` | Space-delimited list of granted Google scopes. |
  | `password` | `String?` | Optional | Not used for OAuth; reserved for credentials provider. |
  | `issuer` | `String?` | `@db.Text` | OIDC token issuer. |
  | `createdAt` | `DateTime` | `@default(now())` | Account link timestamp. |
  | `updatedAt` | `DateTime` | `@updatedAt` | Credential update timestamp. |

---

### 3.4 Model: `Verification`
- **Purpose:** Better Auth verification tokens for passwordless or multi-factor authentication tokens.
- **Source File:** `prisma/schema.prisma#L65-L72`
- **Fields:** `id` (`String PK`), `identifier` (`String`), `value` (`String`), `expiresAt` (`DateTime`), `createdAt` (`DateTime?`), `updatedAt` (`DateTime?`).

---

### 3.5 Model: `GmailAccount`
- **Purpose:** Represents a connected Google/Gmail mailbox instance. Maps mailbox credentials to synchronized threads and labels.
- **Source File:** `prisma/schema.prisma#L76-L94`
- **Fields:**
  | Field Name | Type | Modifiers / Constraints | Description |
  | :--- | :--- | :--- | :--- |
  | `id` | `String` | `@id @default(cuid())` | Primary key. |
  | `userId` | `String` | Foreign Key | References `User.id` with `onDelete: Cascade`. |
  | `email` | `String` | Required | Synchronized Gmail address (e.g., `executive@company.com`). |
  | `historyId` | `String?` | Optional | Current Gmail `historyId` tracking the sync baseline. |
  | `lastSyncedAt` | `DateTime?` | Optional | Timestamp of the most recent sync completion. |
  | `createdAt` | `DateTime` | `@default(now())` | Connection timestamp. |
  | `updatedAt` | `DateTime` | `@updatedAt` | Last modification timestamp. |
- **Constraints & Indexes:**
  - `@@unique([userId, email])`: Enforces that a user cannot connect the same Gmail address more than once.
  - `@@index([userId])`: Optimizes lookup by owner.

---

### 3.6 Model: `SyncState`
- **Purpose:** Ingestion engine telemetry, health tracking, and cursor management. Tracks incremental sync progression and captures errors.
- **Source File:** `prisma/schema.prisma#L97-L112`
- **Fields:**
  | Field Name | Type | Modifiers / Constraints | Description |
  | :--- | :--- | :--- | :--- |
  | `id` | `String` | `@id @default(cuid())` | Primary key. |
  | `accountId` | `String` | `@unique` | References `GmailAccount.id` (`onDelete: Cascade`). |
  | `userId` | `String` | Foreign Key | References `User.id` (`onDelete: Cascade`). |
  | `lastHistoryId` | `String?` | Optional | Highest Gmail mailbox historyId processed. |
  | `lastSyncedAt` | `DateTime` | `@default(now())` | Ingestion checkpoint timestamp. |
  | `status` | `String` | `@default("idle")` | Current status: `"idle"`, `"syncing"`, or `"error"`. |
  | `errorMessage` | `String?` | Optional | Detailed diagnostics if sync fails. |
  | `totalThreadsSynced` | `Int` | `@default(0)` | Cumulative count of threads ingested. |
  | `createdAt` | `DateTime` | `@default(now())` | Initialization timestamp. |
  | `updatedAt` | `DateTime` | `@updatedAt` | State change timestamp. |
- **Constraints & Indexes:**
  - `@@index([userId])`

---

### 3.7 Model: `Thread`
- **Purpose:** Primary working model for Priora's attention-management layer. Aggregates multi-message conversations and stores AI synthesis, urgency scores, and extracted decision items.
- **Source File:** `prisma/schema.prisma#L115-L154`
- **Fields:**
  | Field Name | Type | Modifiers / Constraints | Description |
  | :--- | :--- | :--- | :--- |
  | `id` | `String` | `@id @default(cuid())` | Internal Priora thread identifier. |
  | `gmailThreadId` | `String` | Required | Immutable Gmail API internal thread ID. |
  | `accountId` | `String` | Foreign Key | References `GmailAccount.id` (`onDelete: Cascade`). |
  | `subject` | `String?` | Optional | Subject line of the conversation. |
  | `snippet` | `String?` | Optional | Plaintext preview snippet. |
  | `isUnread` | `Boolean` | `@default(false)` | Unread state flag. |
  | `isArchived` | `Boolean` | `@default(false)` | Archive state flag. |
  | `isSnoozed` | `Boolean` | `@default(false)` | Snooze state flag. |
  | `snoozedUntil` | `DateTime?`| Optional | Timestamp when snoozed thread re-appears. |
  | `lastMessageAt`| `DateTime?`| Optional | Timestamp of the most recent message in thread. |
  | `internalDate` | `DateTime?`| Optional | Gmail message epoch date. |
  | `priority` | `String` | `@default("normal")` | Evaluated priority: `"urgent"`, `"high"`, `"normal"`, `"low"`. |
  | `category` | `String` | `@default("fyi")` | Categorization: `"action_required"`, `"deadline_today"`, `"vip"`, `"fyi"`, `"newsletter"`. |
  | `aiSummary` | `String?` | `@db.Text` | 1–2 sentence AI summary of thread context. |
  | `executiveBrief`| `String?`| `@db.Text` | 2-sentence crisp executive briefing. |
  | `keyDecisionRequired`| `String?`| `@db.Text` | Core pending question/decision requiring user attention. |
  | `urgencyScore` | `Int?` | Optional | Quantitative urgency rating (0–100 scale). |
  | `importanceScore`| `Int?` | Optional | Quantitative importance rating (0–100 scale). |
  | `actionRequired`| `Boolean?`| `@default(false)`| Boolean flag indicating pending user action. |
  | `suggestedReply`| `String?`| `@db.Text` | Pre-computed contextual AI draft reply. |
  | `keyInformation`| `Json?` | Optional | Structured JSON extraction (e.g. names, IDs, dates). |
  | `aiInsights` | `Json?` | Optional | Array of structured insights explaining priority. |
  | `recommendedAction`| `Json?`| Optional | Next best action recommendation with confidence rating. |
  | `embedding` | `String?` | `@db.Text` | Vector embedding representation placeholder. |
  | `analyzedAt` | `DateTime?`| Optional | Timestamp when AI analysis was executed and persisted. |
  | `aiVersion` | `Int?` | `@default(1)` | Schema version for AI extraction structure. |
  | `createdAt` | `DateTime` | `@default(now())` | First synced timestamp. |
  | `updatedAt` | `DateTime` | `@updatedAt` | Last modification timestamp. |
- **Constraints & Indexes:**
  - `@@unique([accountId, gmailThreadId])`: Ensures zero thread duplication per mailbox.
  - `@@index([accountId])`: Mailbox scoping.
  - `@@index([priority])`: High-speed triage feed filtering.
  - `@@index([category])`: Category-based inbox views.
  - `@@index([lastMessageAt])`: Chronological sorting within priority buckets.

---

### 3.8 Model: `Email`
- **Purpose:** Granular message record. Stores individual parsed emails comprising a thread.
- **Source File:** `prisma/schema.prisma#L157-L185`
- **Fields:**
  | Field Name | Type | Modifiers / Constraints | Description |
  | :--- | :--- | :--- | :--- |
  | `id` | `String` | `@id @default(cuid())` | Internal message record ID. |
  | `gmailId` | `String` | Required | Immutable Gmail API message ID. |
  | `gmailThreadId` | `String`| Required | Associated Gmail API thread ID. |
  | `threadId` | `String` | Foreign Key | References `Thread.id` (`onDelete: Cascade`). |
  | `accountId` | `String` | Foreign Key | References `GmailAccount.id` (`onDelete: Cascade`). |
  | `subject` | `String?` | Optional | Email subject line. |
  | `fromEmail` | `String` | Required | Sender's email address. |
  | `fromName` | `String?` | Optional | Sender's display name. |
  | `toEmail` | `String?` | Optional | Recipient's email address. |
  | `toName` | `String?` | Optional | Recipient's display name. |
  | `ccEmails` | `Json?` | Optional | JSON array of CC recipient metadata. |
  | `snippet` | `String?` | Optional | Short message snippet. |
  | `bodyText` | `String?` | `@db.Text` | **Plain text body ONLY** (sanitized, stripped of HTML). |
  | `internalDate` | `DateTime` | Required | Received date/time from Gmail headers. |
  | `isUnread` | `Boolean` | `@default(false)` | Message read status. |
  | `hasAttachments`| `Boolean` | `@default(false)`| Indicates if email contains attachments. |
  | `attachmentMeta`| `Json?` | Optional | Metadata only (names, sizes, MIME types)—**no binaries**. |
  | `embedding` | `String?` | `@db.Text` | Vector embedding placeholder. |
  | `createdAt` | `DateTime` | `@default(now())` | Ingestion timestamp. |
  | `updatedAt` | `DateTime` | `@updatedAt` | Update timestamp. |
- **Constraints & Indexes:**
  - `@@unique([accountId, gmailId])`: Prevents duplicate ingestion of messages.
  - `@@index([threadId])`: Fast retrieval of thread conversation history.
  - `@@index([accountId])`: Account boundary isolation.
  - `@@index([internalDate])`: Message chronology.

---

### 3.9 Models: `Label` & `LabelOnThread`
- **Purpose:** Synchronizes Gmail system (`INBOX`, `UNREAD`, `STARRED`, `IMPORTANT`) and custom user labels. Implements a Many-to-Many join between `Thread` and `Label`.
- **Source File:** `prisma/schema.prisma#L188-L214`
- **Fields (`Label`):**
  - `id`: `String PK`
  - `gmailLabelId`: `String` (e.g., `"INBOX"`, `"SENT"`, `"Label_1"`)
  - `accountId`: `String FK` -> `GmailAccount.id` (`onDelete: Cascade`)
  - `name`: `String` (Display name)
  - `type`: `String @default("user")` (`"system"` or `"user"`)
  - Unique constraint: `@@unique([accountId, gmailLabelId])`
- **Fields (`LabelOnThread`):**
  - `threadId`: `String FK` -> `Thread.id` (`onDelete: Cascade`)
  - `labelId`: `String FK` -> `Label.id` (`onDelete: Cascade`)
  - Composite Primary Key: `@@id([threadId, labelId])`

---

### 3.10 Model: `ScheduledEmail`
- **Purpose:** Reliable asynchronous outbox dispatch queue. Implements an atomic state machine with Compare-And-Swap (CAS) worker locking to guarantee zero duplicate sends across serverless execution environments.
- **Source File:** `prisma/schema.prisma#L217-L263`
- **Fields:**
  | Field Name | Type | Modifiers / Constraints | Description |
  | :--- | :--- | :--- | :--- |
  | `id` | `String` | `@id @default(cuid())` | Internal queue task ID. |
  | `userId` | `String` | Foreign Key | References `User.id` (`onDelete: Cascade`). |
  | `accountId` | `String` | Foreign Key | References `GmailAccount.id` (`onDelete: Cascade`). |
  | `threadId` | `String?` | Optional | Parent Gmail thread ID if dispatch is an email reply. |
  | `toEmails` | `Json` | Required | Array of destination email strings. |
  | `toNames` | `Json?` | Optional | Array of recipient display names. |
  | `ccEmails` | `Json?` | Optional | CC recipient addresses. |
  | `bccEmails` | `Json?` | Optional | BCC recipient addresses. |
  | `subject` | `String` | Required | Outgoing subject line. |
  | `bodyTextEncrypted`| `String`| `@db.Text` | Plaintext email body. |
  | `scheduledAt` | `DateTime` | Required | Target dispatch execution time stored strictly in **UTC**. |
  | `userTimezone` | `String` | `@default("UTC")` | Originating IANA timezone identifier (e.g. `"America/New_York"`). |
  | `userFormattedTime`| `String?`| Optional | Human-readable schedule string (e.g. `"Tomorrow at 8:00 AM"`). |
  | `status` | `String` | `@default("SCHEDULED")` | State: `"DRAFT"`, `"SCHEDULED"`, `"SENDING"`, `"SENT"`, `"FAILED"`, `"CANCELLED"`. |
  | `idempotencyKey`| `String` | Required | Client-generated UUID preventing double-submit. |
  | `lockWorkerId` | `String?` | Optional | Ephemeral worker ID leasing this record for dispatch. |
  | `lockAcquiredAt`| `DateTime?`| Optional | Timestamp when worker acquired row lock lease. |
  | `attempts` | `Int` | `@default(0)` | Count of dispatch attempts executed. |
  | `maxAttempts` | `Int` | `@default(3)` | Maximum allowed retry attempts before hard fail. |
  | `lastAttemptAt`| `DateTime?`| Optional | Timestamp of the most recent dispatch attempt. |
  | `lastErrorMessage`| `String?`| `@db.Text` | Detailed diagnostic trace if delivery fails. |
  | `sentGmailMessageId`| `String?`| Optional | Returned Gmail message ID upon successful send. |
  | `sentGmailThreadId`| `String?` | Optional | Returned Gmail thread ID. |
  | `sentAt` | `DateTime?` | Optional | Timestamp when message was accepted by Gmail API. |
  | `cancelledAt` | `DateTime?` | Optional | Timestamp if user aborted dispatch prior to send. |
- **Constraints & Indexes:**
  - `@@unique([accountId, idempotencyKey])`: Idempotency barrier.
  - `@@index([status, scheduledAt])`: Polling dispatcher index (fetches pending emails where `status='SCHEDULED'` and `scheduledAt <= NOW()`).
  - `@@index([userId, status])`: Outbox management UI filtering.
  - `@@index([accountId])`: Mailbox boundary isolation.

---

### 3.11 Model: `AutomationRule`
- **Purpose:** Stores declarative executive automation rules (e.g. auto-drafting responses, applying VIP labels, auto-routing).
- **Source File:** `prisma/schema.prisma#L266-L289`
- **Fields:**
  | Field Name | Type | Modifiers / Constraints | Description |
  | :--- | :--- | :--- | :--- |
  | `id` | `String` | `@id @default(cuid())` | Primary key. |
  | `userId` | `String` | Foreign Key | References `User.id` (`onDelete: Cascade`). |
  | `name` | `String` | Required | Rule title (e.g., `"Auto-Draft Vendor Replies"`). |
  | `description` | `String?` | Optional | Descriptive purpose. |
  | `isActive` | `Boolean` | `@default(true)` | Rule enablement toggle. |
  | `priorityOrder` | `Int` | `@default(0)` | Evaluation priority (higher integer evaluates first). |
  | `conditions` | `Json` | Required | Array of declarative conditions (`field`, `operator`, `value`). |
  | `actions` | `Json` | Required | Array of declarative actions (`type`, `params`). |
  | `totalTriggered`| `Int` | `@default(0)` | Cumulative execution count. |
  | `lastTriggeredAt`| `DateTime?`| Optional | Timestamp of last rule trigger. |
- **Constraints & Indexes:**
  - `@@index([userId, isActive])`: Optimizes active rule queries during ingestion.

---

### 3.12 Model: `AutomationLog`
- **Purpose:** Immutable audit trail and safety log for every automated action. Records guardrail evaluations, sentiment bailouts, and delivery confirmations.
- **Source File:** `prisma/schema.prisma#L292-L308`
- **Fields:**
  | Field Name | Type | Modifiers / Constraints | Description |
  | :--- | :--- | :--- | :--- |
  | `id` | `String` | `@id @default(cuid())` | Primary key. |
  | `userId` | `String` | Foreign Key | References `User.id` (`onDelete: Cascade`). |
  | `ruleId` | `String?` | Foreign Key | References `AutomationRule.id` (`onDelete: SetNull`). |
  | `threadId` | `String?` | Optional | Associated thread ID. |
  | `emailSubject` | `String?` | Optional | Subject line of processed email. |
  | `senderEmail` | `String?` | Optional | Originating sender email. |
  | `actionExecuted`| `String` | Required | `"DRAFT_GENERATED"`, `"AUTO_SENT"`, `"LABEL_APPLIED"`, `"ABORTED"`. |
  | `status` | `String` | Required | `"SUCCESS"`, `"BLOCKED_GUARDRAIL"`, `"ERROR"`. |
  | `diagnostics` | `Json?` | Optional | JSON payload detailing condition match evaluations and guardrail checks. |
  | `createdAt` | `DateTime` | `@default(now())` | Execution timestamp. |
- **Constraints & Indexes:**
  - `@@index([userId, createdAt])`: Supports chronological audit trail queries in the UI.

---

## 4. Database Operations in Core Lifecycles

### 4.1 Gmail Synchronization Lifecycle
1. **Account Verification:** Checks `GmailAccount` and loads current `historyId`.
2. **Batch Thread Ingestion:** When syncing messages from Gmail API:
   - Queries `prisma.thread.upsert()` on compound key `[accountId, gmailThreadId]`.
   - Creates or links individual messages via `prisma.email.upsert()` on `[accountId, gmailId]`.
   - Strips all HTML and binary attachments; stores sanitized plaintext only in `bodyText`.
3. **Cursor Update:** Updates `SyncState` with new `lastHistoryId`, updates `status="idle"`, and records `totalThreadsSynced`.

### 4.2 AI Analysis Persistence Lifecycle
1. **Mutex Check:** In-memory map checks if thread is already undergoing LLM inference.
2. **Cache Verification:** Reads `Thread.analyzedAt`, `Thread.aiSummary`, and `Thread.executiveBrief`. If cached and `forceReanalyze` is false, returns cached data immediately with 0ms LLM latency.
3. **Inference & Transactional Update:** Upon model response:
   ```typescript
   await prisma.thread.update({
     where: { id: thread.id },
     data: {
       aiSummary: analysis.summary,
       executiveBrief: analysis.executiveBrief,
       priority: analysis.priority,
       category: analysis.category,
       urgencyScore: analysis.urgencyScore,
       importanceScore: analysis.importanceScore,
       actionRequired: analysis.actionRequired,
       keyDecisionRequired: analysis.keyDecisionRequired,
       keyInformation: analysis.keyInformation,
       aiInsights: analysis.aiInsights,
       recommendedAction: {
         actionTitle: analysis.suggestedAction,
         confidenceScore: analysis.keyInformation.confidenceScore || 95,
         reasoning: analysis.reason,
       },
       suggestedReply: analysis.suggestedReply,
       analyzedAt: new Date(),
       aiVersion: 1,
     },
   });
   ```

### 4.3 Scheduled Email Concurrency & CAS Dispatch
To prevent duplicate email transmission across distributed or serverless workers:
```typescript
// Atomic Compare-And-Swap (CAS) row acquisition
const claimed = await prisma.$executeRaw`
  UPDATE "ScheduledEmail"
  SET "status" = 'SENDING',
      "lockWorkerId" = ${workerId},
      "lockAcquiredAt" = NOW(),
      "attempts" = "attempts" + 1
  WHERE "id" = ${emailId}
    AND "status" = 'SCHEDULED'
    AND ("lockWorkerId" IS NULL OR "lockAcquiredAt" < NOW() - INTERVAL '5 minutes')
`;
```
If `claimed === 1`, the worker has exclusive execution rights. Upon successful dispatch via Gmail API, the record is transitioned to `"SENT"`, recording `sentGmailMessageId` and `sentAt`.
