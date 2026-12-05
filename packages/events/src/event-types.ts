export const EVENT_TYPES = {
  APPLICATION_CREATED: 'application.created',
  APPLICATION_SUBMITTED: 'application.submitted',

  PAYMENT_INITIATED: 'payment.initiated',
  PAYMENT_SUCCEEDED: 'payment.succeeded',
  PAYMENT_FAILED: 'payment.failed',
  PAYMENT_REFUND_REQUESTED: 'payment.refund_requested',
  PAYMENT_REFUNDED: 'payment.refunded',
  APPLICATION_WAIVED: 'application.waived',

  SEAT_ALLOCATION_REQUESTED: 'seat.allocation_requested',
  SEAT_ALLOCATED: 'seat.allocated',
  SEAT_ALLOCATION_FAILED: 'seat.allocation_failed',

  ADMIT_CARD_GENERATION_REQUESTED: 'admit_card.generation_requested',
  ADMIT_CARD_ISSUED: 'admit_card.issued',
  ADMIT_CARD_REVOKED: 'admit_card.revoked',
  ATTENDANCE_RECORDED: 'attendance.recorded',

  ANSWER_SHEET_UPLOADED: 'answer_sheet.uploaded',
  ANSWER_SHEET_ACCEPTED: 'answer_sheet.accepted',
  ANSWER_SHEET_REJECTED: 'answer_sheet.rejected',

  SCORING_REQUESTED: 'scoring.requested',
  SCORING_COMPLETED: 'scoring.completed',

  OBJECTION_SUBMITTED: 'objection.submitted',
  OBJECTION_UPHELD: 'objection.upheld',
  OBJECTION_REJECTED: 'objection.rejected',

  RESULTS_PUBLICATION_REQUESTED: 'results.publication_requested',
  RESULTS_PUBLISHED: 'results.published',
  RESULTS_REVISED: 'results.revised',

  NOTIFICATION_REQUESTED: 'notification.requested',
  NOTIFICATION_DELIVERED: 'notification.delivered',
  NOTIFICATION_FAILED: 'notification.failed',
} as const;

export type EventType =
  (typeof EVENT_TYPES)[keyof typeof EVENT_TYPES];
