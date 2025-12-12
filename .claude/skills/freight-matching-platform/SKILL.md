---
name: freight-matching-platform
description: Complete development guide for a freight matching platform MVP and future phases. This skill should be used when building a ride-sharing style logistics marketplace with real-time matching, transparent pricing, and financial integration. Includes Phase 1 (MVP with basic matching and settlements), Phase 2 (credit scoring and personal finance), and Phase 3 (construction audit and ecosystem integration).
---

# 🚚 Freight Matching Platform - Development Skill

## Overview

This skill provides comprehensive technical specifications, architecture, and code patterns for building a freight matching platform designed for small transporters and construction material logistics. The platform combines ride-sharing mechanics (driver-order matching), transparent financial management (real-time earnings tracking), and enterprise features (construction site auditing, credit scoring for bank integration).

**Use this skill when:**
- Building the MVP (Phase 1): Basic matching, settlements, and proof of delivery
- Expanding to Phase 2: Integrating credit scoring and personal finance management
- Planning Phase 3: Construction audit workflows and multi-stakeholder verification
- Implementing Firestore schemas, REST APIs, UI components, or Cloud Functions
- Need TypeScript/Python code snippets, security rules, or deployment guidance

---

## Core Capabilities

This skill provides guidance and reusable resources across 7 major areas:

### 1. 📊 Firestore Schema Design
Complete database structure with Phase 1 essential fields and Phase 2/3 preparation fields.

**Collections:**
- `/users` - User profiles with credit/finance data
- `/drivers` - Driver-specific data with vehicle & preference info
- `/orders` - Delivery orders with matching, tracking, and audit metadata
- `/settlements` - Monthly settlements with tax and fast-pay support
- `/company_settings` - Platform configuration and incentives
- `/credit_scores` - Time-series credit history for bank export
- `/projects` - Construction projects with material tracking
- `/audit_logs` - Audit records with evidence storage

### 2. 🔌 REST API Endpoints
12 Phase 1 endpoints + 8 Phase 2/3 endpoints with request/response examples.

**Key categories:**
- Order management (create, list, detail, accept, update status, upload proofs)
- Settlement and fast-pay operations
- Driver profile and real-time location updates
- Analytics and reporting

### 3. 🎨 UI Specifications
14 complete screen/page specifications for Driver App (7 screens) and Admin Web (7 pages).

**Driver App:**
- LoginScreen, OrderListScreen, OrderDetailScreen, MyOrdersScreen, StatusUpdateScreen, ProofUploadScreen, IncomeScreen

**Admin Web:**
- LoginPage, DashboardPage, OrderListPage, OrderCreatePage, OrderDetailPage, SettlementsPage, AnalyticsPage

### 4. 🔐 Security Rules
Firestore security rules with role-based access control for drivers, admins, and inspectors.

### 5. 💾 Code Snippets
Production-ready code patterns in Python (Cloud Functions) and TypeScript (React Native/Next.js).

**Python patterns:**
- Firestore CRUD operations
- Smart matching algorithm
- FCM push notifications
- Settlement calculations
- Credit score computation

**TypeScript patterns:**
- Firestore real-time listeners
- API fetch with error handling
- Form validation and submission
- Real-time location tracking
- Payment processing

### 6. 📈 Roadmap & Phases
Clear timeline and checklist for MVP, Phase 2 (credit/finance), and Phase 3 (audit/ecosystem).

### 7. 🛠️ Development Tools
Python scripts for automation:
- `generate_firestore_schema.py` - Initialize Firestore collections
- `generate_api_stubs.py` - Generate Cloud Functions templates
- `generate_react_component.py` - Generate React/React Native components
- `generate_typescript_types.py` - Generate TypeScript interfaces
- `deploy_cloud_functions.py` - Deploy to Firebase

---

## Quick Start

### For Phase 1 MVP (Next 4 Weeks)

1. **Setup Cloud Infrastructure**
   - Firebase project with Auth, Firestore, Storage, Cloud Functions, Cloud Messaging
   - Reference: `references/01_FIRESTORE_SCHEMA.md` (Phase 1 fields)
   - Script: `scripts/generate_firestore_schema.py`

2. **Implement Firestore Collections**
   - Run: `python scripts/generate_firestore_schema.py`
   - Define 5 Phase 1 collections: users, drivers, orders, settlements, company_settings
   - Security: Reference `references/06_SECURITY_RULES.md`

3. **Build REST APIs (Cloud Functions)**
   - Reference: `references/02_API_ENDPOINTS.md` (12 Phase 1 endpoints)
   - Code patterns: `references/05_CODE_SNIPPETS.md` (Python section)
   - Script: `scripts/generate_api_stubs.py` generates boilerplate

