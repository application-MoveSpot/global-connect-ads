-- Security: add CHECK constraint preventing self-referral on the referrals table.
-- Applied directly to prod 2026-12-16; this file documents the intent.
-- The referrals table was created with this constraint inline, so this is a no-op
-- if the table already exists with the constraint.

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'referrals'
      AND constraint_name = 'no_self_referral'
      AND constraint_type = 'CHECK'
  ) THEN
    ALTER TABLE referrals ADD CONSTRAINT no_self_referral CHECK (referrer_id <> referee_id);
  END IF;
END $$;
