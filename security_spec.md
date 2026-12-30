# Signature Press — Security Specification

## 1. Data Invariants
1. **Strict PII Isolation**: Email and phone numbers live exclusively under `/users/{userId}/private/contact` and are never readable by other customers or workers.
2. **Service Radius Integrity**: No order or saved address may exceed `10.0 km` (`distanceKm > 0 && distanceKm <= 10`).
3. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` can never change after creation; `createdAt` and `updatedAt` must equal `request.time` on write.
4. **Prevent Self-Assigned Roles**: Customers registering under `/users/{userId}` can only create documents with `role == 'customer'`. Elevated roles (`worker`, `admin`) require verified Admin authority.
5. **Tiered Order Updates**:
   - **Customers**: Can only create orders for themselves (`ownerId == request.auth.uid`, initial `status == 'booked'`, `paymentStatus == 'pending'`) and can only reschedule pickup slot or cancel while still in `booked` / `pickup_scheduled`.
   - **Workers**: Can only update `actualWeightKg`, `finalTotal`, `status`, `workerNote`, and `updatedAt` on orders assigned to them (`existing().workerId == request.auth.uid`).
   - **Admins**: Can assign workers, adjust pricing/services, record expenses, update payment statuses, and correct orders.
6. **Terminal State Locking**: Orders reaching `delivered` or `cancelled` cannot be modified by customers or workers.

## 2. The "Dirty Dozen" Attack Payloads
1. **Self-Admin Registration**: `{ uid: "u1", displayName: "Eve", role: "admin", active: true }` -> `PERMISSION_DENIED`
2. **Shadow Ghost Field**: Creating an order with `{ ..., isVerified: true }` -> `PERMISSION_DENIED`
3. **Spoofed Owner ID**: Customer A creates an order with `ownerId: "customerB"` -> `PERMISSION_DENIED`
4. **Out-of-Radius Booking**: Order with `distanceKm: 18.5` -> `PERMISSION_DENIED`
5. **Negative Weight Injection**: Worker sets `actualWeightKg: -4.2` -> `PERMISSION_DENIED`
6. **Oversized ID Poisoning**: Creating `/orders/` with a 300-char random ID -> `PERMISSION_DENIED`
7. **Unverified Admin Email Spoof**: Token has `email: "stuttgartcafe0@gmail.com"` with `email_verified: false` -> `PERMISSION_DENIED`
8. **Cross-User PII Read**: Customer A calls `get /users/customerB/private/contact` -> `PERMISSION_DENIED`
9. **Blanket Order List**: Customer A calls `list /orders` without `where('ownerId', '==', uid)` -> `PERMISSION_DENIED`
10. **Worker Reassigning Ownership**: Assigned worker updates `ownerId` or `serviceName` -> `PERMISSION_DENIED`
11. **Mutating Terminal Delivered Order**: Customer or worker modifies an order where `existing().status == 'delivered'` -> `PERMISSION_DENIED`
12. **Client-Spoofed Timestamp**: Creating an order with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> `PERMISSION_DENIED`