4. **Build Driver App (React Native)**
   - Reference: `references/03_UI_SPECIFICATIONS.md` (7 screens)
   - Code patterns: `references/05_CODE_SNIPPETS.md` (TypeScript section)
   - Script: `scripts/generate_react_component.py` generates components

5. **Build Admin Web (Next.js)**
   - Same references as driver app
   - Additional: charts, analytics components

6. **Testing & Deployment**
   - End-to-end flow: Order creation → Driver assignment → Status updates → Settlement
   - Checklist: `references/07_ROADMAP.md` (Phase 1 tasks)

---

## Phase 1: MVP (4 Weeks)

**Goal:** Basic freight matching + real-time tracking + transparent settlements

**Scope:**
- Driver registration and login (Firebase Auth)
- Order creation by admin, browsing by driver
- Simple matching: Admin assigns driver to order
- 4-stage status updates: assigned → pickup_completed → in_transit → completed
- Photo + signature proof of delivery
- Monthly settlement calculation

**Key Features:**
- Real-time order notifications (FCM push)
- Transparent pricing (base amount - platform fee = driver earnings)
- Basic statistics (orders completed, earnings this month)

**Files to Reference:**
- Schema: `references/01_FIRESTORE_SCHEMA.md` (Phase 1 only)
- APIs: `references/02_API_ENDPOINTS.md` (first 12 endpoints)
- UI: `references/03_UI_SPECIFICATIONS.md` (all 14 screens/pages)
- Code: `references/05_CODE_SNIPPETS.md` (Python + TypeScript basics)
- Security: `references/06_SECURITY_RULES.md`

---

## Phase 2: Credit & Finance (Weeks 5-12)

**Goal:** Enable drivers to build credit, manage personal finances, prepare for tax reporting

**Additional Features:**
- Credit score calculation (similar to FICO: 300-900 scale)
  - Metrics: punctuality (40%), quality (30%), disputes (20%), payment timeliness (10%)
  - Automatic monthly recalculation
- Personal finance dashboard (income, expenses, net, tax estimation)
- Fast Pay option: Get paid in 1-3 days for 3% fee
- Tax form generation (소득세, 부가세) for Korean context
- Bank API integration (receive credit score export data)

**New Collections:**
- `/credit_scores` - Monthly credit history
- Expand `/drivers`, `/settlements` with finance/credit fields

**Files to Reference:**
- Schema additions: `references/01_FIRESTORE_SCHEMA.md` (Phase 2 section)
- New APIs: `references/02_API_ENDPOINTS.md` (Fast Pay, credit endpoints)
- UI additions: Finance dashboard, credit score display
- Code: Credit calculation logic in `references/05_CODE_SNIPPETS.md`

---

## Phase 3: Construction Audit & Ecosystem (Weeks 13-24)

**Goal:** Enable material tracking, delivery verification, and stakeholder confidence

**Additional Features:**
- Project management: Contractor registers construction project
- Material delivery tracking: Link orders to projects
- Audit workflow: Authorized inspector verifies delivery
- Resident certificate: Proof that materials were properly delivered
- Blockchain-backed certificates (optional): Immutable audit proof

**New Collections:**
- `/projects` - Construction projects with material tracking
- `/audit_logs` - Detailed audit records with evidence
- Expand `/orders` with project and audit metadata

**API Additions:**
- POST /orders/{id}/audit-request - Request delivery audit
- POST /audit/results - Inspector uploads findings and photos
- GET /projects/{id}/audit-report - Project audit summary
- GET /projects/{id}/resident-certificate - Proof for residents

**Files to Reference:**
- Schema: `references/01_FIRESTORE_SCHEMA.md` (Phase 3 section)
- APIs: `references/02_API_ENDPOINTS.md` (audit endpoints)
- Workflow: New screens for auditor and contractor roles
- Roadmap details: `references/07_ROADMAP.md`

---

## Development Workflow

### 1. Architecture Setup

```
Your environment:
  Laptop → VS Code + Git
  
Cloud (GCP/Firebase):
  ├─ Firestore (database)
  ├─ Cloud Functions (Python backend)
  ├─ Cloud Storage (photos/proofs)
  ├─ Firebase Auth (user management)
  ├─ Cloud Messaging (push notifications)
  └─ Cloud Scheduler (periodic tasks like settlement calculation)
```

### 2. Feature Development Cycle

For each feature:

