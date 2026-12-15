// Research fixture: this specific candidate was inspected for the demo; not an automatic production promotion.
export default [
  {
    "id": "event-role-v1",
    "collapsedType": "unscoped_date",
    "refineBy": "eventRole",
    "roles": [
      "notice_date",
      "site_date",
      "sale_open",
      "sale_close",
      "bid_close",
      "bid_close_time",
      "start_date",
      "finish_date",
      "addendum_date"
    ],
    "witnesses": [
      {
        "tender": "JKR/CKUB/23568/2026",
        "left": "JKR/CKUB/23568/2026#sale_close",
        "right": "JKR/CKUB/23568/2026#bid_close"
      },
      {
        "tender": "JKR/CKUB/23568/2026",
        "left": "JKR/CKUB/23568/2026#bid_close",
        "right": "JKR/CKUB/23568/2026#start_date"
      },
      {
        "tender": "JKR/CKUB/23568/2026",
        "left": "JKR/CKUB/23568/2026#start_date",
        "right": "JKR/CKUB/23568/2026#finish_date"
      },
      {
        "tender": "JKR/CKUB/23568/2026",
        "left": "JKR/CKUB/23568/2026#notice_date",
        "right": "JKR/CKUB/23568/2026#site_date"
      },
      {
        "tender": "JKR/CKUB/23568/2026",
        "left": "JKR/CKUB/23568/2026#sale_open",
        "right": "JKR/CKUB/23568/2026#bid_close"
      },
      {
        "tender": "JKR/CKUB/23568/2026",
        "left": "JKR/CKUB/23568/2026#bid_close_time",
        "right": "JKR/CKUB/23568/2026#sale_close"
      }
    ],
    "reviewStatus": "reviewable_candidate"
  }
];
