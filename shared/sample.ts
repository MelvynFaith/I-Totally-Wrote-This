import type { Card, Project } from "./types.js";

// Snippets from our team's earlier public project (MIT licence), used as the sample to defend.
// The cards were written by an AI on 22 December 2026 and checked by hand against the code.
export const SAMPLE_PROJECT: Project = {
  owner: "MelvynFaith",
  name: "umkm-marketplace",
  commit: "60cc54677c0fa1e0d8fb5d1597b42a5068e7786f",
  sample: true,
};

export const SAMPLE_CARDS: Card[] = [
  {
    "id": "sample-2",
    "lens": "line",
    "title": "Expired ready payment",
    "label": "Choosing which payment details the buyer sees",
    "path": "services/payment/src/routes/payments.ts",
    "start": 108,
    "end": 116,
    "code": [
      "      if (payment.status === 'PENDING' || payment.status === 'READY') {",
      "        body.expiresAt = toIsoString(payment.expires_at);",
      "      }",
      "      if (payment.status === 'READY' && Date.parse(toIsoString(payment.expires_at)) > Date.now()) {",
      "        body.paymentUrl = payment.payment_url;",
      "      }",
      "      if (payment.requires_reconciliation) {",
      "        body.requiresReconciliation = true;",
      "      }"
    ],
    "question": "A payment is still READY, but its expiry time passed a minute ago. Which of expiresAt and paymentUrl does this code add?",
    "answer": "It adds expiresAt only, because paymentUrl also requires the expiry time to be in the future.",
    "keyLines": [
      108,
      111
    ],
    "goodSummary": "PENDING and READY payments show their expiry time, but the payment link appears only for READY payments that have not yet expired.",
    "wrongSummary": "PENDING and READY payments show their expiry time, and every READY payment also includes its payment link until the status changes.",
    "wrongAnswer": "It adds both expiresAt and paymentUrl, because the status is still READY.",
    "otherWrong": "It adds neither field, because an expired payment is treated as no longer READY.",
    "change": {
      "line": 111,
      "from": "> Date.now()",
      "to": "> 0",
      "newAnswer": "It adds both expiresAt and paymentUrl, because any normal expiry timestamp is greater than zero."
    }
  },
  {
    "id": "sample-0",
    "lens": "line",
    "title": "Rate limit window",
    "label": "Deciding whether one more request fits the limit",
    "path": "gateway/src/rate-limit.ts",
    "start": 4,
    "end": 11,
    "code": [
      "export function consumeWindow(previous: Counter | undefined, now: number, limit: number, windowMs: number) {",
      "  const counter = previous && previous.resetAt > now ? previous : { count: 0, resetAt: now + windowMs };",
      "  const allowed = counter.count < limit;",
      "  return {",
      "    counter: { ...counter, count: allowed ? counter.count + 1 : counter.count },",
      "    decision: { allowed, retryAfter: Math.max(1, Math.ceil((counter.resetAt - now) / 1000)) },",
      "  };",
      "}"
    ],
    "question": "The limit is 5 and a still-active window already counts 5. What happens to the next request and the returned count?",
    "answer": "The request is rejected and the count stays at 5, because 5 is not less than the limit.",
    "keyLines": [
      6,
      8
    ],
    "goodSummary": "Reuses an unexpired window or starts a new one, allows requests only while the count is below the limit, and counts only allowed requests.",
    "wrongSummary": "Reuses an unexpired window, counts every request including rejected ones, and rejects a request once the count has reached the limit.",
    "wrongAnswer": "The request is rejected, but the count still rises to 6.",
    "otherWrong": "The request is allowed and the count rises to 6, since only counts above 5 are blocked.",
    "change": {
      "line": 6,
      "from": "counter.count < limit",
      "to": "counter.count <= limit",
      "newAnswer": "The request is allowed and the count rises to 6, because 5 is less than or equal to the limit."
    }
  },
  {
    "id": "sample-1",
    "lens": "line",
    "title": "Last send retry",
    "label": "Updating an event after publishing it fails",
    "path": "services/payment/src/relay/outbox-relay.ts",
    "start": 144,
    "end": 155,
    "code": [
      "        `UPDATE outbox",
      "         SET attempts = attempts + 1,",
      "             status = CASE WHEN attempts + 1 >= 5 THEN 'FAILED' ELSE 'PENDING' END,",
      "             next_retry_at = CASE",
      "               WHEN attempts + 1 >= 5 THEN NOW()",
      "               ELSE NOW() + ((5 * (attempts + 1)) * INTERVAL '1 second')",
      "             END,",
      "             last_error = CASE",
      "               WHEN attempts + 1 >= 5 THEN LEFT($1 || ' (max retries reached)', 255)",
      "               ELSE LEFT($1, 255)",
      "             END",
      "         WHERE id = $2 AND status = 'PENDING'"
    ],
    "question": "A PENDING event has attempts = 4, and this update runs after another failed send. What status does the event get?",
    "answer": "It becomes FAILED, because attempts + 1 equals 5, which meets the threshold.",
    "keyLines": [
      146
    ],
    "goodSummary": "Each failure adds an attempt. Below five the event stays PENDING with a growing delay; the fifth failure marks it FAILED and notes max retries.",
    "wrongSummary": "Each failure adds an attempt. The event gets five retries after the first try, so it is marked FAILED only once attempts exceeds five.",
    "wrongAnswer": "It stays PENDING, because it is only marked FAILED after attempts goes above 5.",
    "otherWrong": "It stays PENDING and is scheduled to retry in 25 seconds.",
    "change": {
      "line": 146,
      "from": ">= 5",
      "to": "> 5",
      "newAnswer": "It stays PENDING, because attempts + 1 is 5, which is not greater than 5."
    }
  },
  {
    "id": "sample-4",
    "lens": "line",
    "title": "Cancel before paying",
    "label": "Cancelling a payment that has not completed",
    "path": "services/payment/src/consumers/order-events.ts",
    "start": 135,
    "end": 141,
    "code": [
      "    if (existing.status === 'PENDING' || existing.status === 'READY') {",
      "      // 2b. Pembayaran belum selesai -> Batalkan transaksi",
      "      const nextStatus = data.reason === 'EXPIRED' ? 'EXPIRED' : 'CANCELLED';",
      "      await tx.query(",
      "        'UPDATE payment SET status = $2, updated_at = NOW() WHERE order_id = $1',",
      "        [data.orderId, nextStatus]",
      "      );"
    ],
    "question": "A cancellation with reason BUYER_CANCELLED arrives while the payment is READY. What status is written to the payment?",
    "answer": "CANCELLED is written, because READY payments are updated and the reason is not EXPIRED.",
    "keyLines": [
      135,
      137
    ],
    "goodSummary": "For PENDING or READY payments, writes EXPIRED when the cancellation reason is expiry, and CANCELLED for any other reason.",
    "wrongSummary": "Only PENDING payments are changed here; READY ones already have a payment link, so their status is left alone.",
    "wrongAnswer": "Nothing is written, so the payment stays READY.",
    "otherWrong": "BUYER_CANCELLED is written, because the cancellation reason is copied into the status.",
    "change": {
      "line": 137,
      "from": "=== 'EXPIRED'",
      "to": "!== 'EXPIRED'",
      "newAnswer": "EXPIRED is written, because BUYER_CANCELLED is not equal to EXPIRED."
    }
  },
  {
    "id": "sample-7",
    "lens": "line",
    "title": "Failed transaction",
    "label": "What happens when database work throws",
    "path": "services/payment/src/lib/db.ts",
    "start": 73,
    "end": 82,
    "code": [
      "    const result = await work(client);",
      "    await client.query('COMMIT');",
      "    return result;",
      "  } catch (error) {",
      "    await client.query('ROLLBACK').catch(() => {});",
      "    throw error;",
      "  } finally {",
      "    if (typeof client.release === 'function') {",
      "      client.release();",
      "    }"
    ],
    "question": "Inside an open transaction, work inserts a row and then throws. What happens to the row and to the caller?",
    "answer": "The insert is rolled back and the original error is thrown on to the caller.",
    "keyLines": [
      77,
      78
    ],
    "goodSummary": "Commits only if the work succeeds; otherwise rolls back, rethrows the original error, and releases the client either way.",
    "wrongSummary": "Rolls back when the work fails and handles the error there, so the caller continues normally after the client is released.",
    "wrongAnswer": "The row is rolled back, and the caller continues normally with no error.",
    "otherWrong": "The row is committed by the finally block, and the caller then receives the error.",
    "change": {
      "line": 78,
      "from": "throw error;",
      "to": "return undefined as T;",
      "newAnswer": "The insert is rolled back, but the caller gets a successful undefined result instead of an error."
    }
  }
];