1. **Define Firestore structure** → Reference schema doc
2. **Write Cloud Function** → Reference code snippets (Python)
3. **Create REST endpoint** → Reference API doc
4. **Build UI component** → Reference UI spec + code snippets (TypeScript)
5. **Test end-to-end** → Use emulator locally
6. **Deploy to Firebase** → Use script or Firebase CLI

### 3. Recommended Development Order (Phase 1)

```
Week 1:
  ✅ Firestore collections + indexes
  ✅ Auth (driver login, admin login)
  ✅ Core APIs: order CRUD, driver profile
  
Week 2:
  ✅ Driver app: OrderListScreen, OrderDetailScreen
  ✅ API: order accept, status update
  
Week 3:
  ✅ Proof upload functionality
  ✅ Photo capture + Cloud Storage integration
  ✅ Admin web: OrderCreatePage, OrderListPage
  
Week 4:
  ✅ Settlement calculation
  ✅ Income dashboard
  ✅ Testing + bug fixes
```

---

## Key Design Principles

### 1. Transparent Pricing
- Always show: base_amount, platform_fee, driver_earnings
- Even on order creation, show exactly what driver receives
- Example: 60,000 (운임) - 6,000 (수수료) = 54,000 (기사 수령액)

### 2. Immutable Event Log
- Every order change logged to `/orders/{id}/events`
- Enables dispute resolution and analytics
- Shows: timestamp, status, who triggered it, notes

### 3. Proof-Based System
- Every completed order requires photo proof
- Multiple photos: pickup (how it looks when picked up) + delivery (how it arrives)
- Signature: recipient name and digital signature
- Stored in Cloud Storage with metadata in Firestore

### 4. Real-time Notifications
- Order created → driver gets FCM push immediately
- Order assigned → admin gets FCM push
- Status changes → both parties notified
- Enables race-free user experience

### 5. Extensible Schema
- Phase 1 fields marked as essential
- Phase 2/3 fields included but optional (nullable)
- Enables smooth phase transitions without migration

---

## Technology Stack

### Backend
- **Firebase Firestore** - NoSQL database
- **Cloud Functions** - Python 3.11+ for async processing
- **Cloud Storage** - Photo/video proof storage
- **Cloud Messaging** - Push notifications
- **Cloud Scheduler** - Periodic tasks (settlements, credit recalc)

### Frontend
- **React Native + Expo** - Driver app (iOS/Android)
- **Next.js 14+** - Admin web (React)
- **TypeScript** - Type safety
- **Tailwind CSS** - UI styling
- **Firestore SDK** - Real-time data sync

### Tools
- **n8n** - Workflow automation (settlements → spreadsheet/email)
- **Google Sheets** - Simple data warehouse
- **Git** - Version control
- **Firebase Emulator** - Local development

---

## Code Patterns: Quick Reference

### Python (Cloud Functions)

**Firestore CRUD:**
```python
from firebase_admin import firestore

db = firestore.client()

# Create
db.collection('orders').document('ord-1').set({
    'status': 'posted',
    'amount': 60000,
    'created_at': firestore.SERVER_TIMESTAMP
})

# Read
doc = db.collection('orders').document('ord-1').get()
if doc.exists:
    print(doc.to_dict())

# Update
db.collection('orders').document('ord-1').update({
    'status': 'assigned',
    'assigned_driver_id': 'drv-1'
})

# Delete
db.collection('orders').document('ord-1').delete()
```

**FCM Push Notification:**
```python
from firebase_admin import messaging

message = messaging.Message(
    data={
        'order_id': 'ord-1',
        'amount': '60000'
    },
    notification=messaging.Notification(
        title='새 배송 오더',
        body='강남→성남, 60,000원'
    ),
    token='device_token_here'
)

response = messaging.send(message)
```

**Settlement Calculation:**
```python
# Calculate monthly settlement for driver
orders = db.collection('orders')\
    .where('assigned_driver_id', '==', driver_id)\
    .where('status', '==', 'completed')\
    .where('completed_at', '>=', start_of_month)\
    .where('completed_at', '<', end_of_month)\
    .stream()

total_earnings = 0
total_fees = 0

for order in orders:
    data = order.to_dict()
    total_earnings += data['amount']
    total_fees += data['platform_fee']

# Store settlement
db.collection('settlements').document(settlement_id).set({
    'driver_id': driver_id,
    'period': {'start': start_of_month, 'end': end_of_month},
    'summary': {
        'total_deliveries': len(list(orders)),
        'total_earnings': total_earnings,
        'total_platform_fees': total_fees,
        'driver_payout': total_earnings - total_fees
    },
    'created_at': firestore.SERVER_TIMESTAMP
})
```

### TypeScript (React Native)

**Real-time Order Subscription:**
```typescript
import { collection, onSnapshot, query, where } from 'firebase/firestore';

const getAvailableOrders = (driverId: string) => {
  const q = query(
    collection(db, 'orders'),
    where('status', '==', 'posted')
  );

  const unsubscribe = onSnapshot(q, (snapshot) => {
    const orders = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    setAvailableOrders(orders);
  });

  return unsubscribe; // Call to stop listening
};
```

**Accept Order:**
```typescript
import { doc, updateDoc } from 'firebase/firestore';

const acceptOrder = async (orderId: string, driverId: string) => {
  const orderRef = doc(db, 'orders', orderId);
  
  await updateDoc(orderRef, {
    status: 'assigned',
    assigned_driver_id: driverId,
    assigned_at: new Date()
  });
};
```

**Upload Proof Photos:**
```typescript
import { storage } from '../config/firebase';
import { ref, uploadBytes } from 'firebase/storage';

const uploadProofPhotos = async (
  orderId: string,
  photos: string[] // Base64 or file paths
) => {
  const uploadedUrls: string[] = [];

  for (let i = 0; i < photos.length; i++) {
    const photoRef = ref(
      storage,
      `proofs/${orderId}/photo-${i}-${Date.now()}.jpg`
    );
    
    const snapshot = await uploadBytes(photoRef, photos[i]);
    uploadedUrls.push(snapshot.fullPath);
  }

  return uploadedUrls;
};
```

---

## References Guide

### 01_FIRESTORE_SCHEMA.md
Complete Firestore schema with Phase 1 essential fields and Phase 2/3 extension fields.
- Use when: Setting up collections, adding fields, designing data structure
- Key sections: Users, Drivers, Orders, Settlements, Company Settings, Credit Scores, Projects, Audit Logs

### 02_API_ENDPOINTS.md
20 REST endpoints (12 Phase 1 + 8 Phase 2/3) with request/response examples.
- Use when: Implementing Cloud Functions, client-side API calls
- Key sections: Order management, settlements, driver profiles, analytics, audit

### 03_UI_SPECIFICATIONS.md
14 UI specifications (7 driver screens + 7 admin pages) with wireframes and interactions.
- Use when: Building React Native screens or Next.js pages
- Key sections: Driver app screens, admin web pages, interactions

### 04_DATA_MODELS.md
TypeScript interfaces for all Firestore documents and API payloads.
- Use when: Type-checking React/React Native code
- Key sections: User, Driver, Order, Settlement, CreditScore interfaces

### 05_CODE_SNIPPETS.md
Production-ready code patterns:
- Python: Firestore ops, FCM, settlement calc, credit scoring
- TypeScript: Real-time listeners, form handling, upload logic, navigation

### 06_SECURITY_RULES.md
Firestore security rules with role-based access:
- Driver: Can read own profile + assigned orders
- Admin: Can read/write all orders
- Inspector: Can read/write audit logs

### 07_ROADMAP.md
Phase timeline, task checklist, and future vision:
- Phase 1: MVP (4 weeks)
- Phase 2: Credit & Finance (8 weeks)
- Phase 3: Audit & Ecosystem (12 weeks)

---

## Scripts & Tools

### `scripts/generate_firestore_schema.py`
**Purpose:** Initialize Firestore collections with proper indexes
**Usage:** `python scripts/generate_firestore_schema.py --project-id YOUR_PROJECT_ID`
**Output:** Collections created, indexes configured

### `scripts/generate_api_stubs.py`
**Purpose:** Generate Cloud Function boilerplate code
**Usage:** `python scripts/generate_api_stubs.py --output functions/`
**Output:** Python files for each API endpoint

### `scripts/generate_react_component.py`
**Purpose:** Generate React/React Native component boilerplate
**Usage:** `python scripts/generate_react_component.py --name OrderListScreen --platform react-native`
**Output:** Component file with hooks and styling

### `scripts/generate_typescript_types.py`
**Purpose:** Generate TypeScript interfaces from Firestore schema
**Usage:** `python scripts/generate_typescript_types.py --output types.ts`
**Output:** TypeScript interface definitions

### `scripts/deploy_cloud_functions.py`
**Purpose:** Deploy Cloud Functions to Firebase
**Usage:** `python scripts/deploy_cloud_functions.py --project-id YOUR_PROJECT_ID`
**Output:** Functions deployed and active

---

## Common Implementation Patterns

### Pattern 1: Create & Trigger
```
User action in app → API call → Cloud Function triggered →
Update Firestore → Real-time updates → App refreshes
```

Example: Accept order
1. Driver clicks "수락" button in OrderDetailScreen
2. App calls `POST /orders/{id}/accept`
3. Cloud Function updates order status to 'assigned'
4. Cloud Function sends FCM to admin + driver
5. Cloud Function logs event to /orders/{id}/events
6. App receives real-time update via Firestore listener

### Pattern 2: Settlement Pipeline
```
Month ends → Scheduled task runs → Calculate all settlements →
Store results → n8n webhook triggered → Send to email/sheets
```

### Pattern 3: Photo Proof
```
Driver takes photo → Compress & upload to Cloud Storage →
Store URL in Firestore → Admin downloads for records
→ Blockchain hash for audit trail (Phase 3)
```

---

## Deployment Checklist

### Pre-Launch (Phase 1)
- [ ] Firestore collections created + indexed
- [ ] Cloud Functions deployed (all 12 APIs)
- [ ] Storage bucket configured with CORS
- [ ] Auth rules: Email/password, phone login enabled
- [ ] FCM credentials configured
- [ ] Driver app can login → see orders → accept → update status → upload photos
- [ ] Admin web can login → create orders → assign drivers → track → settle
- [ ] Settlement calculation works (monthly)
- [ ] Real-time updates working (FCM + Firestore listeners)

### Launch Preparation
- [ ] Test with 3-5 real drivers (friends/testers)
- [ ] Test complete flow 3+ times
- [ ] Verify payouts (manual check settlement calculation)
- [ ] Document any deviations from spec
- [ ] Set up monitoring/logging

---

## When to Use Each Reference

| Situation | Reference |
|-----------|-----------|
| "What fields should I add to drivers?" | `01_FIRESTORE_SCHEMA.md` |
| "How do I build the OrderListScreen?" | `03_UI_SPECIFICATIONS.md` |
| "How do I call the accept-order API?" | `02_API_ENDPOINTS.md` |
| "What type should the Order object be?" | `04_DATA_MODELS.md` |
| "How do I write Firestore security rules?" | `06_SECURITY_RULES.md` |
| "Should I add the credit score field now?" | `07_ROADMAP.md` |
| "How do I upload a photo to Cloud Storage?" | `05_CODE_SNIPPETS.md` |

---

## Future Extensions (Phase 2 & 3)

While building Phase 1, keep these in mind for easy transitions:

### For Phase 2 (Credit Scoring)
- Add `credit` object to `/users` document (nullable in Phase 1)
- Calculate score monthly: `score = 300 + (on_time_rate * 150) + ...`
- Expose `/drivers/{id}/credit-score` endpoint
- Add credit history chart to IncomeScreen

### For Phase 3 (Construction Audit)
- Add `audit_metadata` to `/orders` (optional)
- Create `/projects` collection
- Add inspector login role to Auth
- Create new audit workflow screens

All Phase 2/3 fields are already in the schema but optional (nullable/undefined). This enables smooth expansion without breaking Phase 1.

---

## Support & Troubleshooting

### Common Issues

**Issue:** "Firestore listener not updating"
**Solution:** Check security rules (ensure driver can read own orders). Verify order subscription query has correct `where` clause.

**Issue:** "FCM push not received"
**Solution:** Verify device token is stored. Check FCM is enabled in Firebase console. Test with Firebase Messaging debug console.

**Issue:** "Settlement calculation shows wrong total"
**Solution:** Debug the `where` clauses (check status, date range). Verify platform_fee calculation (default: 10% of amount).

**Issue:** "Photo upload fails"
**Solution:** Check Cloud Storage CORS. Verify image compression before upload. Check storage quota.

---

## Final Notes

This skill is designed for **solo development with AI assistance**. Use Claude for:
- Code generation and debugging
- Architecture questions
- UI component design
- Problem-solving

Reference the specs in this skill frequently. As you build features, mark off the roadmap checklist. Each phase builds naturally on the previous one.

Good luck building the most transparent freight platform! 🚀

---

## Document Index

- **SKILL.md** (this file) - Overview and quick start
- **references/01_FIRESTORE_SCHEMA.md** - Database schema
- **references/02_API_ENDPOINTS.md** - REST API specs
- **references/03_UI_SPECIFICATIONS.md** - Screen/page designs
- **references/04_DATA_MODELS.md** - TypeScript types
- **references/05_CODE_SNIPPETS.md** - Code patterns
- **references/06_SECURITY_RULES.md** - Firestore rules
- **references/07_ROADMAP.md** - Phase timeline
